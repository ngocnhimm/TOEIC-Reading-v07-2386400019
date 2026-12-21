import 'package:flutter/material.dart';

import '../../widgets/empty_state.dart';

class HistoryScreen extends StatelessWidget {
  const HistoryScreen({super.key, this.onExplore});
  final VoidCallback? onExplore;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Padding(
        padding: const EdgeInsets.fromLTRB(20, 20, 20, 12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Lịch sử làm bài',
              style: Theme.of(context).textTheme.headlineSmall,
            ),
            const SizedBox(height: 5),
            const Text('Theo dõi các lượt thi đã hoàn thành.'),
          ],
        ),
      ),
      Expanded(
        child: SingleChildScrollView(
          child: EmptyState(
            icon: Icons.history_rounded,
            title: 'Chưa có lịch sử làm bài',
            message:
                'Hiện chưa có dữ liệu để hiển thị. Bạn có thể chọn đề thi để luyện tập.',
            action: onExplore == null
                ? null
                : FilledButton(
                    onPressed: onExplore,
                    child: const Text('Khám phá đề thi ngay'),
                  ),
          ),
        ),
      ),
    ],
  );
}
