class Exam {
  const Exam({
    required this.id,
    required this.title,
    required this.durationMinutes,
    required this.totalQuestions,
    required this.status,
    this.authorStudentCode,
  });

  final int id;
  final String title;
  final int durationMinutes;
  final int totalQuestions;
  final String status;
  final String? authorStudentCode;

  factory Exam.fromJson(Map<String, dynamic> json) => Exam(
    id: (json['id'] as num).toInt(),
    title: json['title']?.toString() ?? 'Đề thi TOEIC',
    durationMinutes: (json['duration_minutes'] as num?)?.toInt() ?? 75,
    totalQuestions: (json['total_questions'] as num?)?.toInt() ?? 100,
    status: json['status']?.toString() ?? 'PUBLISHED',
    authorStudentCode: json['author_student_code']?.toString(),
  );
}
