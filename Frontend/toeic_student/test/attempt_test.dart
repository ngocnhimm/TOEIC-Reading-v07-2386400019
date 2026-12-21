import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:toeic_student/services/attempt_api.dart';
import 'package:toeic_student/screens/exam/exam_session_screen.dart';

void main() {
  test('sends authenticated patch with null to clear selection', () async {
    final api = AttemptApi(
      'sample',
      MockClient((request) async {
        expect(request.headers['Authorization'], 'Bearer sample');
        expect(request.method, 'PATCH');
        expect(request.url.path, '/api/v1/attempts/9/answers');
        expect(jsonDecode(request.body), {
          'answers': {'101': null},
        });
        return http.Response('{"status":"IN_PROGRESS"}', 200);
      }),
    );
    await api.request('PATCH', '/attempts/9/answers', {101: null});
  });
  const question = ExamQuestion(
    questionNo: 101,
    partNo: 5,
    questionText: 'Q',
    options: {'C': 'first', 'A': 'second', 'D': 'third', 'B': 'fourth'},
  );
  testWidgets('restores shuffled original labels and clears a choice', (
    tester,
  ) async {
    final saved = <Map<int, String?>>[];
    await tester.pumpWidget(
      MaterialApp(
        home: ExamSessionScreen(
          examTitle: 'Test',
          duration: const Duration(minutes: 75),
          initialAnswers: const {101: 'C'},
          questions: const [question],
          onSave: (batch) async {
            saved.add(batch);
            return {};
          },
          onSubmit: (_, _) async {},
        ),
      ),
    );
    await tester.tap(find.text('first'));
    await tester.pump();
    await tester.tap(find.text('second'));
    await tester.pump();
    expect(saved, [
      {101: null},
      {101: 'A'},
    ]);
    await tester.pumpWidget(const SizedBox.shrink());
  });
  testWidgets('expiry dismisses confirmation and prevents edits', (
    tester,
  ) async {
    int submitted = 0;
    await tester.pumpWidget(
      MaterialApp(
        home: ExamSessionScreen(
          examTitle: 'Test',
          duration: Duration.zero,
          questions: const [question],
          onSubmit: (_, _) async {
            submitted++;
          },
        ),
      ),
    );
    await tester.tap(find.byTooltip('Nộp bài'));
    await tester.pump();
    await tester.pump(const Duration(seconds: 1));
    await tester.pump(const Duration(seconds: 1));
    expect(submitted, 1);
    expect(find.text('Nộp bài thi?'), findsNothing);
    expect(find.text('Đã hết giờ. Đáp án đã khóa.'), findsOneWidget);
    await tester.pumpWidget(const SizedBox.shrink());
  });
}
