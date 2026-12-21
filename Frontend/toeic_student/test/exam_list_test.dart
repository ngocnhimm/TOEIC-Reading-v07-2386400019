import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:toeic_student/services/api_service.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test(
    'concurrent tabs share one request and recover from a closed socket',
    () async {
      SharedPreferences.setMockInitialValues({'toeic_access_token': 'sample'});
      var calls = 0;
      final api = ApiService(
        client: MockClient((request) async {
          expect(request.headers['Authorization'], 'Bearer sample');
          if (++calls == 1) throw http.ClientException('closed');
          return http.Response('[]', 200);
        }),
      );
      await Future.wait([api.getExams(), api.getExams()]);
      expect(calls, 2);
      await api.getExams();
      expect(calls, 3);
    },
  );
  test('a rejected token is not retried', () async {
    SharedPreferences.setMockInitialValues({});
    var calls = 0;
    final api = ApiService(
      client: MockClient((request) async {
        calls++;
        return http.Response('{}', 401);
      }),
    );
    await expectLater(api.getExams(), throwsA(isA<ApiException>()));
    expect(calls, 1);
  });
}
