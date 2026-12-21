import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router"
import { ArrowLeft, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react"
import { useEffect, useState } from "react"
import { toast } from "sonner"
import { z } from "zod"

import { ExamStatisticsDialog } from "@/components/TeacherExams/ExamStatisticsDialog"
import { ExamStatusBadge } from "@/components/TeacherExams/ExamStatusBadge"
import { ProtectedPassageImage } from "@/components/TeacherExams/ProtectedPassageImage"
import { QuestionEditor } from "@/components/TeacherExams/QuestionEditor"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import {
  getTeacherExam,
  getTeacherExamErrorMessage,
  publishTeacherExam,
} from "@/services/teacherExams"
import type {
  TeacherExamPassage,
  TeacherExamPassageContent,
  TeacherExamQuestion,
} from "@/types/teacherExams"

const partNames: Record<number, string> = {
  5: "Part 5",
  6: "Part 6",
  7: "Part 7",
}

export const Route = createFileRoute("/_layout/exams/$examId")({
  component: ExamDetailPage,
  validateSearch: z.object({
    edit: z.boolean().optional(),
    publish: z.boolean().optional(),
  }),
  head: () => ({
    meta: [{ title: "Chi tiết đề thi - TOEIC Reading" }],
  }),
})

function ExamDetailPage() {
  const { examId: examIdParam } = Route.useParams()
  const examId = Number(examIdParam)
  const search = Route.useSearch()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [partFilter, setPartFilter] = useState<number | "ALL">("ALL")
  const [selectedQuestionNo, setSelectedQuestionNo] = useState<number | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [publishDialogOpen, setPublishDialogOpen] = useState(false)

  const examQuery = useQuery({
    queryKey: ["teacherExam", examId],
    queryFn: () => getTeacherExam(examId),
    enabled: Number.isSafeInteger(examId) && examId > 0,
    retry: false,
  })

  const publishMutation = useMutation({
    mutationFn: publishTeacherExam,
    retry: false,
    onSuccess: async () => {
      toast.success("Đề thi đã được xuất bản")
      setPublishDialogOpen(false)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["teacherExam", examId] }),
        queryClient.invalidateQueries({ queryKey: ["teacherExams"] }),
      ])
    },
  })

  const exam = examQuery.data
  const questions = [...(exam?.questions ?? [])].sort(
    (left, right) => left.question_no - right.question_no,
  )
  const visibleQuestions = questions.filter(
    (question) => partFilter === "ALL" || question.part_no === partFilter,
  )
  const selectedQuestion = questions.find(
    (question) => question.question_no === selectedQuestionNo,
  )
  const selectedPassage = selectedQuestion?.passage_id
    ? exam?.passages.find((passage) => passage.id === selectedQuestion.passage_id)
    : undefined

  useEffect(() => {
    if (questions.length > 0 && !questions.some((question) => question.question_no === selectedQuestionNo)) {
      setSelectedQuestionNo(questions[0].question_no)
    }
  }, [exam, selectedQuestionNo])

  useEffect(() => {
    if (!exam) return
    if (search.edit) {
      if (exam.status === "DRAFT") setIsEditing(true)
      else toast.error("Chỉ có thể chỉnh sửa đề thi ở trạng thái bản nháp.")
      void clearActionSearch(examId, navigate)
    }
    if (search.publish) {
      setPublishDialogOpen(true)
      void clearActionSearch(examId, navigate)
    }
  }, [exam, examId, navigate, search.edit, search.publish])

  const publishIssues = exam ? getPublishIssues(exam.total_questions, questions) : []

  const selectPart = (partNo: number | "ALL") => {
    setPartFilter(partNo)
    const nextQuestions = questions.filter(
      (question) => partNo === "ALL" || question.part_no === partNo,
    )
    if (!nextQuestions.some((question) => question.question_no === selectedQuestionNo)) {
      setSelectedQuestionNo(nextQuestions[0]?.question_no ?? null)
    }
  }

  if (!Number.isSafeInteger(examId) || examId <= 0) {
    return <p className="rounded-lg border bg-white p-6 text-sm text-red-700">ID đề thi không hợp lệ.</p>
  }

  if (examQuery.isLoading) {
    return (
      <div className="space-y-5" role="status" aria-label="Đang tải chi tiết đề thi">
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    )
  }

  if (examQuery.isError || !exam) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border bg-white px-5 py-14 text-center" role="alert">
        <p className="text-sm text-red-700">
          {getTeacherExamErrorMessage(examQuery.error)}
        </p>
        <div className="flex gap-2">
          <Button asChild variant="outline"><Link to="/exams">Danh sách đề thi</Link></Button>
          <Button variant="outline" onClick={() => void examQuery.refetch()}>
            <RefreshCw className="mr-2 size-4" /> Thử lại
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <Button asChild variant="outline" size="icon" aria-label="Quay lại danh sách đề thi">
            <Link to="/exams"><ArrowLeft className="size-4" /></Link>
          </Button>
          <div className="min-w-0">
            <p className="text-sm font-medium text-blue-700">Chi tiết đề thi #{exam.id}</p>
            <h1 className="mt-1 truncate text-2xl font-semibold tracking-tight text-slate-900">
              {exam.title}
            </h1>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ExamStatusBadge status={exam.status} />
          {exam.status === "PUBLISHED" && <ExamStatisticsDialog exam={exam} />}
          {exam.status === "DRAFT" && !isEditing && (
            <>
              <Button variant="outline" onClick={() => setIsEditing(true)}>
                Chỉnh sửa câu hỏi
              </Button>
              <Button
                className="bg-blue-600 hover:bg-blue-700"
                onClick={() => setPublishDialogOpen(true)}
              >
                Xuất bản
              </Button>
            </>
          )}
        </div>
      </header>

      <section className="grid gap-3 rounded-lg border bg-white p-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metadata label="MSSV tác giả" value={exam.author_student_code} />
        <Metadata label="Tác giả" value={exam.author_name} />
        <Metadata label="Lớp" value={exam.author_class} />
        <Metadata label="Thời gian làm bài" value={`${exam.duration_minutes} phút`} />
      </section>

      <section className="space-y-4 rounded-lg border bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold text-slate-900">Điều hướng câu hỏi</h2>
            <p className="mt-1 text-xs text-slate-500">
              {questions.length} câu hỏi · Chọn một câu để xem nội dung
            </p>
          </div>
          <div className="flex flex-wrap gap-1 rounded-md bg-slate-100 p-1">
            <PartFilterButton active={partFilter === "ALL"} onClick={() => selectPart("ALL")}>
              Tất cả
            </PartFilterButton>
            {[5, 6, 7].map((partNo) => {
              const count = questions.filter((question) => question.part_no === partNo).length
              if (!count) return null
              return (
                <PartFilterButton
                  key={partNo}
                  active={partFilter === partNo}
                  disabled={isEditing}
                  onClick={() => selectPart(partNo)}
                >
                  {partNames[partNo] ?? `Part ${partNo}`} · {count} câu · {Math.min(...questions.filter((question) => question.part_no === partNo).map((question) => question.question_no))}–{Math.max(...questions.filter((question) => question.part_no === partNo).map((question) => question.question_no))}
                </PartFilterButton>
              )
            })}
          </div>
        </div>

        {questions.length === 0 ? (
          <div className="rounded-md bg-slate-50 px-4 py-10 text-center text-sm text-slate-500">
            Đề thi hiện chưa có câu hỏi.
          </div>
        ) : (
          <div className="grid grid-cols-5 gap-2 sm:grid-cols-10 lg:grid-cols-15">
            {visibleQuestions.map((question) => (
              <button
                key={question.id}
                type="button"
                onClick={() => setSelectedQuestionNo(question.question_no)}
                aria-pressed={selectedQuestionNo === question.question_no}
                disabled={isEditing}
                className={`h-9 rounded-md border text-sm font-medium tabular-nums transition-colors ${
                  selectedQuestionNo === question.question_no
                    ? "border-blue-600 bg-blue-600 text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-blue-50"
                }`}
              >
                {question.question_no}
              </button>
            ))}
          </div>
        )}
        {isEditing && (
          <p className="text-xs text-slate-500">
            Hãy lưu hoặc hủy chỉnh sửa trước khi chuyển câu hỏi.
          </p>
        )}
      </section>

      {selectedQuestion && (
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(17rem,0.7fr)]">
          <div className="space-y-5">
            {selectedPassage && (
              <PassagePanel examId={exam.id} passage={selectedPassage} />
            )}

            {isEditing && exam.status === "DRAFT" ? (
              <QuestionEditor
                key={selectedQuestion.id}
                examId={exam.id}
                question={selectedQuestion}
                onCancel={() => setIsEditing(false)}
                onSaved={() => setIsEditing(false)}
              />
            ) : (
              <QuestionPanel question={selectedQuestion} />
            )}
          </div>

          <aside className="space-y-4 rounded-lg border bg-white p-5">
            <div>
              <p className="text-xs font-medium text-blue-700">
                {partNames[selectedQuestion.part_no] ?? `Part ${selectedQuestion.part_no}`}
              </p>
              <h2 className="mt-1 text-lg font-semibold text-slate-900">
                Câu {selectedQuestion.question_no}
              </h2>
            </div>
            <div className="flex justify-between border-t pt-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => moveQuestion(-1, visibleQuestions, selectedQuestion.question_no, setSelectedQuestionNo)}
                disabled={isEditing || visibleQuestions.findIndex((q) => q.id === selectedQuestion.id) <= 0}
              >
                <ChevronLeft className="mr-1 size-4" /> Trước
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => moveQuestion(1, visibleQuestions, selectedQuestion.question_no, setSelectedQuestionNo)}
                disabled={isEditing || visibleQuestions.findIndex((q) => q.id === selectedQuestion.id) >= visibleQuestions.length - 1}
              >
                Sau <ChevronRight className="ml-1 size-4" />
              </Button>
            </div>
            <p className="text-xs text-slate-500">
              {visibleQuestions.findIndex((q) => q.id === selectedQuestion.id) + 1} / {visibleQuestions.length} câu trong bộ lọc
            </p>
          </aside>
        </div>
      )}

      <Dialog open={publishDialogOpen} onOpenChange={setPublishDialogOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Xác nhận xuất bản đề thi</DialogTitle>
            <DialogDescription>
              Sau khi xuất bản, đề sẽ không còn được chỉnh sửa theo quy tắc hiện tại của hệ thống.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 rounded-md bg-slate-50 p-4 text-sm">
            <p className="font-medium text-slate-900">{exam.title}</p>
            <p className="text-slate-600">{exam.total_questions} câu hỏi · {exam.duration_minutes} phút</p>
          </div>
          {publishIssues.length > 0 ? (
            <div className="rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900" role="alert">
              <p className="font-semibold">Chưa đủ điều kiện xuất bản</p>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {publishIssues.map((issue) => <li key={issue}>{issue}</li>)}
              </ul>
            </div>
          ) : (
            <p className="rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-800">
              Đã kiểm tra đủ 100 câu theo thứ tự 101–200; mỗi câu có bốn lựa chọn và đúng một đáp án.
            </p>
          )}
          {publishMutation.isError && (
            <p className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">
              {getTeacherExamErrorMessage(publishMutation.error)}
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setPublishDialogOpen(false)}
              disabled={publishMutation.isPending}
            >
              Hủy
            </Button>
            <Button
              type="button"
              className="bg-blue-600 hover:bg-blue-700"
              onClick={() => publishMutation.mutate(exam.id)}
              disabled={publishIssues.length > 0 || publishMutation.isPending || exam.status !== "DRAFT"}
            >
              {publishMutation.isPending ? "Đang xuất bản..." : "Xác nhận xuất bản"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function Metadata({ label, value }: { label: string; value: string | number | null }) {
  return (
    <div className="min-w-0 rounded-md bg-slate-50 p-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 truncate text-sm font-medium text-slate-900">{value || "—"}</p>
    </div>
  )
}

function PartFilterButton({
  active,
  disabled = false,
  onClick,
  children,
}: {
  active: boolean
  disabled?: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      disabled={disabled}
      className={`rounded px-3 py-1.5 text-xs font-medium ${
        active ? "bg-white text-blue-700 shadow-sm" : "text-slate-600 hover:text-slate-900"
      }`}
    >
      {children}
    </button>
  )
}

function moveQuestion(
  amount: -1 | 1,
  questions: TeacherExamQuestion[],
  currentQuestionNo: number,
  setQuestionNo: (questionNo: number) => void,
) {
  const currentIndex = questions.findIndex((question) => question.question_no === currentQuestionNo)
  const target = questions[currentIndex + amount]
  if (target) setQuestionNo(target.question_no)
}

function QuestionPanel({ question }: { question: TeacherExamQuestion }) {
  return (
    <section className="space-y-5 rounded-lg border bg-white p-5 sm:p-6">
      <div>
        <p className="text-xs font-medium text-blue-700">
          {partNames[question.part_no] ?? `Part ${question.part_no}`}
        </p>
        <h2 className="mt-1 font-semibold text-slate-900">Câu {question.question_no}</h2>
      </div>
      <p className="whitespace-pre-wrap text-sm leading-7 text-slate-800">
        {question.question_text || "Câu hỏi được xác định theo đoạn văn ở phía trên."}
      </p>
      <div className="space-y-2">
        {question.options
          .slice()
          .sort((left, right) => left.option_label.localeCompare(right.option_label))
          .map((option) => {
            const correct = option.is_correct || option.option_label === question.answer
            return (
              <div
                key={option.option_label}
                className={`flex gap-3 rounded-md border px-3 py-2.5 text-sm ${
                  correct ? "border-green-300 bg-green-50 text-green-900" : "border-slate-200 text-slate-700"
                }`}
              >
                <span className="font-semibold">{option.option_label}.</span>
                <span className="whitespace-pre-wrap">{option.option_text}</span>
                {correct && <span className="ml-auto shrink-0 text-xs font-medium">Đáp án đúng</span>}
              </div>
            )
          })}
      </div>
      <div className="grid gap-3 border-t pt-4 md:grid-cols-2">
        <TextPanel label="Gợi ý" text={question.hint} />
        <TextPanel label="Giải thích" text={question.explanation} />
      </div>
    </section>
  )
}

function TextPanel({ label, text }: { label: string; text: string | null }) {
  return (
    <div className="rounded-md bg-slate-50 p-3">
      <p className="text-xs font-medium text-slate-600">{label}</p>
      <p className="mt-1 whitespace-pre-wrap text-sm text-slate-800">
        {text || `Chưa có ${label.toLocaleLowerCase("vi-VN")}.`}
      </p>
    </div>
  )
}

function PassagePanel({ examId, passage }: { examId: number; passage: TeacherExamPassage }) {
  const contents = [...passage.contents].sort((left, right) => left.position - right.position)
  return (
    <section className="space-y-4 rounded-lg border bg-white p-5 sm:p-6">
      <div>
        <h2 className="font-semibold text-slate-900">Đoạn văn liên quan</h2>
        <p className="mt-1 text-xs text-slate-500">
          Câu {passage.start_question_no}–{passage.end_question_no}
        </p>
      </div>
      <div className="space-y-4">
        {contents.map((content) => (
          <PassageContent key={content.id} examId={examId} content={content} />
        ))}
      </div>
    </section>
  )
}

function PassageContent({
  examId,
  content,
}: {
  examId: number
  content: TeacherExamPassageContent
}) {
  if (content.content_type === "IMAGE") {
    return (
      <ProtectedPassageImage
        examId={examId}
        contentId={content.id}
        alt={`Hình ảnh đoạn văn, nội dung ${content.position}`}
      />
    )
  }
  return (
    <p className="whitespace-pre-wrap text-sm leading-7 text-slate-700">
      {content.text_content?.replace(/\{\{(\d+)\}\}/g, "($1) ____")}
    </p>
  )
}

function getPublishIssues(totalQuestions: number, questions: TeacherExamQuestion[]) {
  const issues: string[] = []
  if (totalQuestions !== 100 || questions.length !== 100) {
    issues.push("Đề thi phải có đủ 100 câu hỏi.")
  }

  const ordered = [...questions].sort((left, right) => left.question_no - right.question_no)
  const hasExpectedOrder = ordered.every(
    (question, index) => question.question_no === index + 101,
  )
  if (!hasExpectedOrder) {
    issues.push("Số câu phải liên tục theo thứ tự từ 101 đến 200.")
  }

  const invalidAnswers = questions.filter((question) => {
    const labels = question.options.map((option) => option.option_label)
    const uniqueLabels = new Set(labels)
    const correctCount = question.options.filter((option) => option.is_correct).length
    return (
      question.options.length !== 4 ||
      uniqueLabels.size !== 4 ||
      !["A", "B", "C", "D"].every((label) => uniqueLabels.has(label)) ||
      correctCount !== 1
    )
  })
  if (invalidAnswers.length > 0) {
    issues.push(`${invalidAnswers.length} câu chưa có đủ bốn lựa chọn và đúng một đáp án.`)
  }
  return issues
}

async function clearActionSearch(
  examId: number,
  navigate: ReturnType<typeof useNavigate>,
) {
  await navigate({
    to: "/exams/$examId",
    params: { examId: String(examId) },
    search: { edit: undefined, publish: undefined },
    replace: true,
  })
}