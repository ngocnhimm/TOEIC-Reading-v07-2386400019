import { useQuery } from "@tanstack/react-query"
import { createFileRoute, Link } from "@tanstack/react-router"
import {
  BookOpenCheck,
  ClipboardList,
  FileCheck2,
  FileClock,
  RefreshCw,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { UsersService } from "@/client"
import {
  getTeacherExamErrorMessage,
  listTeacherExams,
} from "@/services/teacherExams"

function formatDate(value: string | null) {
  if (!value) return "—"
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium" }).format(date)
}

export const Route = createFileRoute("/_layout/")({
  component: Dashboard,
  head: () => ({
    meta: [
      {
        title: "Tổng quan - TOEIC Reading",
      },
    ],
  }),
})

function Dashboard() {
  const userQuery = useQuery({
    queryKey: ["currentUser"],
    queryFn: async () => (await UsersService.readUserMe()).data,
  })
  const examsQuery = useQuery({
    queryKey: ["teacherExams"],
    queryFn: listTeacherExams,
    enabled: userQuery.data?.is_superuser === true,
    retry: false,
  })

  const exams = examsQuery.data ?? []
  const totalQuestions = exams.reduce((total, exam) => total + exam.total_questions, 0)
  const draftCount = exams.filter((exam) => exam.status === "DRAFT").length
  const publishedCount = exams.filter((exam) => exam.status === "PUBLISHED").length
  const metrics = [
    { title: "Tổng số đề thi", value: exams.length, icon: ClipboardList },
    { title: "Tổng số câu hỏi", value: totalQuestions, icon: BookOpenCheck },
    { title: "Đề thi nháp", value: draftCount, icon: FileClock },
    { title: "Đề đã xuất bản", value: publishedCount, icon: FileCheck2 },
  ]

  return (
    <div className="space-y-6">
      <header className="reading-banner flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-blue-700">TOEIC Reading</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            Bảng điều khiển giảng viên
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Xin chào, {userQuery.data?.full_name || userQuery.data?.email || "giảng viên"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline"><Link to="/results">Thống kê kết quả</Link></Button>
          <Button asChild className="bg-blue-600 hover:bg-blue-700"><Link to="/exams/import">Import đề thi</Link></Button>
        </div>
      </header>

      {userQuery.isLoading ? (
        <div className="rounded-lg border bg-white p-6 text-sm text-slate-500" role="status">
          Đang kiểm tra quyền truy cập...
        </div>
      ) : userQuery.isError ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-5 text-sm text-red-700" role="alert">
          Không thể xác minh tài khoản giảng viên. Vui lòng tải lại trang.
        </div>
      ) : !userQuery.data?.is_superuser ? (
        <div className="rounded-lg border bg-white p-8 text-center">
          <h2 className="font-semibold text-slate-900">Không có quyền truy cập</h2>
          <p className="mt-2 text-sm text-slate-500">
            Khu vực này chỉ dành cho tài khoản giảng viên.
          </p>
        </div>
      ) : (
        <>
          {examsQuery.isError && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
              <span>{getTeacherExamErrorMessage(examsQuery.error)}</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void examsQuery.refetch()}
                className="border-red-300 bg-white text-red-700 hover:bg-red-100"
              >
                <RefreshCw className="mr-2 size-4" />
                Thử lại
              </Button>
            </div>
          )}

          <section aria-label="Thống kê đề thi" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {metrics.map(({ title, value, icon: Icon }) => (
              <div key={title} className="rounded-lg border bg-white p-5">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm text-slate-500">{title}</p>
                  <Icon className="size-4 text-blue-600" aria-hidden="true" />
                </div>
                <p className="mt-4 text-3xl font-semibold tabular-nums text-slate-900">
                  {examsQuery.isLoading || examsQuery.isError ? "—" : value.toLocaleString("vi-VN")}
                </p>
              </div>
            ))}
          </section>

          <section className="overflow-hidden rounded-lg border bg-white">
            <div className="flex items-center justify-between border-b px-5 py-4">
              <div>
                <h2 className="font-semibold text-slate-900">Đề thi gần đây</h2>
                <p className="mt-1 text-xs text-slate-500">Danh sách đề thi trong hệ thống</p>
              </div>
              {examsQuery.isFetching && !examsQuery.isLoading && (
                <span className="text-xs text-slate-500" role="status">Đang cập nhật...</span>
              )}
            </div>

            {examsQuery.isLoading ? (
              <div className="px-5 py-12 text-center text-sm text-slate-500" role="status">
                Đang tải danh sách đề thi...
              </div>
            ) : examsQuery.isError ? (
              <div className="px-5 py-10 text-center text-sm text-slate-500">
                Chưa thể hiển thị danh sách đề thi.
              </div>
            ) : exams.length === 0 ? (
              <div className="px-5 py-12 text-center">
                <ClipboardList className="mx-auto size-8 text-slate-300" aria-hidden="true" />
                <p className="mt-3 font-medium text-slate-800">Chưa có đề thi</p>
                <p className="mt-1 text-sm text-slate-500">Danh sách sẽ hiển thị tại đây khi có đề thi.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-medium text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Tên đề</th>
                      <th className="px-5 py-3">Số câu</th>
                      <th className="px-5 py-3">Thời gian</th>
                      <th className="px-5 py-3">Ngày tạo</th>
                      <th className="px-5 py-3">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {exams.slice(0, 8).map((exam) => (
                      <tr key={exam.id} className="text-slate-700">
                        <td className="px-5 py-4 font-medium text-slate-900"><Link className="text-blue-700 hover:underline" to="/exams/$examId" params={{examId:String(exam.id)}}>{exam.title}</Link></td>
                        <td className="px-5 py-4">{exam.total_questions.toLocaleString("vi-VN")}</td>
                        <td className="px-5 py-4">{exam.duration_minutes} phút</td>
                        <td className="px-5 py-4">{formatDate(exam.created_at)}</td>
                        <td className="px-5 py-4">
                          <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                            exam.status === "PUBLISHED"
                              ? "bg-green-100 text-green-700"
                              : exam.status === "DRAFT"
                                ? "bg-amber-100 text-amber-700"
                                : "bg-slate-100 text-slate-600"
                          }`}>
                            {exam.status === "PUBLISHED"
                              ? "Đã xuất bản"
                              : exam.status === "DRAFT"
                                ? "Bản nháp"
                                : exam.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}
