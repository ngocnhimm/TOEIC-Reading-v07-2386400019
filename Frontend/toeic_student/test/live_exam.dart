// Opt-in test for a disposable student account. Creates one submitted attempt.
// Run with TOEIC_TEST_EMAIL, TOEIC_TEST_PASSWORD and TOEIC_TEST_EXAM_ID set,
// flutter test --dart-define=API_BASE_URL=http://127.0.0.1:5025/api/v1 test/live_exam.dart
import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import 'package:toeic_student/services/api_service.dart';
import 'package:toeic_student/services/attempt_api.dart';

class _NetworkBinding extends AutomatedTestWidgetsFlutterBinding {
  @override
  bool get overrideHttpClient => false;
}

void main() {
  _NetworkBinding();
  test(
    'Reading v07 via real Flutter services, FastAPI and SQL Server',
    () async {
      SharedPreferences.setMockInitialValues({});
      final env = Platform.environment;
      final id = int.parse(env['TOEIC_TEST_EXAM_ID']!);
      final auth = ApiService();
      final student = await auth.login(
        env['TOEIC_TEST_EMAIL']!,
        env['TOEIC_TEST_PASSWORD']!,
      );
      expect(student.isSuperuser, false);
      final exam = (await auth.getExams()).singleWhere((exam) => exam.id == id);
      expect(exam.totalQuestions, 100);
      final client = http.Client();
      addTearDown(client.close);
      final api = AttemptApi((await auth.readToken())!, client);
      final data = await api.request('POST', '/exams/$id/attempts');
      final path = '/attempts/${data['id']}';
      final questions = (data['questions'] as List).cast<Json>();
      expect(
        questions.map((q) => q['question_no']),
        unorderedEquals(List.generate(100, (i) => i + 101)),
      );
      expect(
        questions.every((q) => (q['options'] as List).length == 4),
        isTrue,
      );
      expect(
        questions.every((q) => q['selected_option_label'] == null),
        isTrue,
        reason: 'Use a fresh disposable account',
      );
      final parts = (data['contents'] as List).cast<Json>();
      expect(parts.length, 27);
      final images = parts.where((c) => c['content_type'] == 'IMAGE');
      expect(images.length, 15);
      for (final image in images) {
        final response = await client.get(
          api.uri('$path/images/${image['id']}'),
          headers: api.headers,
        );
        expect(response.statusCode, 200);
        final codec = await ui.instantiateImageCodec(response.bodyBytes);
        final frame = await codec.getNextFrame();
        expect(frame.image.width, greaterThan(0));
        frame.image.dispose();
        codec.dispose();
      }
      printOnFailure('100 questions, 400 options, 15 images decoded');
      final choices = {
        for (final q in questions.take(20))
          q['question_no'] as int: q['options'][0]['label'] as String,
      };
      await api.request('PATCH', '$path/answers', choices);
      final resumed = await api.request('POST', '/exams/$id/attempts');
      expect(resumed['id'], data['id']);
      expect(resumed['deadline_at'], data['deadline_at']);
      for (final q in resumed['questions']) {
        expect(q['selected_option_label'], choices[q['question_no']]);
      }
      await api.request('PATCH', '$path/answers', {choices.keys.first: null});
      final result = await api.request('POST', '$path/submit');
      expect(result['skipped_count'], 81);
      expect(result['correct_count'] + result['wrong_count'], 19);
      expect(await api.request('GET', '$path/result'), result);
      expect(await api.request('POST', '$path/submit'), result);
      printOnFailure(
        "Correct ${result['correct_count']}, wrong ${result['wrong_count']}, skipped ${result['skipped_count']}",
      );
    },
    timeout: const Timeout(Duration(minutes: 3)),
  );
}
