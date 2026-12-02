import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class ApiClient {
  // Replace with your production domain e.g. https://almenu.pro
  static const String baseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'https://almenu.pro',
  );

  final Dio dio;
  final FlutterSecureStorage _storage = const FlutterSecureStorage();
  Future<bool>? _refreshing;
  int sessionVersion = 0;

  ApiClient()
      : dio = Dio(
          BaseOptions(
            baseUrl: '$baseUrl/api/mobile/v1',
            connectTimeout: const Duration(seconds: 10),
            receiveTimeout: const Duration(seconds: 15),
            headers: {'Content-Type': 'application/json'},
          ),
        ) {
    dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) async {
          final version =
              options.extra.putIfAbsent('sessionVersion', () => sessionVersion);
          final token = await _storage.read(key: 'access_token');
          if (version != sessionVersion) {
            return handler.reject(DioException(
                requestOptions: options, type: DioExceptionType.cancel));
          }
          if (token != null && token.isNotEmpty) {
            options.headers['Authorization'] = 'Bearer $token';
          }
          handler.next(options);
        },
        onResponse: (response, handler) {
          final request = response.requestOptions;
          if (request.extra['sessionVersion'] != sessionVersion) {
            return handler.reject(DioException(
                requestOptions: request, type: DioExceptionType.cancel));
          }
          handler.next(response);
        },
        onError: (error, handler) async {
          final request = error.requestOptions;
          if (error.response?.statusCode == 401 &&
              request.extra['sessionVersion'] == sessionVersion &&
              !request.path.startsWith('/auth/') &&
              request.extra['retried'] != true) {
            try {
              final token = await getAccessToken();
              final alreadyUpdated = token != null &&
                  request.headers['Authorization'] != 'Bearer $token';
              if (alreadyUpdated ||
                  await (_refreshing ??= _refreshToken().whenComplete(() {
                    _refreshing = null;
                  }))) {
                request.extra['retried'] = true;
                return handler.resolve(await dio.fetch(request));
              }
            } on DioException catch (failure) {
              return handler.reject(failure);
            }
          }
          handler.next(error);
        },
      ),
    );
  }

  Future<List<dynamic>> pages(String path, String field,
      {Map<String, dynamic>? query}) async {
    final version = sessionVersion;
    final rows = <dynamic>[];
    String? cursor;
    do {
      final res = await dio.get(path,
          options: Options(extra: {'sessionVersion': version}),
          queryParameters: {
            ...?query,
            if (cursor != null) 'cursor': cursor,
          });
      final data = res.data['data'];
      rows.addAll(data[field] as List);
      cursor = data['nextCursor'] as String?;
    } while (cursor != null);
    return rows;
  }

  Future<bool> _refreshToken() async {
    final refreshToken = await _storage.read(key: 'refresh_token');
    if (refreshToken == null || refreshToken.isEmpty) return false;

    final res = await Dio(dio.options.copyWith()).post(
      '/auth/refresh',
      data: {'refreshToken': refreshToken},
    );

    if (res.statusCode == 200 && res.data['ok'] == true) {
      final data = res.data['data'];
      if (await _storage.read(key: 'refresh_token') != refreshToken)
        return false;
      await _writeTokens(data['accessToken'], data['refreshToken']);
      return true;
    }
    return false;
  }

  Future<void> saveTokens(String access, String refresh) async {
    sessionVersion++;
    await _writeTokens(access, refresh);
  }

  Future<void> _writeTokens(String access, String refresh) async {
    await _storage.write(key: 'access_token', value: access);
    await _storage.write(key: 'refresh_token', value: refresh);
  }

  Future<void> clearTokens() async {
    sessionVersion++;
    await _storage.delete(key: 'access_token');
    await _storage.delete(key: 'refresh_token');
  }

  Future<String?> getAccessToken() => _storage.read(key: 'access_token');
}
