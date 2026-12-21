import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:toeic_student/models/exam.dart';
import 'package:toeic_student/screens/exam/exam_detail_screen.dart';

void main() {
  testWidgets(
    'opens an attempt, saves a shuffled choice and renders the score',
    (tester) async {
      SharedPreferences.setMockInitialValues({'toeic_access_token': 'sample'});
      final requests = <http.Request>[];
      final client = MockClient((r) async {
        requests.add(r);
        final data = switch (r.url.path.split('/').last) {
          'attempts' => {
            'id': 9,
            'remaining_seconds': 4500,
            'contents': [
              {'passage_id': 1, 'text_content': 'Passage {{131}} and {{132}}'},
            ],
            'questions': [
              {
                'question_no': 131,
                'part_no': 6,
                'passage_id': 1,
                'options': [
                  for (final label in 'CBAD'.split(''))
                    {'label': label, 'text': 'choice $label'},
                ],
              },
            ],
          },
          'submit' => {
            'correct_count': 1,
            'wrong_count': 0,
            'skipped_count': 0,
            'total_questions': 1,
            'started_at': '2026-01-01T00:00:00',
            'submitted_at': '2026-01-01T00:01:00',
          },
          _ => {'status': 'IN_PROGRESS'},
        };
        return http.Response(jsonEncode(data), 200);
      });
      await tester.pumpWidget(
        MaterialApp(
          home: Builder(
            builder: (context) => Scaffold(
              body: TextButton(
                child: const Text('Mở đề'),
                onPressed: () => Navigator.push(
                  context,
                  MaterialPageRoute<void>(
                    builder: (_) => ExamDetailScreen(
                      createClient: () => client,
                      exam: const Exam(
                        id: 1,
                        title: 'Reading',
                        durationMinutes: 75,
                        totalQuestions: 1,
                        status: 'PUBLISHED',
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      );
      await tester.tap(find.text('Mở đề'));
      await tester.pumpAndSettle();
      final start = find.text('Bắt đầu làm bài');
      expect(start.hitTestable(), findsOneWidget);
      await tester.tap(start);
      await tester.pumpAndSettle();
      expect(
        find.text('Passage (131) ____ and (132) ____', findRichText: true),
        findsOneWidget,
      );
      await tester.tap(find.text('choice C'));
      await tester.pump();
      await tester.tap(find.byTooltip('Nộp bài'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Xác nhận nộp'));
      await tester.pumpAndSettle();
      expect(requests.map((r) => r.method), ['POST', 'PATCH', 'POST']);
      expect(jsonDecode(requests.last.body), {
        'answers': {'131': 'C'},
      });
      expect(find.text('1 / 1'), findsOneWidget);
      final home = find.text('Về trang chủ');
      await tester.ensureVisible(home);
      await tester.pumpAndSettle();
      await tester.tap(home);
      await tester.pumpAndSettle();
      expect(find.text('Mở đề'), findsOneWidget);
    },
  );
}
