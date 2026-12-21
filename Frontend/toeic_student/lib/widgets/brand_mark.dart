import 'package:flutter/material.dart';

import '../core/theme/app_colors.dart';

class BrandMark extends StatelessWidget {
  const BrandMark({super.key, this.size = 46});

  final double size;

  @override
  Widget build(BuildContext context) => Container(
    width: size,
    height: size,
    decoration: BoxDecoration(
      color: AppColors.primary,
      borderRadius: BorderRadius.circular(size * .26),
    ),
    child: Icon(Icons.menu_book_rounded, color: Colors.white, size: size * .54),
  );
}
