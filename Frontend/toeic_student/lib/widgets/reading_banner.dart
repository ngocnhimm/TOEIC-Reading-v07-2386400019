import 'package:flutter/material.dart';

import '../core/theme/app_colors.dart';

class ReadingBanner extends StatelessWidget {
  const ReadingBanner({super.key, this.onOpen});
  final VoidCallback? onOpen;
  @override
  Widget build(BuildContext context) {
    final login = onOpen == null;
    return DecoratedBox(
      decoration: BoxDecoration(
        color: AppColors.secondary,
        borderRadius: BorderRadius.circular(24),
      ),
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  flex: 5,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'TOEIC',
                        style: TextStyle(
                          letterSpacing: 2.2,
                          color: Color(0xffa5e6ce),
                          fontWeight: FontWeight.w800,
                          fontSize: 12,
                        ),
                      ),
                      const SizedBox(height: 4),
                      const FittedBox(
                        fit: BoxFit.scaleDown,
                        child: Text(
                          'Reading',
                          style: TextStyle(
                            fontFamily: 'serif',
                            color: Colors.white,
                            fontSize: 32,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                      const SizedBox(height: 7),
                      Text(
                        login ? 'Dành cho sinh viên' : '100 câu · 75 phút',
                        style: const TextStyle(
                          color: Color(0xffe0efe9),
                          fontSize: 13,
                        ),
                      ),
                    ],
                  ),
                ),
                const Expanded(
                  flex: 5,
                  child: AspectRatio(
                    aspectRatio: 1.18,
                    child: CustomPaint(painter: BookArt()),
                  ),
                ),
              ],
            ),
            if (!login) ...[
              const SizedBox(height: 18),
              FilledButton.icon(
                style: FilledButton.styleFrom(
                  backgroundColor: AppColors.apricot,
                  foregroundColor: AppColors.secondary,
                  minimumSize: const Size.fromHeight(46),
                ),
                onPressed: onOpen,
                icon: const Icon(Icons.arrow_forward_rounded, size: 19),
                label: const Text('Khám phá đề thi'),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class BookArt extends CustomPainter {
  const BookArt();
  @override
  void paint(Canvas c, Size size) {
    c.scale(size.width / 150, size.height / 126);
    final ink = Paint()..isAntiAlias = true;
    void shape(Path path, int color) =>
        c.drawPath(path, ink..color = Color(color));
    for (final radius in [45.0, 56.0]) {
      c.drawCircle(
        const Offset(76, 61),
        radius,
        Paint()
          ..style = PaintingStyle.stroke
          ..color = const Color(0x446fcab1),
      );
    }
    c.drawCircle(const Offset(76, 52), 34, ink..color = AppColors.apricot);
    shape(
      Path()
        ..moveTo(43, 86)
        ..quadraticBezierTo(-9, 52, 11, 39)
        ..quadraticBezierTo(23, 32, 43, 86)
        ..moveTo(108, 84)
        ..quadraticBezierTo(113, 20, 135, 24)
        ..quadraticBezierTo(150, 41, 108, 84)
        ..moveTo(111, 86)
        ..quadraticBezierTo(141, 49, 149, 65)
        ..quadraticBezierTo(155, 77, 111, 86),
      0xff61b99f,
    );
    shape(
      Path()
        ..moveTo(6, 98)
        ..lineTo(22, 52)
        ..lineTo(73, 74)
        ..lineTo(128, 46)
        ..lineTo(145, 92)
        ..lineTo(76, 117)
        ..close(),
      0xff7bc6ab,
    );
    shape(
      Path()
        ..moveTo(12, 92)
        ..lineTo(30, 47)
        ..lineTo(76, 67)
        ..lineTo(118, 39)
        ..lineTo(139, 84)
        ..quadraticBezierTo(93, 93, 76, 112)
        ..quadraticBezierTo(55, 96, 12, 92),
      0xffd3e4c9,
    );
    shape(
      Path()
        ..moveTo(76, 110)
        ..quadraticBezierTo(58, 87, 17, 81)
        ..lineTo(31, 37)
        ..quadraticBezierTo(58, 42, 77, 62)
        ..close(),
      0xfffff9e7,
    );
    shape(
      Path()
        ..moveTo(76, 110)
        ..quadraticBezierTo(95, 83, 134, 75)
        ..lineTo(119, 32)
        ..quadraticBezierTo(95, 38, 77, 62)
        ..close(),
      0xfff4eecf,
    );
    for (final dy in [0.0, 8.0, 16.0]) {
      c.drawPath(
        Path()
          ..moveTo(32 - dy / 4, 49 + dy)
          ..quadraticBezierTo(57, 56 + dy, 69, 68 + dy)
          ..moveTo(86, 66 + dy)
          ..quadraticBezierTo(103, 50 + dy, 116 + dy / 4, 46 + dy),
        Paint()
          ..strokeWidth = 1.4
          ..color = const Color(0xffabc4ae)
          ..style = PaintingStyle.stroke,
      );
    }
    shape(
      Path()
        ..moveTo(96, 44)
        ..lineTo(106, 38)
        ..lineTo(114, 68)
        ..lineTo(106, 66)
        ..lineTo(102, 73)
        ..close(),
      0xffef7952,
    );
    for (final p in [
      const Offset(31, 20),
      const Offset(115, 12),
      const Offset(137, 104),
    ]) {
      c.drawPath(
        Path()
          ..moveTo(p.dx - 5, p.dy)
          ..lineTo(p.dx + 5, p.dy)
          ..moveTo(p.dx, p.dy - 5)
          ..lineTo(p.dx, p.dy + 5),
        Paint()
          ..color = AppColors.apricot
          ..strokeWidth = 2
          ..style = PaintingStyle.stroke,
      );
    }
  }

  @override
  bool shouldRepaint(BookArt oldDelegate) => false;
}
