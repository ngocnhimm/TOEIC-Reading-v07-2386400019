import 'package:flutter/material.dart';

import 'core/theme/app_theme.dart';
import 'models/student.dart';
import 'screens/auth/login_screen.dart';
import 'screens/home/home_shell.dart';
import 'services/api_service.dart';
import 'widgets/brand_mark.dart';

class ToeicStudentApp extends StatefulWidget {
  const ToeicStudentApp({super.key});

  @override
  State<ToeicStudentApp> createState() => _ToeicStudentAppState();
}

class _ToeicStudentAppState extends State<ToeicStudentApp> {
  final _api = ApiService();
  Student? _student;
  bool _checkingSession = true;

  @override
  void initState() {
    super.initState();
    _restoreSession();
  }

  Future<void> _restoreSession() async {
    try {
      if (await _api.readToken() != null) {
        _student = await _api.currentStudent();
      }
    } catch (_) {
      await _api.clearSession();
    }
    if (mounted) setState(() => _checkingSession = false);
  }

  Future<Student> _login(String email, String password) async {
    final student = await _api.login(email, password);
    if (mounted) setState(() => _student = student);
    return student;
  }

  Future<void> _logout() async {
    await _api.clearSession();
    if (mounted) setState(() => _student = null);
  }

  @override
  Widget build(BuildContext context) => MaterialApp(
    title: 'TOEIC Reading',
    debugShowCheckedModeBanner: false,
    theme: AppTheme.light,
    home: _checkingSession
        ? const _SplashScreen()
        : _student == null
        ? LoginScreen(onLogin: _login)
        : HomeShell(student: _student!, api: _api, onLogout: _logout),
  );
}

class _SplashScreen extends StatelessWidget {
  const _SplashScreen();

  @override
  Widget build(BuildContext context) => const Scaffold(
    body: Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          BrandMark(size: 76),
          SizedBox(height: 18),
          Text(
            'TOEIC Reading',
            style: TextStyle(fontSize: 22, fontWeight: FontWeight.w700),
          ),
          SizedBox(height: 8),
          Text(
            'Hệ thống luyện thi dành cho sinh viên',
            style: TextStyle(color: Color(0xFF64748B)),
          ),
          SizedBox(height: 28),
          SizedBox(
            width: 22,
            height: 22,
            child: CircularProgressIndicator(strokeWidth: 2.4),
          ),
        ],
      ),
    ),
  );
}
