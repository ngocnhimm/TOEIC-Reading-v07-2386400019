import 'package:flutter/material.dart';

abstract final class AppColors {
  static const preview = bool.fromEnvironment('READING_V2', defaultValue: true);
  static const apricot = Color(0xFFFFB679);
  static const primary = preview ? Color(0xFF106958) : Color(0xFF2563EB);
  static const secondary = preview ? Color(0xFF103E3C) : Color(0xFF1E40AF);
  static const background = preview ? Color(0xFFF5F6EF) : Color(0xFFF8FAFC);
  static const surface = Color(0xFFFFFFFF);
  static const textPrimary = preview ? Color(0xFF132F2E) : Color(0xFF0F172A);
  static const textSecondary = preview ? Color(0xFF536C65) : Color(0xFF64748B);
  static const success = preview ? Color(0xFF117450) : Color(0xFF16A34A);
  static const warning = preview ? Color(0xFF994C1B) : Color(0xFFD97706);
  static const error = preview ? Color(0xFFB3352C) : Color(0xFFDC2626);
  static const border = preview ? Color(0xFFDCE5DF) : Color(0xFFE2E8F0);
  static const blueTint = preview ? Color(0xFFE3F4EC) : Color(0xFFEFF6FF);
}
