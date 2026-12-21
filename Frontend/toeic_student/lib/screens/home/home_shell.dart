import 'package:flutter/material.dart';

import '../../core/theme/app_colors.dart';
import '../../models/student.dart';
import '../../services/api_service.dart';
import '../exam/exam_list_screen.dart';
import '../history/history_screen.dart';
import '../profile/profile_screen.dart';
import 'home_screen.dart';

class HomeShell extends StatefulWidget {
  const HomeShell({
    super.key,
    required this.student,
    required this.api,
    required this.onLogout,
  });

  final Student student;
  final ApiService api;
  final Future<void> Function() onLogout;

  @override
  State<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends State<HomeShell> {
  int _index = 0;

  @override
  Widget build(BuildContext context) {
    final pages = [
      HomeScreen(
        student: widget.student,
        api: widget.api,
        onOpenExams: () => setState(() => _index = 1),
      ),
      ExamListScreen(
        api: widget.api,
        onBack: AppColors.preview ? () => setState(() => _index = 0) : null,
      ),
      HistoryScreen(
        onExplore: AppColors.preview ? () => setState(() => _index = 1) : null,
      ),
      ProfileScreen(student: widget.student, onLogout: widget.onLogout),
    ];
    const tabs = AppColors.preview ? [0, 2, 3] : [0, 1, 2, 3];
    return Scaffold(
      body: SafeArea(
        child: IndexedStack(index: _index, children: pages),
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: AppColors.preview && _index == 1
            ? 0
            : tabs.indexOf(_index),
        onDestinationSelected: (index) => setState(() => _index = tabs[index]),
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.home_outlined),
            selectedIcon: Icon(Icons.home_rounded),
            label: 'Trang chủ',
          ),
          if (!AppColors.preview)
            NavigationDestination(
              icon: Icon(Icons.menu_book_outlined),
              selectedIcon: Icon(Icons.menu_book_rounded),
              label: 'Đề thi',
            ),
          NavigationDestination(
            icon: Icon(Icons.history_rounded),
            selectedIcon: Icon(Icons.history),
            label: 'Lịch sử',
          ),
          NavigationDestination(
            icon: Icon(Icons.person_outline_rounded),
            selectedIcon: Icon(Icons.person_rounded),
            label: 'Cá nhân',
          ),
        ],
      ),
    );
  }
}
