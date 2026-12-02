import 'package:almenu_mobile/core/network/api_client.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('returns every page and preserves filters on subsequent requests',
      () async {
    final api = ApiClient();
    final queries = <Map<String, dynamic>>[];
    api.dio.interceptors.clear();
    api.dio.interceptors.add(InterceptorsWrapper(onRequest: (request, handler) {
      queries.add(Map.of(request.queryParameters));
      final first = !request.queryParameters.containsKey('cursor');
      handler.resolve(Response(
        requestOptions: request,
        statusCode: 200,
        data: {
          'ok': true,
          'data': {
            'requests': [first ? 'first' : 'second'],
            'nextCursor': first ? 'first' : null,
          },
        },
      ));
    }));

    expect(
        await api.pages('/admin/payment-requests', 'requests',
            query: {'status': 'PENDING'}),
        ['first', 'second']);
    expect(queries, [
      {'status': 'PENDING'},
      {'status': 'PENDING', 'cursor': 'first'},
    ]);
  });
}
