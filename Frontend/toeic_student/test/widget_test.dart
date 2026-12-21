import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:toeic_student/app.dart';
import 'package:toeic_student/core/theme/app_colors.dart';
import 'package:toeic_student/screens/exam/exam_session_screen.dart';

void main() {
  testWidgets('shows student login when there is no saved session', (
    tester,
  ) async {
    SharedPreferences.setMockInitialValues({});

    await tester.pumpWidget(const ToeicStudentApp());
    await tester.pumpAndSettle();

    expect(
      find.text(AppColors.preview ? 'Đăng nhập học viên' : 'Chào mừng trở lại'),
      findsOneWidget,
    );
    expect(find.text('Đăng nhập'), findsOneWidget);
    expect(find.text('Email sinh viên'), findsOneWidget);
  });

  testWidgets('keeps answers while navigating and confirms before submission', (
    tester,
  ) async {
    Map<int, String>? submittedAnswers;
    await tester.pumpWidget(
      MaterialApp(
        home: ExamSessionScreen(
          examTitle: 'Reading v07',
          duration: const Duration(minutes: 75),
          questions: [
            const ExamQuestion(
              questionNo: 101,
              partNo: 5,
              questionText: 'Question one',
              options: {
                'A': 'Option A',
                'B': 'Option B',
                'C': 'Option C',
                'D': 'Option D',
              },
            ),
            const ExamQuestion(
              questionNo: 102,
              partNo: 5,
              questionText: 'Question two',
              options: {
                'A': 'Option A2',
                'B': 'Option B2',
                'C': 'Option C2',
                'D': 'Option D2',
              },
            ),
          ],
          onSubmit: (answers, _) async => submittedAnswers = answers,
        ),
      ),
    );

    await tester.tap(find.text('Option A'));
    await tester.pump();
    await tester.tap(find.byTooltip('Câu tiếp theo'));
    await tester.pump();
    await tester.tap(find.text('Option B2'));
    await tester.pump();
    await tester.tap(find.byTooltip('Nộp bài'));
    await tester.pump();

    expect(find.text('Nộp bài thi?'), findsOneWidget);
    expect(find.text('Đã trả lời'), findsOneWidget);
    await tester.tap(find.text('Xác nhận nộp'));
    await tester.pump();

    expect(submittedAnswers, {101: 'A', 102: 'B'});
    await tester.pumpWidget(const SizedBox.shrink());
  });
}
