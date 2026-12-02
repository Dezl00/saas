import 'dart:convert';
import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:dio/dio.dart';
import 'package:path/path.dart';
import 'package:sqflite/sqflite.dart';
import '../network/api_client.dart';

/// Lightweight SQLite Offline-First Cache + Pending Mutations Queue.
class OfflineSyncEngine {
  final ApiClient api;
  Database? _db;

  OfflineSyncEngine(this.api);

  Future<Database> get db async {
    if (_db != null) return _db!;
    final dbPath = await getDatabasesPath();
    _db = await openDatabase(
      join(dbPath, 'almenu_offline.db'),
      version: 2,
      onUpgrade: (database, from, to) async {
        await database
            .execute('ALTER TABLE pending_mutations ADD COLUMN scope TEXT');
        final cached = await database
            .query('kv_cache', where: 'key = ?', whereArgs: ['bootstrap']);
        if (cached.isNotEmpty) {
          final user = jsonDecode(cached.single['value'] as String)['user'];
          if ((user?['role'] == 'OWNER' || user?['role'] == 'STAFF') &&
              user['id'] != null &&
              user['storeId'] != null) {
            final scope = [user['id'], user['storeId']].join(':');
            await database.update('pending_mutations', {'scope': scope});
          }
        }
      },
      onCreate: (database, version) async {
        await database.execute(
          'CREATE TABLE kv_cache (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL)',
        );
        await database.execute(
          'CREATE TABLE pending_mutations (id INTEGER PRIMARY KEY AUTOINCREMENT, method TEXT NOT NULL, path TEXT NOT NULL, scope TEXT, body TEXT, created_at TEXT NOT NULL)',
        );
      },
    );
    return _db!;
  }

  Future<void> writeCache(String key, dynamic data) async {
    final database = await db;
    await database.insert(
      'kv_cache',
      {
        'key': key,
        'value': jsonEncode(data),
        'updated_at': DateTime.now().toIso8601String(),
      },
      conflictAlgorithm: ConflictAlgorithm.replace,
    );
  }

  Future<T?> readCache<T>(String key) async {
    final database = await db;
    final rows = await database.query('kv_cache',
        where: 'key = ?', whereArgs: [key], limit: 1);
    if (rows.isEmpty) return null;
    return jsonDecode(rows.first['value'] as String) as T;
  }

  Future<void> clearAll() async {
    final database = await db;
    await database.delete('kv_cache');
    await database.delete('pending_mutations');
  }

  Future<bool> isOnline() async {
    final result = await Connectivity().checkConnectivity();
    return !result.contains(ConnectivityResult.none);
  }

  /// Queue an offline mutation (or execute immediately if online).
  Future<bool> mutateOrQueue({
    required String scope,
    required String method,
    required String path,
    Map<String, dynamic>? body,
  }) async {
    final version = api.sessionVersion;
    final database = await db;
    final earlier = await database.query('pending_mutations',
        columns: ['id'], where: 'scope = ?', whereArgs: [scope], limit: 1);
    if (earlier.isEmpty && await isOnline()) {
      try {
        await api.dio.request(
          path,
          data: body,
          options: Options(method: method, extra: {'sessionVersion': version}),
        );
        return true;
      } on DioException catch (error) {
        if (!_retryable(error)) rethrow;
      }
    }

    await database.insert('pending_mutations', {
      'scope': scope,
      'method': method,
      'path': path,
      'body': body != null ? jsonEncode(body) : null,
      'created_at': DateTime.now().toIso8601String(),
    });
    return false;
  }

  /// Flush queued offline mutations when connectivity returns.
  bool _retryable(DioException error) {
    if (error.type == DioExceptionType.cancel) return false;
    final status = error.response?.statusCode;
    return status == null || status == 408 || status == 429 || status >= 500;
  }

  Future<int> flushQueue(String scope) async {
    final version = api.sessionVersion;
    if (!await isOnline()) return 0;
    final database = await db;
    final rows = await database.query('pending_mutations',
        where: 'scope = ?', whereArgs: [scope], orderBy: 'id ASC');
    int rejected = 0;

    for (final row in rows) {
      try {
        await api.dio.request(
          row['path'] as String,
          data: row['body'] != null ? jsonDecode(row['body'] as String) : null,
          options: Options(
              method: row['method'] as String,
              extra: {'sessionVersion': version}),
        );
        await database.delete('pending_mutations',
            where: 'id = ?', whereArgs: [row['id']]);
      } on DioException catch (error) {
        if (error.type == DioExceptionType.cancel ||
            _retryable(error) ||
            error.response?.statusCode == 401) break;
        await database.delete('pending_mutations',
            where: 'id = ?', whereArgs: [row['id']]);
        rejected++;
      }
    }
    return rejected;
  }
}
