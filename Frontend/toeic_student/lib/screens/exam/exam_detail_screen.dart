import 'package:flutter/material.dart';

import '../../core/theme/app_colors.dart';
import '../../models/exam.dart';
import '../../services/api_service.dart';
import '../../services/attempt_api.dart';
import 'package:http/http.dart' as http;
import 'exam_session_screen.dart';
import '../result/result_screen.dart';

class ExamDetailScreen extends StatefulWidget {
  const ExamDetailScreen({
    super.key,
    required this.exam,
    this.createClient,
    this.onReturnHome,
  });
  final VoidCallback? onReturnHome;

  final Exam exam;
  final http.Client Function()? createClient;
  @override
  State<ExamDetailScreen> createState() => _ExamDetailScreenState();
}

class _ExamDetailScreenState extends State<ExamDetailScreen> {
  Exam get exam => widget.exam;
  bool busy = false;

  Future<void> start() async {
    setState(() => busy = true);
    final client = widget.createClient?.call() ?? http.Client();
    try {
      final token = await ApiService().readToken();
      if (token == null) throw const ApiException('Vui lòng đăng nhập lại.');
      final api = AttemptApi(token, client);
      final data = await api.request('POST', '/exams/${exam.id}/attempts');
      if (!mounted) return;
      final path = '/attempts/${data['id']}';
      final questions = (data['questions'] as List).cast<Json>();
      final contents = (data['contents'] as List).cast<Json>();
      final result = await Navigator.push<Json>(
        context,
        MaterialPageRoute(
          builder: (ctx) => ExamSessionScreen(
            examTitle: exam.title,
            duration: Duration(seconds: data['remaining_seconds']),
            initialAnswers: {
              for (final q in questions)
                if (q['selected_option_label'] != null)
                  q['question_no'] as int: q['selected_option_label'] as String,
            },
            questions: [
              for (final q in questions)
                ExamQuestion(
                  questionNo: q['question_no'],
                  partNo: q['part_no'],
                  questionText: q['question_text'] ?? '',
                  options: {
                    for (final o in q['options'])
                      o['label'] as String: o['text'] as String,
                  },
                  passages: [
                    for (final part in contents)
                      if (part['passage_id'] == q['passage_id'])
                        if (part['content_type'] == 'IMAGE')
                          _PassageImage(
                            image: Image.network(
                              api.uri('$path/images/${part['id']}').toString(),
                              headers: api.headers,
                              fit: BoxFit.contain,
                              errorBuilder: (_, _, _) => const Text(
                                'Không tải được hình ảnh. Kiểm tra kết nối mạng.',
                              ),
                            ),
                          )
                        else if (q['part_no'] == 6)
                          _ClozePassage(
                            text: part['text_content'] ?? '',
                            number: q['question_no'],
                          )
                        else
                          Text(
                            part['text_content'] ?? '',
                            style: const TextStyle(height: 1.55),
                          ),
                  ],
                ),
            ],
            onSave: (answers) => api.request('PATCH', '$path/answers', answers),
            onResume: () => api.request('GET', path),
            onSubmit: (answers, _) async {
              final score = await api.request('POST', '$path/submit', {
                for (final q in questions)
                  q['question_no'] as int: answers[q['question_no']],
              });
              if (ctx.mounted) Navigator.pop(ctx, score);
            },
          ),
        ),
      );
      if (!mounted || result == null) return;
      final returnHome = widget.onReturnHome;
      Navigator.pushAndRemoveUntil(
        context,
        MaterialPageRoute(
          builder: (ctx) => ResultScreen(
            correct: result['correct_count'],
            wrong: result['wrong_count'],
            unanswered: result['skipped_count'],
            total: result['total_questions'],
            elapsed: DateTime.parse(
              "${result['submitted_at']}Z",
            ).difference(DateTime.parse("${result['started_at']}Z")),
            onHome: () {
              returnHome?.call();
              Navigator.popUntil(ctx, (route) => route.isFirst);
            },
          ),
        ),
        (route) => route.isFirst,
      );
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              e is ApiException
                  ? e.message
                  : 'Không mở được bài thi. Kiểm tra kết nối và thử lại.',
            ),
          ),
        );
      }
    } finally {
      client.close();
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Thông tin đề thi')),
    bottomNavigationBar: SafeArea(
      top: false,
      minimum: const EdgeInsets.fromLTRB(20, 8, 20, 16),
      child: FilledButton.icon(
        onPressed: busy ? null : start,
        icon: const Icon(Icons.play_arrow_rounded),
        label: Text(busy ? 'Đang mở bài thi…' : 'Bắt đầu làm bài'),
      ),
    ),
    body: SafeArea(
      child: ListView(
        padding: const EdgeInsets.fromLTRB(20, 8, 20, 28),
        children: [
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              color: AppColors.blueTint,
              borderRadius: BorderRadius.circular(18),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Icon(
                  Icons.menu_book_rounded,
                  size: 30,
                  color: AppColors.primary,
                ),
                const SizedBox(height: 18),
                Text(
                  exam.title,
                  style: Theme.of(context).textTheme.headlineSmall,
                ),
                const SizedBox(height: 9),
                const Text(
                  'TOEIC Reading',
                  style: TextStyle(color: AppColors.textSecondary),
                ),
              ],
            ),
          ),
          const SizedBox(height: 20),
          Row(
            children: [
              Expanded(
                child: _SummaryTile(
                  icon: Icons.timer_outlined,
                  value: '${exam.durationMinutes} phút',
                  label: 'Thời gian',
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: _SummaryTile(
                  icon: Icons.format_list_numbered_rounded,
                  value: '${exam.totalQuestions}',
                  label: 'Câu hỏi',
                ),
              ),
            ],
          ),
          const SizedBox(height: 26),
          Text(
            'Cấu trúc bài thi',
            style: Theme.of(context).textTheme.titleLarge,
          ),
          const SizedBox(height: 14),
          const _PartRow(
            part: 'Part 5',
            name: 'Incomplete Sentences',
            count: '30 câu',
          ),
          const _PartRow(
            part: 'Part 6',
            name: 'Text Completion',
            count: '16 câu',
          ),
          const _PartRow(
            part: 'Part 7',
            name: 'Reading Comprehension',
            count: '54 câu',
          ),
          const SizedBox(height: 22),
          Text('Hướng dẫn', style: Theme.of(context).textTheme.titleLarge),
          const SizedBox(height: 10),
          const _Instruction(
            text:
                'Bài thi gồm các câu hỏi trắc nghiệm với bốn lựa chọn A, B, C và D.',
          ),
          const _Instruction(
            text: 'Bạn có thể đánh dấu câu hỏi để xem lại trước khi nộp bài.',
          ),
          const _Instruction(
            text:
                'Kết quả chỉ được hiển thị sau khi hệ thống xác nhận nộp bài.',
          ),
          const SizedBox(height: 26),
          const SizedBox(height: 10),
          const Text(
            'Chạm lại đáp án để bỏ chọn. Nếu bạn rời bài thi, thời gian vẫn tiếp tục chạy.',
            textAlign: TextAlign.center,
            style: TextStyle(
              color: AppColors.textSecondary,
              fontSize: 12,
              height: 1.4,
            ),
          ),
        ],
      ),
    ),
  );
}

class _SummaryTile extends StatelessWidget {
  const _SummaryTile({
    required this.icon,
    required this.value,
    required this.label,
  });

  final IconData icon;
  final String value;
  final String label;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.all(15),
    decoration: BoxDecoration(
      color: Colors.white,
      border: Border.all(color: AppColors.border),
      borderRadius: BorderRadius.circular(14),
    ),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(icon, color: AppColors.primary),
        const SizedBox(height: 12),
        Text(value, style: Theme.of(context).textTheme.titleMedium),
        const SizedBox(height: 3),
        Text(
          label,
          style: const TextStyle(color: AppColors.textSecondary, fontSize: 12),
        ),
      ],
    ),
  );
}

class _PartRow extends StatelessWidget {
  const _PartRow({required this.part, required this.name, required this.count});

  final String part;
  final String name;
  final String count;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.symmetric(vertical: 11),
    child: Row(
      children: [
        Container(
          width: 58,
          padding: const EdgeInsets.symmetric(vertical: 7),
          decoration: BoxDecoration(
            color: AppColors.blueTint,
            borderRadius: BorderRadius.circular(8),
          ),
          child: Text(
            part,
            textAlign: TextAlign.center,
            style: const TextStyle(
              color: AppColors.primary,
              fontWeight: FontWeight.w700,
              fontSize: 12,
            ),
          ),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Text(
            name,
            style: const TextStyle(fontWeight: FontWeight.w500),
          ),
        ),
        Text(
          count,
          style: const TextStyle(color: AppColors.textSecondary, fontSize: 12),
        ),
      ],
    ),
  );
}

class _Instruction extends StatelessWidget {
  const _Instruction({required this.text});

  final String text;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: 10),
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Icon(
          Icons.check_circle_outline_rounded,
          size: 19,
          color: AppColors.success,
        ),
        const SizedBox(width: 9),
        Expanded(child: Text(text, style: const TextStyle(height: 1.4))),
      ],
    ),
  );
}

class _ClozePassage extends StatelessWidget {
  const _ClozePassage({required this.text, required this.number});
  final String text;
  final int number;
  static final _marker = RegExp(r'\{\{(\d+)\}\}');

  @override
  Widget build(BuildContext context) {
    final spans = <TextSpan>[];
    int pos = 0;
    for (final match in _marker.allMatches(text)) {
      final active = match[1] == number.toString();
      spans.add(TextSpan(text: text.substring(pos, match.start)));
      spans.add(
        TextSpan(
          text: '(${match[1]}) ____',
          style: TextStyle(
            color: active ? AppColors.secondary : AppColors.textSecondary,
            backgroundColor: active ? AppColors.blueTint : null,
            fontWeight: active ? FontWeight.w800 : FontWeight.w500,
          ),
        ),
      );
      pos = match.end;
    }
    spans.add(TextSpan(text: text.substring(pos)));
    return Text.rich(
      TextSpan(children: spans),
      style: const TextStyle(height: 1.55, color: AppColors.textPrimary),
    );
  }
}

class _PassageImage extends StatelessWidget {
  const _PassageImage({required this.image});
  final Image image;

  @override
  Widget build(BuildContext context) => InkWell(
    onTap: () => showDialog<void>(
      context: context,
      useSafeArea: true,
      builder: (ctx) => Dialog.fullscreen(
        child: Scaffold(
          appBar: AppBar(
            leading: CloseButton(onPressed: () => Navigator.pop(ctx)),
            title: const Text('Ảnh bài đọc'),
          ),
          body: InteractiveViewer(maxScale: 6, child: Center(child: image)),
        ),
      ),
    ),
    child: Column(
      children: [
        image,
        const Padding(
          padding: EdgeInsets.only(top: 6),
          child: Text(
            'Chạm để phóng to',
            style: TextStyle(color: AppColors.primary, fontSize: 12),
          ),
        ),
      ],
    ),
  );
}
