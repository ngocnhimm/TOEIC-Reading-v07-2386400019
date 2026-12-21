import { useQuery } from "@tanstack/react-query"
import {
  createFileRoute,
  Link,
  Outlet,
  redirect,
  useRouterState,
} from "@tanstack/react-router"
import { Eye, FilePlus2, Pencil, RefreshCw, Search } from "lucide-react"
import { useEffect, useState } from "react"

import { ExamStatisticsDialog } from "@/components/TeacherExams/ExamStatisticsDialog"
import { ExamStatusBadge } from "@/components/TeacherExams/ExamStatusBadge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Skeleton } from "@/components/ui/skeleton"
import { UsersService } from "@/client"
import {
  getTeacherExamErrorMessage,
  listTeacherExams,
} from "@/services/teacherExams"

const PAGE_SIZE = 10

function formatDate(value: string | null) {
  if (!value) return "—"
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium" }).format(date)
}

export const Route = createFileRoute("/_layout/exams")({
  component: ExamRoutes,
  beforeLoad: async () => {
    const { data: user } = await UsersService.readUserMe()
    if (!user.is_superuser) {
      throw redirect({ to: "/" })
    }
  },
  head: () => ({
    meta: [{ title: "Quản lý đề thi - TOEIC Reading" }],
  }),
})

function ExamRoutes() {
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  return pathname === "/exams" ? <ExamListPage /> : <Outlet />
}

function ExamListPage() {
  const examsQuery = useQuery({
    queryKey: ["teacherExams"],
    queryFn: listTeacherExams,
    retry: false,
  })
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState("ALL")
  const [page, setPage] = useState(1)

  const filteredExams = (examsQuery.data ?? []).filter((exam) => {
    const matchesSearch = exam.title
      .toLocaleLowerCase("vi-VN")
      .includes(search.trim().toLocaleLowerCase("vi-VN"))
    return matchesSearch && (status === "ALL" || exam.status === status)
  })
  const pageCount = Math.max(1, Math.ceil(filteredExams.length / PAGE_SIZE))
  const pageExams = filteredExams.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  useEffect(() => {
    setPage(1)
  }, [search, status])

  useEffect(() => {
    setPage((current) => Math.min(current, pageCount))
  }, [pageCount])

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-blue-700">TOEIC Reading</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            Quản lý đề thi
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Danh sách đề thi trong hệ thống
          </p>
        </div>
        <Button asChild className="bg-blue-600 hover:bg-blue-700">
          <Link to="/exams/import">
            <FilePlus2 className="mr-2 size-4" />
            Import Word
          </Link>
        </Button>
      </header>

      <section className="space-y-4 rounded-lg border bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Tìm kiếm tên đề thi"
              aria-label="Tìm kiếm tên đề thi"
              className="pl-9"
            />
          </div>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-full sm:w-48" aria-label="Lọc trạng thái">
              <SelectValue placeholder="Tất cả trạng thái" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Tất cả trạng thái</SelectItem>
              <SelectItem value="DRAFT">Bản nháp</SelectItem>
              <SelectItem value="PUBLISHED">Đã xuất bản</SelectItem>
            </SelectContent>
          </Select>
          <span className="text-sm text-slate-500 sm:ml-auto">
            {examsQuery.isSuccess ? `${filteredExams.length} đề thi` : ""}
          </span>
        </div>

        {examsQuery.isLoading ? (
          <div className="space-y-3 py-2" role="status" aria-label="Đang tải đề thi">
            {Array.from({ length: 5 }, (_, index) => (
              <Skeleton key={index} className="h-12 w-full" />
            ))}
          </div>
        ) : examsQuery.isError ? (
          <div className="flex flex-col items-center gap-3 py-12 text-center" role="alert">
            <p className="text-sm text-red-700">
              {getTeacherExamErrorMessage(examsQuery.error)}
            </p>
            <Button
              variant="outline"
              onClick={() => void examsQuery.refetch()}
              disabled={examsQuery.isFetching}
            >
              <RefreshCw className="mr-2 size-4" />
              Thử tải lại
            </Button>
          </div>
        ) : examsQuery.data?.length === 0 ? (
          <div className="flex flex-col items-center py-14 text-center">
            <FilePlus2 className="size-9 text-slate-300" aria-hidden="true" />
            <h2 className="mt-3 font-semibold text-slate-900">Chưa có đề thi</h2>
            <p className="mt-1 text-sm text-slate-500">
              Danh sách đề thi sẽ xuất hiện tại đây.
            </p>
            <Button asChild className="mt-4 bg-blue-600 hover:bg-blue-700">
              <Link to="/exams/import">Import đề thi</Link>
            </Button>
          </div>
        ) : filteredExams.length === 0 ? (
          <div className="py-14 text-center">
            <p className="font-medium text-slate-800">Không tìm thấy đề thi phù hợp</p>
            <p className="mt-1 text-sm text-slate-500">
              Thử thay đổi từ khóa hoặc trạng thái lọc.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <Table className="min-w-[1120px]">
                <TableHeader>
                  <TableRow className="bg-slate-50 hover:bg-slate-50">
                    <TableHead className="w-20">ID</TableHead>
                    <TableHead>Tên đề thi</TableHead>
                    <TableHead>MSSV tác giả</TableHead>
                    <TableHead>Số câu</TableHead>
                    <TableHead>Thời gian</TableHead>
                    <TableHead>Trạng thái</TableHead>
                    <TableHead>Ngày tạo</TableHead>
                    <TableHead>Ngày xuất bản</TableHead>
                    <TableHead className="text-right">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pageExams.map((exam) => (
                    <TableRow key={exam.id}>
                      <TableCell className="font-mono text-xs">{exam.id}</TableCell>
                      <TableCell className="max-w-64 truncate font-medium text-slate-900">
                        {exam.title}
                      </TableCell>
                      <TableCell>{exam.author_student_code || "—"}</TableCell>
                      <TableCell>{exam.total_questions.toLocaleString("vi-VN")}</TableCell>
                      <TableCell>{exam.duration_minutes} phút</TableCell>
                      <TableCell><ExamStatusBadge status={exam.status} /></TableCell>
                      <TableCell>{formatDate(exam.created_at)}</TableCell>
                      <TableCell>{formatDate(exam.published_at)}</TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-1">
                          <Button asChild variant="ghost" size="icon" title="Xem chi tiết">
                            <Link
                              to="/exams/$examId"
                              params={{ examId: String(exam.id) }}
                              aria-label={`Xem chi tiết đề ${exam.title}`}
                            >
                              <Eye className="size-4" />
                            </Link>
                          </Button>
                          {exam.status === "PUBLISHED" && <ExamStatisticsDialog exam={exam} />}
                          {exam.status === "DRAFT" && (
                            <>
                              <Button asChild variant="ghost" size="icon" title="Chỉnh sửa câu hỏi">
                                <Link
                                  to="/exams/$examId"
                                  params={{ examId: String(exam.id) }}
                                  search={{ edit: true }}
                                  aria-label={`Chỉnh sửa câu hỏi đề ${exam.title}`}
                                >
                                  <Pencil className="size-4" />
                                </Link>
                              </Button>
                              <Button asChild variant="ghost" size="sm" title="Xuất bản">
                                <Link
                                  to="/exams/$examId"
                                  params={{ examId: String(exam.id) }}
                                  search={{ publish: true }}
                                >
                                  Xuất bản
                                </Link>
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
              <p className="text-sm text-slate-500">
                Trang {page} / {pageCount}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  disabled={page <= 1}
                >
                  Trước
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((current) => Math.min(pageCount, current + 1))}
                  disabled={page >= pageCount}
                >
                  Sau
                </Button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  )
}