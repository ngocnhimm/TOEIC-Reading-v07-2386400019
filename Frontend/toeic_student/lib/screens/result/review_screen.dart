import 'package:flutter/material.dart';

import '../../core/theme/app_colors.dart';

enum ReviewFilter { all, correct, incorrect, unanswered }

class ReviewedQuestion {
  const ReviewedQuestion({
    required this.questionNo,
    required this.partNo,
    required this.questionText,
    required this.options,
    required this.correctOption,
    this.selectedOption,
    this.explanation,
    this.hint,
    this.passage,
  });

  final int questionNo;
  final int partNo;
  final String questionText;
  final Map<String, String> options;
  final String correctOption;
  final String? selectedOption;
  final String? explanation;
  final String? hint;
  final String? passage;

  bool get isCorrect => selectedOption == correctOption;
}

class ReviewScreen extends StatefulWidget {
  const ReviewScreen({super.key, required this.questions});

  final List<ReviewedQuestion> questions;

  @override
  State<ReviewScreen> createState() => _ReviewScreenState();
}

class _ReviewScreenState extends State<ReviewScreen> {
  ReviewFilter _filter = ReviewFilter.all;

  @override
  Widget build(BuildContext context) {
    final filtered = widget.questions
        .where(
          (question) => switch (_filter) {
            ReviewFilter.all => true,
            ReviewFilter.correct => question.isCorrect,
            ReviewFilter.incorrect =>
              question.selectedOption != null && !question.isCorrect,
            ReviewFilter.unanswered => question.selectedOption == null,
          },
        )
        .toList();
    return Scaffold(
      appBar: AppBar(title: const Text('Xem lại bài làm')),
      body: Column(
        children: [
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
            child: SegmentedButton<ReviewFilter>(
              showSelectedIcon: false,
              segments: const [
                ButtonSegment(value: ReviewFilter.all, label: Text('Tất cả')),
                ButtonSegment(value: ReviewFilter.correct, label: Text('Đúng')),
                ButtonSegment(
                  value: ReviewFilter.incorrect,
                  label: Text('Sai'),
                ),
                ButtonSegment(
                  value: ReviewFilter.unanswered,
                  label: Text('Bỏ trống'),
                ),
              ],
              selected: {_filter},
              onSelectionChanged: (value) =>
                  setState(() => _filter = value.first),
            ),
          ),
          Expanded(
            child: filtered.isEmpty
                ? Center(
                    child: Text(
                      widget.questions.isEmpty
                          ? 'Chưa có dữ liệu xem lại.'
                          : 'Không có câu hỏi trong bộ lọc này.',
                    ),
                  )
                : ListView.separated(
                    padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
                    itemCount: filtered.length,
                    separatorBuilder: (_, _) => const SizedBox(height: 12),
                    itemBuilder: (context, index) =>
                        _ReviewQuestionCard(question: filtered[index]),
                  ),
          ),
        ],
      ),
    );
  }
}

class _ReviewQuestionCard extends StatelessWidget {
  const _ReviewQuestionCard({required this.question});

  final ReviewedQuestion question;

  @override
  Widget build(BuildContext context) {
    final statusColor = question.selectedOption == null
        ? AppColors.warning
        : question.isCorrect
        ? AppColors.success
        : AppColors.error;
    final statusText = question.selectedOption == null
        ? 'Chưa trả lời'
        : question.isCorrect
        ? 'Chính xác'
        : 'Chưa chính xác';
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        border: Border.all(color: AppColors.border),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  'Câu ${question.questionNo} · Part ${question.partNo}',
                  style: const TextStyle(
                    color: AppColors.textSecondary,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
              Text(
                statusText,
                style: TextStyle(
                  color: statusColor,
                  fontSize: 12,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ],
          ),
          if (question.passage?.isNotEmpty == true) ...[
            const SizedBox(height: 12),
            Text(
              question.passage!,
              style: const TextStyle(
                height: 1.45,
                color: AppColors.textSecondary,
              ),
            ),
          ],
          const SizedBox(height: 12),
          Text(
            question.questionText,
            style: const TextStyle(fontWeight: FontWeight.w600, height: 1.45),
          ),
          const SizedBox(height: 12),
          ...question.options.entries.map((option) {
            final isCorrect = option.key == question.correctOption;
            final isSelectedWrong =
                option.key == question.selectedOption && !isCorrect;
            final color = isCorrect
                ? AppColors.success
                : isSelectedWrong
                ? AppColors.error
                : AppColors.border;
            return Padding(
              padding: const EdgeInsets.only(bottom: 7),
              child: Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: isCorrect
                      ? const Color(0xFFF0FDF4)
                      : isSelectedWrong
                      ? const Color(0xFFFEF2F2)
                      : Colors.white,
                  border: Border.all(color: color),
                  borderRadius: BorderRadius.circular(9),
                ),
                child: Row(
                  children: [
                    Text(
                      option.key,
                      style: TextStyle(
                        color: isCorrect || isSelectedWrong
                            ? color
                            : AppColors.textSecondary,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(width: 9),
                    Expanded(
                      child: Text(
                        option.value,
                        style: const TextStyle(height: 1.35),
                      ),
                    ),
                    if (isCorrect)
                      const Icon(
                        Icons.check_circle,
                        color: AppColors.success,
                        size: 18,
                      ),
                    if (isSelectedWrong)
                      const Icon(
                        Icons.cancel,
                        color: AppColors.error,
                        size: 18,
                      ),
                  ],
                ),
              ),
            );
          }),
          if (question.hint?.isNotEmpty == true ||
              question.explanation?.isNotEmpty == true) ...[
            const Divider(height: 18),
            if (question.hint?.isNotEmpty == true)
              Text(
                'Gợi ý: ${question.hint}',
                style: const TextStyle(
                  color: AppColors.textSecondary,
                  height: 1.4,
                ),
              ),
            if (question.explanation?.isNotEmpty == true) ...[
              const SizedBox(height: 7),
              Text(
                'Giải thích: ${question.explanation}',
                style: const TextStyle(
                  color: AppColors.textPrimary,
                  height: 1.45,
                ),
              ),
            ],
          ],
        ],
      ),
    );
  }
}
