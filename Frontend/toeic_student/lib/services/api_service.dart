import 'dart:async';
import 'dart:convert';

import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

import '../core/config/app_config.dart';
import '../models/exam.dart';
import '../models/student.dart';

class ApiException implements Exception {
  const ApiException(this.message, {this.statusCode});

  final String message;
  final int? statusCode;

  @override
  String toString() => message;
}

class ApiService {
  static const _tokenKey = 'toeic_access_token';
  final http.Client _client;

  ApiService({http.Client? client}) : _client = client ?? http.Client();

  Uri _uri(String path) => Uri.parse('${AppConfig.apiBaseUrl}$path');

  Future<String?> readToken() async =>
      (await SharedPreferences.getInstance()).getString(_tokenKey);

  Future<void> clearSession() async =>
      (await SharedPreferences.getInstance()).remove(_tokenKey);

  Future<Student> login(String email, String password) async {
    final response = await _client.post(
      _uri('/login/access-token'),
      headers: {'Content-Type': 'application/x-www-form-urlencoded'},
      body: {'username': email.trim(), 'password': password},
    );
    final payload = _decode(response);
    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw ApiException(
        _message(payload, 'Không thể đăng nhập.'),
        statusCode: response.statusCode,
      );
    }
    final token = payload['access_token']?.toString();
    if (token == null || token.isEmpty) {
      throw const ApiException('Phản hồi đăng nhập không hợp lệ.');
    }
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_tokenKey, token);
    try {
      return await currentStudent();
    } catch (_) {
      await prefs.remove(_tokenKey);
      rethrow;
    }
  }

  Future<Student> currentStudent() async {
    final token = await readToken();
    if (token == null) {
      throw const ApiException('Phiên đăng nhập đã hết hạn.', statusCode: 401);
    }
    final response = await _client.get(
      _uri('/users/me'),
      headers: {'Authorization': 'Bearer $token'},
    );
    final payload = _decode(response);
    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw ApiException(
        _message(payload, 'Không thể xác thực phiên đăng nhập.'),
        statusCode: response.statusCode,
      );
    }
    final student = Student.fromJson(payload);
    if (student.isSuperuser) {
      throw const ApiException(
        'Tài khoản này dành cho giảng viên. Vui lòng đăng nhập bằng tài khoản sinh viên.',
      );
    }
    return student;
  }

  // Home and Exams mount together. Share only the request in progress.
  Future<List<Exam>>? _loadingExams;

  Future<List<Exam>> getExams() =>
      _loadingExams ??= _fetchExams().whenComplete(() => _loadingExams = null);

  Future<http.Response> _requestExams(String? token) async {
    for (var attempt = 0; attempt < 2; attempt++) {
      try {
        final request = http.Request('GET', _uri('/exams'))
          ..persistentConnection = false;
        if (token != null) request.headers['Authorization'] = 'Bearer $token';
        return await _client
            .send(request)
            .then(http.Response.fromStream)
            .timeout(const Duration(seconds: 15));
      } on http.ClientException {
        // The emulator can close a connection before the response arrives.
      } on TimeoutException {
        // Only retry a read, never submit an exam here.
      }
      if (attempt == 0) {
        await Future<void>.delayed(const Duration(milliseconds: 400));
      }
    }
    throw const ApiException('Kết nối bị gián đoạn. Kiểm tra mạng và thử lại.');
  }

  Future<List<Exam>> _fetchExams() async {
    final response = await _requestExams(await readToken());
    final payload = _decode(response);
    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw ApiException(
        _message(payload, 'Không tải được danh sách đề thi.'),
        statusCode: response.statusCode,
      );
    }
    final data = payload['data'] ?? payload;
    if (data is! List) {
      throw const ApiException(
        'Dữ liệu danh sách đề thi không đúng định dạng.',
      );
    }
    return data.whereType<Map<String, dynamic>>().map(Exam.fromJson).toList();
  }

  Map<String, dynamic> _decode(http.Response response) {
    if (response.body.isEmpty) return <String, dynamic>{};
    try {
      final decoded = jsonDecode(utf8.decode(response.bodyBytes));
      if (decoded is Map<String, dynamic>) return decoded;
      if (decoded is List) return {'data': decoded};
    } catch (_) {
      return <String, dynamic>{};
    }
    return <String, dynamic>{};
  }

  String _message(Map<String, dynamic> payload, String fallback) {
    final detail = payload['detail'];
    if (detail is String && detail.isNotEmpty) return detail;
    return fallback;
  }
}
