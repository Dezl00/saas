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
      version: 1,
      onCreate: (database, version) async {
        await database.execute(
          'CREATE TABLE kv_cache (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL)',
        );
        await database.execute(
          'CREATE TABLE pending_mutations (id INTEGER PRIMARY KEY AUTOINCREMENT, method TEXT NOT NULL, path TEXT NOT NULL, body TEXT, created_at TEXT NOT NULL)',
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
    final rows = await database.query('kv_cache', where: 'key = ?', whereArgs: [key], limit: 1);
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
    required String method,
    required String path,
    Map<String, dynamic>? body,
  }) async {
    if (await isOnline()) {
      try {
        await api.dio.request(
          path,
          data: body,
          options: Options(method: method),
        );
        return true;
      } catch (_) {
        // Fall through to queue on transient failure
      }
    }

    final database = await db;
    await database.insert('pending_mutations', {
      'method': method,
      'path': path,
      'body': body != null ? jsonEncode(body) : null,
      'created_at': DateTime.now().toIso8601String(),
    });
    return false;
  }

  /// Flush queued offline mutations when connectivity returns.
  Future<int> flushQueue() async {
    if (!await isOnline()) return 0;
    final database = await db;
    final rows = await database.query('pending_mutations', orderBy: 'id ASC');
    int flushed = 0;

    for (final row in rows) {
      try {
        await api.dio.request(
          row['path'] as String,
          data: row['body'] != null ? jsonDecode(row['body'] as String) : null,
          options: Options(method: row['method'] as String),
        );
        await database.delete('pending_mutations', where: 'id = ?', whereArgs: [row['id']]);
        flushed++;
      } catch (_) {
        break; // Stop on error to preserve ordering
      }
    }
    return flushed;
  }
}
