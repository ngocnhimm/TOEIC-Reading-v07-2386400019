import 'package:flutter/material.dart';

import '../../core/theme/app_colors.dart';
import '../../models/exam.dart';
import '../../services/api_service.dart';
import '../../widgets/empty_state.dart';
import '../../widgets/exam_card.dart';
import 'exam_detail_screen.dart';

class ExamListScreen extends StatefulWidget {
  const ExamListScreen({super.key, required this.api, this.onBack});
  final VoidCallback? onBack;

  final ApiService api;

  @override
  State<ExamListScreen> createState() => _ExamListScreenState();
}

class _ExamListScreenState extends State<ExamListScreen> {
  late Future<List<Exam>> _exams;
  final _search = TextEditingController();
  String _query = '';

  @override
  void initState() {
    super.initState();
    _exams = widget.api.getExams();
    _search.addListener(
      () => setState(() => _query = _search.text.trim().toLowerCase()),
    );
  }

  @override
  void dispose() {
    _search.dispose();
    super.dispose();
  }

  Future<void> _refresh() async {
    final request = widget.api.getExams();
    setState(() => _exams = request);
    try {
      await request;
    } catch (_) {}
  }

  void _openExam(Exam exam) => Navigator.of(context).push(
    MaterialPageRoute<void>(
      builder: (_) => ExamDetailScreen(exam: exam, onReturnHome: widget.onBack),
    ),
  );

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Padding(
        padding: const EdgeInsets.fromLTRB(20, 20, 20, 14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                if (widget.onBack != null) BackButton(onPressed: widget.onBack),
                Expanded(
                  child: Text(
                    AppColors.preview ? 'Danh sách đề thi' : 'Đề thi',
                    style: Theme.of(context).textTheme.headlineSmall,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 5),
            const Text('Chọn một đề để xem thông tin bài thi.'),
            const SizedBox(height: 18),
            TextField(
              controller: _search,
              decoration: InputDecoration(
                hintText: 'Tìm theo tên đề thi',
                prefixIcon: const Icon(Icons.search_rounded),
                suffixIcon: _query.isEmpty
                    ? null
                    : IconButton(
                        tooltip: 'Xóa tìm kiếm',
                        onPressed: _search.clear,
                        icon: const Icon(Icons.close_rounded),
                      ),
              ),
            ),
          ],
        ),
      ),
      Expanded(
        child: RefreshIndicator(
          onRefresh: _refresh,
          child: FutureBuilder<List<Exam>>(
            future: _exams,
            builder: (context, snapshot) {
              if (snapshot.connectionState == ConnectionState.waiting &&
                  !snapshot.hasData) {
                return const Center(child: CircularProgressIndicator());
              }
              if (snapshot.hasError) {
                return ListView(
                  children: [
                    SizedBox(height: MediaQuery.sizeOf(context).height * .2),
                    EmptyState(
                      icon: Icons.cloud_off_outlined,
                      title: 'Chưa tải được đề thi',
                      message: snapshot.error.toString(),
                      action: OutlinedButton.icon(
                        onPressed: _refresh,
                        icon: const Icon(Icons.refresh),
                        label: const Text('Thử lại'),
                      ),
                    ),
                  ],
                );
              }
              final all = snapshot.data ?? const <Exam>[];
              final filtered = all
                  .where((exam) => exam.title.toLowerCase().contains(_query))
                  .toList();
              if (all.isEmpty) {
                return ListView(
                  children: [
                    SizedBox(height: MediaQuery.sizeOf(context).height * .18),
                    const EmptyState(
                      icon: Icons.menu_book_outlined,
                      title: 'Chưa có đề thi được xuất bản',
                      message:
                          'Các đề thi sẽ xuất hiện tại đây sau khi giảng viên xuất bản.',
                    ),
                  ],
                );
              }
              if (filtered.isEmpty) {
                return ListView(
                  children: [
                    SizedBox(height: MediaQuery.sizeOf(context).height * .18),
                    const EmptyState(
                      icon: Icons.search_off_rounded,
                      title: 'Không tìm thấy đề thi',
                      message:
                          'Thử từ khóa khác để tìm trong danh sách hiện có.',
                    ),
                  ],
                );
              }
              return ListView.separated(
                padding: const EdgeInsets.fromLTRB(20, 4, 20, 24),
                itemCount: filtered.length,
                separatorBuilder: (_, _) => const SizedBox(height: 12),
                itemBuilder: (context, index) => ExamCard(
                  exam: filtered[index],
                  onTap: () => _openExam(filtered[index]),
                ),
              );
            },
          ),
        ),
      ),
      const SizedBox(height: 4, child: ColoredBox(color: AppColors.background)),
    ],
  );
}
