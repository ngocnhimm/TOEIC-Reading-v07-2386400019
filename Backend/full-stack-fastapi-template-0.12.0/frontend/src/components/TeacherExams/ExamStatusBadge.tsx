import type { ExamStatus } from "@/types/teacherExams"

export function ExamStatusBadge({ status }: { status: ExamStatus }) {
  const classes =
    status === "DRAFT"
      ? "bg-amber-100 text-amber-800"
      : status === "PUBLISHED"
        ? "bg-green-100 text-green-800"
        : "bg-slate-100 text-slate-700"

  const label =
    status === "DRAFT"
      ? "Bản nháp"
      : status === "PUBLISHED"
        ? "Đã xuất bản"
        : status

  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${classes}`}>
      {label}
    </span>
  )
}