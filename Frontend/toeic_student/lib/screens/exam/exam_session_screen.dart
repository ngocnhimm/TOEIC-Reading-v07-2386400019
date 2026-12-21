import 'dart:async';

import 'package:flutter/material.dart';

import '../../core/theme/app_colors.dart';

class ExamQuestion {
  const ExamQuestion({
    required this.questionNo,
    required this.partNo,
    required this.questionText,
    required this.options,
    this.passages = const [],
  });

  final int questionNo;
  final int partNo;
  final String questionText;
  final Map<String, String> options;
  final List<Widget> passages;
}

class ExamSessionScreen extends StatefulWidget {
  const ExamSessionScreen({
    super.key,
    required this.examTitle,
    required this.questions,
    required this.duration,
    required this.onSubmit,
    this.initialAnswers = const {},
    this.onSave,
    this.onResume,
  });

  final String examTitle;
  final List<ExamQuestion> questions;
  final Duration duration;
  final Map<int, String> initialAnswers;
  final Future<Map<String, dynamic>> Function(Map<int, String?>)? onSave;
  final Future<Map<String, dynamic>> Function()? onResume;
  final Future<void> Function(Map<int, String> answers, Set<int> flagged)
  onSubmit;

  @override
  State<ExamSessionScreen> createState() => _ExamSessionScreenState();
}

class _ExamSessionScreenState extends State<ExamSessionScreen>
    with WidgetsBindingObserver {
  final _pending = <int, String?>{};
  bool _saving = false;
  bool _offline = false;
  late DateTime _deadline;

  void _select(String label) {
    if (_submitting || _secondsRemaining == 0) return;
    final number = _question.questionNo;
    setState(() {
      if (_answers[number] == label) {
        _answers.remove(number);
      } else {
        _answers[number] = label;
      }
      _pending[number] = _answers[number];
    });
    _flush();
  }

  Future<void> _flush() async {
    if (_saving ||
        widget.onSave == null ||
        _submitting ||
        _secondsRemaining == 0) {
      return;
    }
    _saving = true;
    try {
      while (mounted &&
          _pending.isNotEmpty &&
          !_submitting &&
          _secondsRemaining > 0) {
        final batch = Map.of(_pending);
        await widget.onSave!(batch);
        if (!mounted) return;
        for (final entry in batch.entries) {
          if (_pending[entry.key] == entry.value) _pending.remove(entry.key);
        }
        setState(() => _offline = false);
      }
    } catch (_) {
      if (mounted) setState(() => _offline = true);
    } finally {
      _saving = false;
    }
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed && !_submitting) _sync();
  }

  Future<void> _sync() async {
    if (widget.onResume == null) return;
    try {
      final data = await widget.onResume!();
      if (!mounted || _submitting) return;
      _deadline = DateTime.now().add(
        Duration(seconds: data['remaining_seconds']),
      );
      _tick();
    } catch (_) {
      if (mounted) _tick();
    }
  }

  void _tick() {
    if (!mounted || _submitting) return;
    final ms = _deadline.difference(DateTime.now()).inMilliseconds;
    final seconds = ms <= 0 ? 0 : (ms / 1000).ceil();
    setState(() => _secondsRemaining = seconds);
    if (seconds == 0) {
      _timer?.cancel();
      Navigator.of(
        context,
      ).popUntil((route) => route == ModalRoute.of(context));
      _submit(force: true);
    } else if (_offline && seconds % 5 == 0) {
      _flush();
    }
  }

  final Map<int, String> _answers = {};
  final Set<int> _flagged = {};
  Timer? _timer;
  late int _secondsRemaining;
  int _currentIndex = 0;
  bool _submitting = false;

  ExamQuestion get _question => widget.questions[_currentIndex];

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _answers.addAll(widget.initialAnswers);
    _secondsRemaining = widget.duration.inSeconds;
    _deadline = DateTime.now().add(widget.duration);
    _timer = Timer.periodic(const Duration(seconds: 1), (_) => _tick());
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _timer?.cancel();
    super.dispose();
  }

  String get _timeLabel {
    final minutes = (_secondsRemaining ~/ 60).toString().padLeft(2, '0');
    final seconds = (_secondsRemaining % 60).toString().padLeft(2, '0');
    return '$minutes:$seconds';
  }

  Future<void> _submit({bool force = false}) async {
    if (_submitting) return;
    if (!force) {
      final shouldSubmit = await showDialog<bool>(
        context: context,
        builder: (context) => _SubmitConfirmationDialog(
          answered: _answers.length,
          unanswered: widget.questions.length - _answers.length,
          flagged: _flagged.length,
          timeRemaining: _timeLabel,
        ),
      );
      if (shouldSubmit != true || !mounted || _submitting) return;
    }
    setState(() => _submitting = true);
    _timer?.cancel();
    try {
      await widget.onSubmit(
        Map.unmodifiable(_answers),
        Set.unmodifiable(_flagged),
      );
    } catch (error) {
      if (mounted) {
        setState(() => _submitting = false);
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Chưa xác nhận được kết quả. Hãy thử nộp lại.'),
          ),
        );
        if (_secondsRemaining > 0) {
          _timer = Timer.periodic(const Duration(seconds: 1), (_) => _tick());
        }
      }
    }
  }

  Future<void> _openNavigator() async {
    final index = await showModalBottomSheet<int>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      backgroundColor: Colors.white,
      builder: (context) => SafeArea(
        top: false,
        child: _QuestionNavigator(
          questions: widget.questions,
          currentIndex: _currentIndex,
          answers: _answers,
          flagged: _flagged,
        ),
      ),
    );
    if (index != null && mounted) setState(() => _currentIndex = index);
  }

  void _move(int delta) {
    final target = (_currentIndex + delta).clamp(
      0,
      widget.questions.length - 1,
    );
    setState(() => _currentIndex = target);
  }

  @override
  Widget build(BuildContext context) {
    if (widget.questions.isEmpty) {
      return const Scaffold(
        body: Center(child: Text('Bài thi chưa có câu hỏi.')),
      );
    }
    final progress = (_currentIndex + 1) / widget.questions.length;
    final partLabel = switch (_question.partNo) {
      5 => 'Part 5 · Incomplete Sentences',
      6 => 'Part 6 · Text Completion',
      7 => 'Part 7 · Reading Comprehension',
      _ => 'Part ${_question.partNo}',
    };
    return Scaffold(
      appBar: AppBar(
        title: Text(
          widget.examTitle,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
        ),
        actions: [
          TextButton.icon(
            onPressed: _openNavigator,
            icon: const Icon(Icons.grid_view_rounded, size: 18),
            label: Text('${_currentIndex + 1}/${widget.questions.length}'),
          ),
        ],
      ),
      body: Column(
        children: [
          if (_offline)
            const Text(
              'Chưa lưu được đáp án. Đang thử lại…',
              style: TextStyle(color: Colors.red),
            ),
          if (_secondsRemaining == 0) const Text('Đã hết giờ. Đáp án đã khóa.'),
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 0, 20, 12),
            child: Row(
              children: [
                Expanded(
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(4),
                    child: LinearProgressIndicator(
                      value: progress,
                      minHeight: 6,
                    ),
                  ),
                ),
                const SizedBox(width: 14),
                Icon(
                  Icons.timer_outlined,
                  size: 18,
                  color: _secondsRemaining < 300
                      ? AppColors.error
                      : AppColors.textSecondary,
                ),
                const SizedBox(width: 5),
                Text(
                  _timeLabel,
                  style: TextStyle(
                    fontFeatures: const [],
                    fontWeight: FontWeight.w700,
                    color: _secondsRemaining < 300
                        ? AppColors.error
                        : AppColors.textPrimary,
                  ),
                ),
              ],
            ),
          ),
          Expanded(
            child: ListView(
              key: ValueKey(_currentIndex),
              padding: const EdgeInsets.fromLTRB(20, 8, 20, 20),
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        partLabel,
                        style: const TextStyle(
                          color: AppColors.primary,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                    Text(
                      'Câu ${_question.questionNo}',
                      style: const TextStyle(
                        color: AppColors.textSecondary,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    IconButton(
                      tooltip: _flagged.contains(_question.questionNo)
                          ? 'Bỏ đánh dấu'
                          : 'Đánh dấu xem lại',
                      onPressed: () => setState(() {
                        _flagged.contains(_question.questionNo)
                            ? _flagged.remove(_question.questionNo)
                            : _flagged.add(_question.questionNo);
                      }),
                      icon: Icon(
                        _flagged.contains(_question.questionNo)
                            ? Icons.flag_rounded
                            : Icons.outlined_flag_rounded,
                        color: _flagged.contains(_question.questionNo)
                            ? AppColors.warning
                            : AppColors.textSecondary,
                      ),
                    ),
                  ],
                ),
                for (final part in _question.passages)
                  Padding(padding: const EdgeInsets.only(top: 12), child: part),
                if (_question.questionText.trim().isNotEmpty) ...[
                  const SizedBox(height: 22),
                  Text(
                    _question.questionText,
                    style: Theme.of(
                      context,
                    ).textTheme.titleLarge?.copyWith(height: 1.45),
                  ),
                ],
                const SizedBox(height: 18),
                ..._question.options.keys.map((label) {
                  final selected = _answers[_question.questionNo] == label;
                  return Padding(
                    padding: const EdgeInsets.only(bottom: 10),
                    child: InkWell(
                      onTap: _submitting || _secondsRemaining == 0
                          ? null
                          : () => _select(label),
                      borderRadius: BorderRadius.circular(12),
                      child: Container(
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: selected ? AppColors.blueTint : Colors.white,
                          border: Border.all(
                            color: selected
                                ? AppColors.primary
                                : AppColors.border,
                            width: selected ? 1.5 : 1,
                          ),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Container(
                              width: 28,
                              height: 28,
                              alignment: Alignment.center,
                              decoration: BoxDecoration(
                                color: selected
                                    ? AppColors.primary
                                    : const Color(0xFFF1F5F9),
                                shape: BoxShape.circle,
                              ),
                              child: Text(
                                'ABCD'[_question.options.keys.toList().indexOf(
                                  label,
                                )],
                                style: TextStyle(
                                  color: selected
                                      ? Colors.white
                                      : AppColors.textSecondary,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Padding(
                                padding: const EdgeInsets.only(top: 4),
                                child: Text(
                                  _question.options[label]!,
                                  style: const TextStyle(height: 1.4),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  );
                }),
              ],
            ),
          ),
          SafeArea(
            top: false,
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 10, 16, 10),
              child: Row(
                children: [
                  IconButton.filledTonal(
                    onPressed: _currentIndex == 0 ? null : () => _move(-1),
                    icon: const Icon(Icons.arrow_back_rounded),
                    tooltip: 'Câu trước',
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: OutlinedButton.icon(
                      onPressed: _openNavigator,
                      icon: const Icon(Icons.grid_view_rounded),
                      label: const Text('Danh sách câu'),
                    ),
                  ),
                  const SizedBox(width: 8),
                  IconButton.filled(
                    onPressed: _currentIndex == widget.questions.length - 1
                        ? null
                        : () => _move(1),
                    icon: const Icon(Icons.arrow_forward_rounded),
                    tooltip: 'Câu tiếp theo',
                  ),
                  const SizedBox(width: 8),
                  IconButton(
                    onPressed: _submitting
                        ? null
                        : () => _submit(force: _secondsRemaining == 0),
                    tooltip: 'Nộp bài',
                    style: IconButton.styleFrom(
                      backgroundColor: AppColors.primary,
                      foregroundColor: Colors.white,
                    ),
                    icon: _submitting
                        ? const SizedBox(
                            width: 20,
                            height: 20,
                            child: CircularProgressIndicator(
                              strokeWidth: 2,
                              color: Colors.white,
                            ),
                          )
                        : const Icon(Icons.send_rounded),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _QuestionNavigator extends StatelessWidget {
  const _QuestionNavigator({
    required this.questions,
    required this.currentIndex,
    required this.answers,
    required this.flagged,
  });

  final List<ExamQuestion> questions;
  final int currentIndex;
  final Map<int, String> answers;
  final Set<int> flagged;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.fromLTRB(20, 12, 20, 20),
    child: Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Center(
          child: Container(
            width: 38,
            height: 4,
            decoration: BoxDecoration(
              color: AppColors.border,
              borderRadius: BorderRadius.circular(4),
            ),
          ),
        ),
        const SizedBox(height: 18),
        Text(
          'Danh sách câu hỏi',
          style: Theme.of(context).textTheme.titleLarge,
        ),
        const SizedBox(height: 5),
        Text(
          '${answers.length} đã trả lời · ${flagged.length} đánh dấu',
          style: const TextStyle(color: AppColors.textSecondary),
        ),
        const SizedBox(height: 16),
        Flexible(
          child: ListView(
            shrinkWrap: true,
            children: [
              for (final partNo
                  in (questions
                      .map((question) => question.partNo)
                      .toSet()
                      .toList()
                    ..sort()))
                _PartQuestionGrid(
                  partNo: partNo,
                  entries: questions
                      .asMap()
                      .entries
                      .where((entry) => entry.value.partNo == partNo)
                      .toList(),
                  currentIndex: currentIndex,
                  answers: answers,
                  flagged: flagged,
                ),
            ],
          ),
        ),
        const SizedBox(height: 14),
        const Wrap(
          spacing: 14,
          runSpacing: 8,
          children: [
            _Legend(
              color: AppColors.preview ? Color(0xff45499e) : AppColors.primary,
              label: 'Hiện tại',
            ),
            _Legend(color: AppColors.success, label: 'Đã trả lời'),
            _Legend(color: AppColors.warning, label: 'Đánh dấu'),
            _Legend(color: AppColors.border, label: 'Chưa trả lời'),
          ],
        ),
      ],
    ),
  );
}

class _PartQuestionGrid extends StatelessWidget {
  const _PartQuestionGrid({
    required this.partNo,
    required this.entries,
    required this.currentIndex,
    required this.answers,
    required this.flagged,
  });

  final int partNo;
  final List<MapEntry<int, ExamQuestion>> entries;
  final int currentIndex;
  final Map<int, String> answers;
  final Set<int> flagged;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Padding(
        padding: const EdgeInsets.only(bottom: 8),
        child: Text(
          'Part $partNo',
          style: const TextStyle(fontWeight: FontWeight.w700),
        ),
      ),
      GridView.builder(
        shrinkWrap: true,
        physics: const NeverScrollableScrollPhysics(),
        gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(
          maxCrossAxisExtent: 54,
          mainAxisSpacing: 8,
          crossAxisSpacing: 8,
          childAspectRatio: 1,
        ),
        itemCount: entries.length,
        itemBuilder: (context, partIndex) {
          final entry = entries[partIndex];
          final question = entry.value;
          final isCurrent = currentIndex == entry.key;
          final isAnswered = answers.containsKey(question.questionNo);
          final isFlagged = flagged.contains(question.questionNo);
          final color = isCurrent
              ? (AppColors.preview
                    ? const Color(0xff45499e)
                    : AppColors.primary)
              : isFlagged
              ? AppColors.warning
              : isAnswered
              ? AppColors.success
              : AppColors.border;
          final foreground = isCurrent || isFlagged || isAnswered
              ? Colors.white
              : AppColors.textPrimary;
          return InkWell(
            onTap: () => Navigator.pop(context, entry.key),
            borderRadius: BorderRadius.circular(10),
            child: Container(
              decoration: BoxDecoration(
                color: isCurrent || isFlagged || isAnswered
                    ? color
                    : Colors.white,
                border: Border.all(color: color),
                borderRadius: BorderRadius.circular(10),
              ),
              alignment: Alignment.center,
              child: Text(
                '${question.questionNo}',
                style: TextStyle(
                  color: foreground,
                  fontWeight: FontWeight.w700,
                  fontSize: 12,
                ),
              ),
            ),
          );
        },
      ),
      const SizedBox(height: 14),
    ],
  );
}

class _Legend extends StatelessWidget {
  const _Legend({required this.color, required this.label});

  final Color color;
  final String label;

  @override
  Widget build(BuildContext context) => Row(
    mainAxisSize: MainAxisSize.min,
    children: [
      Container(
        width: 10,
        height: 10,
        decoration: BoxDecoration(color: color, shape: BoxShape.circle),
      ),
      const SizedBox(width: 5),
      Text(
        label,
        style: const TextStyle(fontSize: 11, color: AppColors.textSecondary),
      ),
    ],
  );
}

class _SubmitConfirmationDialog extends StatelessWidget {
  const _SubmitConfirmationDialog({
    required this.answered,
    required this.unanswered,
    required this.flagged,
    required this.timeRemaining,
  });

  final int answered;
  final int unanswered;
  final int flagged;
  final String timeRemaining;

  @override
  Widget build(BuildContext context) => AlertDialog(
    title: const Text('Nộp bài thi?'),
    content: Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        _SummaryLine(label: 'Đã trả lời', value: '$answered câu'),
        _SummaryLine(label: 'Chưa trả lời', value: '$unanswered câu'),
        _SummaryLine(label: 'Đánh dấu xem lại', value: '$flagged câu'),
        _SummaryLine(label: 'Thời gian còn lại', value: timeRemaining),
      ],
    ),
    actions: [
      TextButton(
        onPressed: () => Navigator.pop(context, false),
        child: const Text('Tiếp tục làm bài'),
      ),
      FilledButton(
        onPressed: () => Navigator.pop(context, true),
        child: const Text('Xác nhận nộp'),
      ),
    ],
  );
}

class _SummaryLine extends StatelessWidget {
  const _SummaryLine({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.symmetric(vertical: 7),
    child: Row(
      children: [
        Expanded(child: Text(label)),
        Text(value, style: const TextStyle(fontWeight: FontWeight.w600)),
      ],
    ),
  );
}
