import { useQuery } from "@tanstack/react-query"
import { createFileRoute, Link } from "@tanstack/react-router"
import { BookOpen, ChevronRight } from "lucide-react"
import { useState } from "react"

import { ExamStatistics } from "@/components/TeacherExams/ExamStatisticsDialog"
import { Button } from "@/components/ui/button"
import {
  getTeacherExamErrorMessage,
  listTeacherExams,
} from "@/services/teacherExams"

export const Route = createFileRoute("/_layout/results")({
  component: Results,
  head: () => ({ meta: [{ title: "Thống kê kết quả - TOEIC Reading" }] }),
})

function Results() {
  const [selectedId, setSelectedId] = useState<number>()
  const { data, error, refetch, isLoading } = useQuery({
    queryKey: ["teacherExams"],
    queryFn: listTeacherExams,
    retry: 1,
  })
  const published = data?.filter((exam) => exam.status === "PUBLISHED") ?? []
  const selected =
    published.find((exam) => exam.id === selectedId) ?? published[0]
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Thống kê kết quả thi
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Chọn đề đã xuất bản để xem kết quả các bài đã nộp.
        </p>
      </header>
      {isLoading && <p role="status">Đang tải danh sách đề…</p>}
      {error && (
        <div role="alert" className="space-y-3">
          <p>{getTeacherExamErrorMessage(error)}</p>
          <Button variant="outline" onClick={() => refetch()}>
            Thử lại
          </Button>
        </div>
      )}
      {data && !selected && (
        <div className="rounded-xl border bg-white p-8 text-center">
          <BookOpen className="mx-auto mb-3 text-slate-400" />
          <p className="mb-4">Chưa có đề nào được xuất bản.</p>
          <Button asChild>
            <Link to="/exams">Quản lý đề thi</Link>
          </Button>
        </div>
      )}
      {selected && (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(15rem,1fr)_2fr]">
          <section className="rounded-xl border bg-white p-3">
            <h2 className="p-2 text-sm font-semibold text-slate-600">
              Đã xuất bản ({published.length})
            </h2>
            <div className="max-h-72 overflow-y-auto lg:max-h-[60vh]">
              {published.map((exam) => (
                <button
                  type="button"
                  key={exam.id}
                  aria-pressed={exam.id === selected.id}
                  onClick={() => setSelectedId(exam.id)}
                  className="flex w-full items-center justify-between rounded-lg p-3 text-left hover:bg-slate-50 aria-pressed:bg-blue-50 aria-pressed:text-blue-800"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-medium">
                      {exam.title}
                    </span>
                    <span className="text-xs text-slate-500">
                      Mã đề {exam.id} · {exam.total_questions} câu
                    </span>
                  </span>
                  <ChevronRight className="size-4 shrink-0" />
                </button>
              ))}
            </div>
          </section>
          <section className="grid gap-5 rounded-xl border bg-white p-5 sm:p-6">
            <header className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="break-words text-lg font-semibold">
                {selected.title} · Mã đề {selected.id}
              </h2>
              <Button asChild variant="outline" size="sm">
                <Link
                  to="/exams/$examId"
                  params={{ examId: String(selected.id) }}
                >
                  Xem đề thi
                </Link>
              </Button>
            </header>
            <ExamStatistics exam={selected} />
          </section>
        </div>
      )}
    </div>
  )
}
