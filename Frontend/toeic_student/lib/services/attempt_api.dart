import 'dart:convert';
import 'package:http/http.dart' as http;
import '../core/config/app_config.dart';
import 'api_service.dart';

typedef Json = Map<String, dynamic>;

class AttemptApi {
  AttemptApi(String token, this.client)
    : headers = {'Authorization': 'Bearer $token'};
  final http.Client client;
  final Map<String, String> headers;

  Uri uri(String path) => Uri.parse('${AppConfig.apiBaseUrl}$path');

  Future<Json> request(
    String method,
    String path, [
    Map<int, String?>? answers,
  ]) async {
    final request = http.Request(method, uri(path))..headers.addAll(headers);
    if (answers != null) {
      request.headers['Content-Type'] = 'application/json';
      request.body = jsonEncode({
        'answers': answers.map((k, v) => MapEntry('$k', v)),
      });
    }
    final response = await client
        .send(request)
        .then(http.Response.fromStream)
        .timeout(const Duration(seconds: 12));
    final data = jsonDecode(utf8.decode(response.bodyBytes)) as Json;
    if (response.statusCode >= 400) {
      throw ApiException(
        data['detail'] is String
            ? data['detail']
            : 'Không cập nhật được bài thi.',
        statusCode: response.statusCode,
      );
    }
    return data;
  }
}
