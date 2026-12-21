import { useQuery } from "@tanstack/react-query"
import { ChartColumn, RefreshCw } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  getExamStatistics,
  getTeacherExamErrorMessage,
} from "@/services/teacherExams"
import type { TeacherExamSummary } from "@/types/teacherExams"

export function ExamStatisticsDialog({ exam }: { exam: TeacherExamSummary }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          aria-label={`Thống kê đề ${exam.title}`}
        >
          <ChartColumn className="size-4" /> Thống kê
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Thống kê kết quả thi</DialogTitle>
          <DialogDescription>
            {exam.title} · Mã đề {exam.id}
          </DialogDescription>
        </DialogHeader>
        <ExamStatistics exam={exam} />
      </DialogContent>
    </Dialog>
  )
}

export function ExamStatistics({ exam }: { exam: TeacherExamSummary }) {
  const { data, error, isFetching, refetch } = useQuery({
    queryKey: ["teacher-exam-statistics", exam.id],
    queryFn: () => getExamStatistics(exam.id),
    refetchInterval: 30000,
    retry: 1,
  })
  return (
    <>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {getTeacherExamErrorMessage(error)}
        </p>
      )}
      {!data && isFetching && <p role="status">Đang tải kết quả…</p>}
      {data && (
        <>
          <dl className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-slate-100 p-4">
              <dt className="text-sm text-slate-600">Lượt đã nộp</dt>
              <dd className="mt-1 text-2xl font-bold">
                {data.attempts.toLocaleString("vi-VN")}
              </dd>
            </div>
            <div className="rounded-xl bg-blue-50 p-4 text-blue-800">
              <dt className="text-sm">Điểm trung bình</dt>
              <dd className="mt-1 text-2xl font-bold">
                {data.avg_percent == null
                  ? "—"
                  : `${Number(data.avg_percent).toLocaleString("vi-VN")}%`}
              </dd>
            </div>
          </dl>
          <div>
            <h3 className="font-semibold">Top 10 câu sai nhiều nhất</h3>
            <p className="mt-1 text-sm text-slate-500">
              Tính theo lượt trả lời sai, bỏ qua câu để trống.
            </p>
            {data.top_wrong.length ? (
              <ol className="mt-4 space-y-3">
                {data.top_wrong.map(({ question_no, incorrect_count }) => (
                  <li
                    key={question_no}
                    className="flex items-center gap-3 text-sm tabular-nums"
                  >
                    <span className="w-16 font-medium">Câu {question_no}</span>
                    <div
                      aria-hidden="true"
                      className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100"
                    >
                      <div
                        className="h-full rounded-full bg-blue-600"
                        style={{
                          width: `${(100 * incorrect_count) / data.attempts}%`,
                        }}
                      />
                    </div>
                    <span className="text-slate-600">
                      {incorrect_count} lượt sai
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-4 rounded-lg border border-dashed p-5 text-center text-sm">
                {data.attempts
                  ? "Chưa có câu trả lời sai."
                  : "Chưa có bài nộp cho đề này."}
              </p>
            )}
          </div>
        </>
      )}
      <div className="flex items-center justify-between gap-3 border-t pt-3">
        <span className="text-xs text-slate-500">Tự cập nhật mỗi 30 giây</span>
        <Button
          variant="outline"
          size="sm"
          disabled={isFetching}
          onClick={() => refetch()}
        >
          <RefreshCw
            className={isFetching ? "size-4 animate-spin" : "size-4"}
          />{" "}
          Làm mới
        </Button>
      </div>
    </>
  )
}
