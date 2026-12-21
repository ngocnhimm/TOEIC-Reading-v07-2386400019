import 'package:flutter/material.dart';
import '../../widgets/reading_banner.dart';

import '../../core/theme/app_colors.dart';
import '../../models/exam.dart';
import '../../models/student.dart';
import '../../services/api_service.dart';
import '../../widgets/empty_state.dart';
import '../../widgets/exam_card.dart';
import '../exam/exam_detail_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({
    super.key,
    required this.student,
    required this.api,
    required this.onOpenExams,
  });

  final Student student;
  final ApiService api;
  final VoidCallback onOpenExams;

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  late Future<List<Exam>> _exams;

  @override
  void initState() {
    super.initState();
    _exams = widget.api.getExams();
  }

  Future<void> _refresh() async {
    final request = widget.api.getExams();
    setState(() => _exams = request);
    try {
      await request;
    } catch (_) {}
  }

  void _openExam(Exam exam) => Navigator.of(
    context,
  ).push(MaterialPageRoute<void>(builder: (_) => ExamDetailScreen(exam: exam)));

  @override
  Widget build(BuildContext context) => RefreshIndicator(
    onRefresh: _refresh,
    child: FutureBuilder<List<Exam>>(
      future: _exams,
      builder: (context, snapshot) {
        final exams = snapshot.data ?? const <Exam>[];
        return ListView(
          padding: const EdgeInsets.fromLTRB(20, 20, 20, 28),
          children: [
            Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        AppColors.preview
                            ? 'Reading V2 · Sinh viên'
                            : 'TOEIC READING',
                        style: TextStyle(
                          color: AppColors.primary,
                          fontSize: 11,
                          letterSpacing: 1.1,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const SizedBox(height: 5),
                      Text(
                        'Xin chào, ${widget.student.displayName}',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: Theme.of(context).textTheme.titleLarge,
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 12),
                CircleAvatar(
                  radius: 22,
                  backgroundColor: AppColors.blueTint,
                  child: Text(
                    widget.student.displayName.substring(0, 1).toUpperCase(),
                    style: const TextStyle(
                      color: AppColors.primary,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 24),
            if (AppColors.preview)
              ReadingBanner(onOpen: widget.onOpenExams)
            else
              Container(
                padding: const EdgeInsets.all(20),
                decoration: BoxDecoration(
                  color: AppColors.secondary,
                  borderRadius: BorderRadius.circular(18),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'Sẵn sàng luyện Reading?',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 19,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 7),
                    const Text(
                      'Chọn đề thi đã xuất bản và xem thông tin bài làm.',
                      style: TextStyle(color: Color(0xFFDCE8FF), height: 1.4),
                    ),
                    const SizedBox(height: 17),
                    OutlinedButton.icon(
                      onPressed: widget.onOpenExams,
                      style: OutlinedButton.styleFrom(
                        backgroundColor: Colors.white,
                        foregroundColor: AppColors.secondary,
                        side: BorderSide.none,
                      ),
                      icon: const Icon(Icons.arrow_forward_rounded, size: 18),
                      label: const Text('Khám phá đề thi'),
                    ),
                  ],
                ),
              ),
            const SizedBox(height: 25),
            Row(
              children: [
                Expanded(
                  child: Text(
                    'Đề thi dành cho bạn',
                    style: Theme.of(context).textTheme.titleLarge,
                  ),
                ),
                TextButton(
                  onPressed: widget.onOpenExams,
                  child: const Text('Xem tất cả'),
                ),
              ],
            ),
            const SizedBox(height: 5),
            if (snapshot.connectionState == ConnectionState.waiting &&
                !snapshot.hasData)
              const Padding(
                padding: EdgeInsets.all(32),
                child: Center(child: CircularProgressIndicator()),
              )
            else if (snapshot.hasError)
              EmptyState(
                icon: Icons.cloud_off_outlined,
                title: 'Không thể tải đề thi',
                message: snapshot.error.toString(),
                action: OutlinedButton.icon(
                  onPressed: _refresh,
                  icon: const Icon(Icons.refresh),
                  label: const Text('Thử lại'),
                ),
              )
            else if (exams.isEmpty)
              const EmptyState(
                icon: Icons.auto_stories_outlined,
                title: 'Chưa có đề thi được xuất bản',
                message: 'Khi có đề mới, bạn sẽ tìm thấy chúng tại đây.',
              )
            else
              ...exams
                  .take(3)
                  .map(
                    (exam) => Padding(
                      padding: const EdgeInsets.only(bottom: 12),
                      child: ExamCard(exam: exam, onTap: () => _openExam(exam)),
                    ),
                  ),
          ],
        );
      },
    ),
  );
}
