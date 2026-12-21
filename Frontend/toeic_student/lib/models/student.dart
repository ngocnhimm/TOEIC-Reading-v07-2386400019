class Student {
  const Student({required this.email, this.fullName, this.isSuperuser = false});

  final String email;
  final String? fullName;
  final bool isSuperuser;

  String get displayName =>
      (fullName?.trim().isNotEmpty ?? false) ? fullName!.trim() : email;

  factory Student.fromJson(Map<String, dynamic> json) => Student(
    email: json['email']?.toString() ?? '',
    fullName: json['full_name']?.toString(),
    isSuperuser: json['is_superuser'] == true,
  );
}
