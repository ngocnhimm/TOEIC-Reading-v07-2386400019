// Opt-in visual regression run. Set FLUTTER_ROOT to the Flutter SDK directory.
// flutter test --dart-define=READING_V2=true test/design_preview.dart
import 'dart:io';
import 'dart:ui' as ui;
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:toeic_student/core/theme/app_theme.dart';
import 'package:toeic_student/models/exam.dart';
import 'package:toeic_student/models/student.dart';
import 'package:toeic_student/screens/auth/login_screen.dart';
import 'package:toeic_student/screens/exam/exam_session_screen.dart';
import 'package:toeic_student/screens/exam/exam_detail_screen.dart';
import 'package:toeic_student/screens/home/home_shell.dart';
import 'package:toeic_student/screens/result/result_screen.dart';
import 'package:toeic_student/services/api_service.dart';

const reading = Exam(
  id: 1,
  title: 'Reading v07',
  durationMinutes: 75,
  totalQuestions: 100,
  status: 'PUBLISHED',
);
const student = Student(email: 'sinhvien@example.com', fullName: 'Ngọc Hiền');

class _Catalog extends ApiService {
  @override
  Future<List<Exam>> getExams() async => [reading];
}

void main() {
  testWidgets('Render mobile design with sample content', (tester) async {
    final sdk = Platform.environment['FLUTTER_ROOT']!;
    final target = Directory('../../design-v2/mobile')
      ..createSync(recursive: true);
    await tester.runAsync(() async {
      Future<void> load(String name, List<String> files) async {
        final loader = FontLoader(name);
        for (final file in files) {
          loader.addFont(
            Future.value(
              ByteData.sublistView(
                File(
                  '$sdk/bin/cache/artifacts/material_fonts/$file',
                ).readAsBytesSync(),
              ),
            ),
          );
        }
        await loader.load();
      }

      await load('Roboto', [
        'Roboto-Regular.ttf',
        'Roboto-Medium.ttf',
        'Roboto-Bold.ttf',
        'Roboto-Black.ttf',
      ]);
      await load('serif', ['Roboto-Bold.ttf']);
      await load('MaterialIcons', ['MaterialIcons-Regular.otf']);
    });
    tester.view.devicePixelRatio = 1;
    tester.view.physicalSize = const Size(390, 844);
    addTearDown(tester.view.reset);
    final key = GlobalKey();
    Future<void> show(Widget child) async {
      await tester.pumpWidget(
        RepaintBoundary(
          key: key,
          child: MaterialApp(
            key: UniqueKey(),
            debugShowCheckedModeBanner: false,
            theme: AppTheme.light,
            home: child,
          ),
        ),
      );
      await tester.pumpAndSettle();
    }

    Future<void> capture(String name) async {
      if (!name.endsWith('het-gio')) await tester.pumpAndSettle();
      final box =
          key.currentContext!.findRenderObject()! as RenderRepaintBoundary;
      await tester.runAsync(() async {
        final image = await box.toImage(pixelRatio: 2);
        final png = await image.toByteData(format: ui.ImageByteFormat.png);
        File(
          '${target.path}/$name.png',
        ).writeAsBytesSync(png!.buffer.asUint8List());
        image.dispose();
      });
    }

    await show(LoginScreen(onLogin: (_, _) async => student));
    await capture('01-dang-nhap');
    await show(
      HomeShell(student: student, api: _Catalog(), onLogout: () async {}),
    );
    await capture('02-trang-chu');
    await tester.tap(find.text('Khám phá đề thi'));
    await capture('03-danh-sach');
    await show(const ExamDetailScreen(exam: reading));
    await capture('04-chi-tiet');
    await show(
      ExamSessionScreen(
        examTitle: reading.title,
        questions: List.generate(
          100,
          (i) => ExamQuestion(
            questionNo: i == 0
                ? 130
                : i == 29
                ? 101
                : 101 + i,
            partNo: i < 30
                ? 5
                : i < 46
                ? 6
                : 7,
            questionText:
                '------- and cost factored equally in choosing Cantavox as our main supplier.',
            options: const {
              'A': 'Estimation',
              'B': 'Reliability',
              'C': 'Dependence',
              'D': 'Allowance',
            },
          ),
        ),
        duration: const Duration(minutes: 67, seconds: 18),
        initialAnswers: const {
          130: 'B',
          102: 'A',
          103: 'C',
          104: 'B',
          105: 'A',
          106: 'A',
          107: 'B',
          108: 'D',
        },
        onSubmit: (_, _) async {},
      ),
    );
    await capture('05-lam-bai');
    await tester.tap(find.byIcon(Icons.grid_view_rounded).first);
    await capture('06-dieu-huong');
    await tester.tapAt(const Offset(8, 5));
    await tester.pumpAndSettle();
    if (find.byTooltip('Nộp bài').hitTestable().evaluate().isEmpty) {
      await tester.binding.handlePopRoute();
      await tester.pumpAndSettle();
    }
    await tester.tap(find.byTooltip('Nộp bài'));
    await capture('07-xac-nhan');
    await show(
      ResultScreen(
        correct: 84,
        wrong: 13,
        unanswered: 3,
        total: 100,
        elapsed: const Duration(minutes: 68, seconds: 12),
        onHome: () {},
      ),
    );
    await capture('08-ket-qua');
    await show(
      HomeShell(student: student, api: _Catalog(), onLogout: () async {}),
    );
    await tester.tap(find.text('Cá nhân'));
    await capture('09-ca-nhan');
    await tester.tap(find.text('Lịch sử'));
    await tester.pumpAndSettle();
    expect(find.text('Lịch sử làm bài'), findsOneWidget);
    await capture('10-lich-su');
    await tester.tap(find.text('Khám phá đề thi ngay'));
    await tester.pumpAndSettle();
    expect(find.text('Danh sách đề thi'), findsOneWidget);
    await tester.tap(find.byType(BackButton));
    await tester.pumpAndSettle();
    expect(find.text('Khám phá đề thi'), findsOneWidget);

    // Supplemental references for Stitch. Keep these out of the main gallery.
    Directory('../../design-v2/states').createSync(recursive: true);
    var submitted = 0;
    for (final seconds in [1800, 295, 0]) {
      final part = seconds == 1800 ? 6 : 7;
      final index = part == 6 ? 30 : 46;
      await show(
        ExamSessionScreen(
          examTitle: reading.title,
          questions: List.generate(
            100,
            (i) => ExamQuestion(
              questionNo: 101 + i,
              partNo: i < 30
                  ? 5
                  : i < 46
                  ? 6
                  : 7,
              passages: [
                Text(
                  part == 6
                      ? 'To all staff • Office move\nPlease (131) ------- your desk by Friday. The moving team will arrive on Saturday.'
                      : 'NOTICE • Library hours\nOn Friday, the library will close at 4 p.m. for repairs. Regular hours resume on Monday.',
                ),
              ],
              questionText: part == 6
                  ? 'Choose the best word for blank 131.'
                  : 'Why will the library close early?',
              options: part == 6
                  ? const {
                      'A': 'clear',
                      'B': 'cleared',
                      'C': 'clearing',
                      'D': 'clearly',
                    }
                  : const {
                      'A': 'For a meeting',
                      'B': 'For repairs',
                      'C': 'For a holiday',
                      'D': 'For a class',
                    },
            ),
          ),
          duration: Duration(seconds: seconds),
          onSubmit: (_, _) async {
            submitted++;
          },
        ),
      );
      if (seconds == 0) break;
      await tester.tap(find.byIcon(Icons.grid_view_rounded).first);
      await tester.pumpAndSettle();
      final tile = find.text('${101 + index}').last;
      await tester.ensureVisible(tile);
      await tester.pumpAndSettle();
      await tester.tap(tile);
      await tester.pumpAndSettle();
      expect(
        find.textContaining(
          part == 6 ? 'Text Completion' : 'Reading Comprehension',
        ),
        findsOneWidget,
      );
      if (seconds > 0) await capture('../states/05-part-$part');
    }
    await tester.pump(const Duration(seconds: 1));
    await tester.pump(const Duration(milliseconds: 120));
    expect(submitted, 1);
    expect(find.text('Đã hết giờ. Đáp án đã khóa.'), findsOneWidget);
    await capture('../states/05-het-gio');
    await tester.pumpWidget(const SizedBox.shrink());
  });
}
