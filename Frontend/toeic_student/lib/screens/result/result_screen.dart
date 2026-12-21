import 'package:flutter/material.dart';

import '../../core/theme/app_colors.dart';

class ResultScreen extends StatelessWidget {
  const ResultScreen({
    super.key,
    required this.correct,
    required this.wrong,
    required this.unanswered,
    required this.total,
    required this.elapsed,
    this.onReview,
    required this.onHome,
    this.partStats = const {},
  });

  final int correct;
  final int wrong;
  final int unanswered;
  final int total;
  final Duration elapsed;
  final Map<int, int> partStats;
  final VoidCallback? onReview;
  final VoidCallback onHome;

  @override
  Widget build(BuildContext context) {
    final accuracy = total == 0 ? 0 : (100 * correct / total).round();
    final minutes = elapsed.inMinutes;
    final seconds = elapsed.inSeconds % 60;
    return Scaffold(
      appBar: AppBar(
        title: const Text('Kết quả bài thi'),
        automaticallyImplyLeading: false,
      ),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(20, 12, 20, 24),
          children: [
            Container(
              padding: const EdgeInsets.symmetric(vertical: 24),
              decoration: BoxDecoration(
                color: AppColors.blueTint,
                borderRadius: BorderRadius.circular(18),
              ),
              child: AppColors.preview
                  ? Column(
                      children: [
                        SizedBox.square(
                          dimension: 146,
                          child: Stack(
                            alignment: Alignment.center,
                            children: [
                              Positioned.fill(
                                child: CircularProgressIndicator(
                                  value: total == 0 ? 0 : correct / total,
                                  strokeWidth: 10,
                                  strokeCap: StrokeCap.round,
                                  backgroundColor: Colors.white,
                                  color: AppColors.primary,
                                ),
                              ),
                              Column(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Text(
                                    '$accuracy%',
                                    style: const TextStyle(
                                      fontSize: 34,
                                      fontWeight: FontWeight.w800,
                                      color: AppColors.secondary,
                                    ),
                                  ),
                                  const Text('Chính xác'),
                                ],
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 21),
                        Text(
                          '$correct / $total',
                          style: Theme.of(context).textTheme.titleLarge,
                        ),
                        const Text('Số câu trả lời đúng'),
                      ],
                    )
                  : Column(
                      children: [
                        const Icon(
                          Icons.task_alt_rounded,
                          color: AppColors.primary,
                          size: 38,
                        ),
                        const SizedBox(height: 12),
                        Text(
                          '$correct / $total',
                          style: const TextStyle(
                            fontSize: 32,
                            fontWeight: FontWeight.w800,
                            color: AppColors.textPrimary,
                          ),
                        ),
                        const SizedBox(height: 5),
                        const Text(
                          'Số câu trả lời đúng',
                          style: TextStyle(color: AppColors.textSecondary),
                        ),
                        const SizedBox(height: 14),
                        Text(
                          '$accuracy% chính xác',
                          style: const TextStyle(
                            color: AppColors.primary,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ],
                    ),
            ),
            const SizedBox(height: 20),
            Row(
              children: [
                Expanded(
                  child: _Metric(
                    label: 'Đúng',
                    value: '$correct',
                    color: AppColors.success,
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: _Metric(
                    label: 'Sai',
                    value: '$wrong',
                    color: AppColors.error,
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: _Metric(
                    label: 'Bỏ trống',
                    value: '$unanswered',
                    color: AppColors.warning,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 15),
            _Metric(
              label: 'Thời gian làm bài',
              value: '$minutes phút $seconds giây',
              color: AppColors.textPrimary,
            ),
            if (partStats.isNotEmpty) ...[
              const SizedBox(height: 25),
              Text(
                'Kết quả theo Part',
                style: Theme.of(context).textTheme.titleLarge,
              ),
              const SizedBox(height: 10),
              ...partStats.entries.map(
                (entry) => ListTile(
                  contentPadding: EdgeInsets.zero,
                  title: Text('Part ${entry.key}'),
                  trailing: Text(
                    '${entry.value} câu đúng',
                    style: const TextStyle(fontWeight: FontWeight.w600),
                  ),
                ),
              ),
            ],
            const SizedBox(height: 26),
            if (onReview != null)
              FilledButton.icon(
                onPressed: onReview,
                icon: const Icon(Icons.fact_check_outlined),
                label: const Text('Xem lại bài làm'),
              ),
            const SizedBox(height: 10),
            OutlinedButton.icon(
              onPressed: onHome,
              icon: const Icon(Icons.home_outlined),
              label: const Text('Về trang chủ'),
            ),
          ],
        ),
      ),
    );
  }
}

class _Metric extends StatelessWidget {
  const _Metric({
    required this.label,
    required this.value,
    required this.color,
  });

  final String label;
  final String value;
  final Color color;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.all(14),
    decoration: BoxDecoration(
      color: Colors.white,
      border: Border.all(color: AppColors.border),
      borderRadius: BorderRadius.circular(12),
    ),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          value,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: TextStyle(
            color: color,
            fontSize: 18,
            fontWeight: FontWeight.w700,
          ),
        ),
        const SizedBox(height: 5),
        Text(
          label,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: const TextStyle(color: AppColors.textSecondary, fontSize: 12),
        ),
      ],
    ),
  );
}
