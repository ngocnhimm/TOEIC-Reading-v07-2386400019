import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { createFileRoute, Link } from "@tanstack/react-router"
import { AlertTriangle, ArrowLeft, FileText, UploadCloud } from "lucide-react"
import { useRef, useState } from "react"
import { toast } from "sonner"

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
  getTeacherExamErrorMessage,
  importTeacherExam,
  listTeacherExams,
  validateTeacherExam,
} from "@/services/teacherExams"
import type { ExamValidationResult } from "@/types/teacherExams"

const MAX_FILE_SIZE = 20 * 1024 * 1024
const PART_NAMES: Record<string, string> = {
  "5": "Part 5",
  "6": "Part 6",
  "7": "Part 7",
}

export const Route = createFileRoute("/_layout/exams/import")({
  component: ImportExamPage,
  head: () => ({
    meta: [{ title: "Import đề thi Word - TOEIC Reading" }],
  }),
})

function ImportExamPage() {
  const queryClient = useQueryClient()
  const inputRef = useRef<HTMLInputElement>(null)
  const selectedFileRef = useRef<File | null>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [validatedFile, setValidatedFile] = useState<File | null>(null)
  const [validation, setValidation] = useState<ExamValidationResult | null>(null)
  const [validationError, setValidationError] = useState("")
  const [fileError, setFileError] = useState("")
  const [isDragging, setIsDragging] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)

  const examsQuery = useQuery({
    queryKey: ["teacherExams"],
    queryFn: listTeacherExams,
    retry: false,
  })

  const validateMutation = useMutation({
    mutationFn: validateTeacherExam,
    retry: false,
  })

  const importMutation = useMutation({
    mutationFn: importTeacherExam,
    retry: false,
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: ["teacherExams"] })
      toast.success("Import đề thi thành công", {
        description: `Đã tạo đề thi #${result.id} ở trạng thái bản nháp.`,
      })
      setConfirmOpen(false)
      setSelectedFile(null)
      selectedFileRef.current = null
      setValidatedFile(null)
      setValidation(null)
      if (inputRef.current) inputRef.current.value = ""
    },
  })

  const duplicateExam = examsQuery.data?.find(
    (exam) =>
      exam.title.trim().toLocaleLowerCase("vi-VN") ===
      validation?.title.trim().toLocaleLowerCase("vi-VN"),
  )
  const isValidated =
    Boolean(validation?.valid) && validatedFile === selectedFile && Boolean(selectedFile)

  const selectFile = (file: File | null) => {
    importMutation.reset()
    setValidation(null)
    setValidatedFile(null)
    setValidationError("")
    setFileError("")
    validateMutation.reset()

    if (!file) {
      selectedFileRef.current = null
      setSelectedFile(null)
      return
    }

    if (!file.name.toLocaleLowerCase("vi-VN").endsWith(".docx")) {
      selectedFileRef.current = null
      setSelectedFile(null)
      setFileError("Chỉ nhận tệp Word có định dạng .docx.")
      return
    }
    if (file.size > MAX_FILE_SIZE) {
      selectedFileRef.current = null
      setSelectedFile(null)
      setFileError("Kích thước tệp vượt quá giới hạn 20 MB.")
      return
    }

    selectedFileRef.current = file
    setSelectedFile(file)
  }

  const runValidation = () => {
    if (!selectedFile) return
    setValidation(null)
    setValidatedFile(null)
    setValidationError("")
    const fileToValidate = selectedFile
    validateMutation.mutate(fileToValidate, {
      onSuccess: (result) => {
        if (selectedFileRef.current !== fileToValidate) return
        if (!result.valid) {
          setValidationError("Tệp chưa vượt qua kiểm tra định dạng Word Tags.")
          return
        }
        setValidation(result)
        setValidatedFile(fileToValidate)
      },
      onError: (error) => {
        if (selectedFileRef.current !== fileToValidate) return
        setValidationError(getTeacherExamErrorMessage(error))
      },
    })
  }

  const confirmImport = () => {
    if (!selectedFile || !isValidated || !examsQuery.isSuccess) return
    importMutation.mutate(selectedFile)
  }

  return (
    <div className="space-y-6">
      <header className="flex items-start gap-3">
        <Button asChild variant="outline" size="icon" aria-label="Quay lại danh sách">
          <Link to="/exams"><ArrowLeft className="size-4" /></Link>
        </Button>
        <div>
          <p className="text-sm font-medium text-blue-700">TOEIC Reading</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            Import đề thi Word
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Chọn tệp DOCX, kiểm tra dữ liệu, sau đó xác nhận import.
          </p>
        </div>
      </header>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(18rem,0.8fr)]">
        <section className="space-y-5 rounded-lg border bg-white p-5 sm:p-6">
          <div>
            <h2 className="font-semibold text-slate-900">1. Tải tệp DOCX</h2>
            <p className="mt-1 text-sm text-slate-500">Tối đa 20 MB</p>
          </div>

          <input
            ref={inputRef}
            type="file"
            accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            className="sr-only"
            onChange={(event) => selectFile(event.target.files?.[0] ?? null)}
            aria-label="Chọn tệp Word DOCX"
          />
          <button
            type="button"
            className={`flex min-h-48 w-full flex-col items-center justify-center rounded-md border-2 border-dashed px-5 py-8 text-center transition-colors ${
              isDragging
                ? "border-blue-600 bg-blue-50"
                : "border-blue-300 bg-slate-50 hover:bg-blue-50/60"
            }`}
            onClick={() => inputRef.current?.click()}
            onDragOver={(event) => {
              event.preventDefault()
              setIsDragging(true)
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(event) => {
              event.preventDefault()
              setIsDragging(false)
              selectFile(event.dataTransfer.files[0] ?? null)
            }}
          >
            <UploadCloud className="size-8 text-blue-600" aria-hidden="true" />
            <span className="mt-3 font-semibold text-slate-900">Kéo thả tệp DOCX vào đây</span>
            <span className="mt-1 text-sm text-slate-500">hoặc chọn tệp từ thiết bị</span>
            <span className="mt-4 inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white">
              <FileText className="size-4" />
              Chọn tệp
            </span>
          </button>

          {fileError && <p className="text-sm text-red-700" role="alert">{fileError}</p>}

          {selectedFile && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3">
              <div className="flex min-w-0 items-center gap-3">
                <FileText className="size-5 shrink-0 text-blue-600" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">{selectedFile.name}</p>
                  <p className="text-xs text-slate-500">
                    {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={runValidation}
                disabled={validateMutation.isPending || importMutation.isPending}
              >
                {validateMutation.isPending ? "Đang kiểm tra..." : "Kiểm tra dữ liệu"}
              </Button>
            </div>
          )}

          {validationError && (
            <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">
              <p className="font-semibold">Tệp không hợp lệ</p>
              <p className="mt-1">{validationError}</p>
              <p className="mt-2 text-xs text-red-700">
                Hãy sửa nội dung Word Tags hoặc chọn tệp khác rồi kiểm tra lại.
              </p>
            </div>
          )}

          {validation && validatedFile === selectedFile && (
            <div className="rounded-md border border-green-200 bg-green-50 p-4 text-sm text-green-900" role="status">
              <p className="font-semibold">Định dạng Word Tags hợp lệ</p>
              <p className="mt-1">Tên đề: {validation.title}</p>
              <div className="mt-3 grid grid-cols-2 gap-x-5 gap-y-2 sm:grid-cols-3">
                <SummaryItem label="Số câu" value={validation.total_questions} />
                <SummaryItem label="Số lựa chọn" value={validation.total_options} />
                <SummaryItem label="Số đoạn văn" value={validation.total_passages} />
                <SummaryItem label="Số nội dung" value={validation.total_contents} />
                <SummaryItem label="Số hình ảnh" value={validation.total_images} />
                {Object.entries(validation.parts).map(([part, count]) => (
                  <SummaryItem
                    key={part}
                    label={PART_NAMES[part] ?? `Part ${part}`}
                    value={count}
                  />
                ))}
              </div>
            </div>
          )}
        </section>

        <aside className="space-y-4 rounded-lg border bg-white p-5 sm:p-6">
          <div>
            <h2 className="font-semibold text-slate-900">2. Kết quả kiểm tra</h2>
            <p className="mt-1 text-sm text-slate-500">
              Kiểm tra tệp trước khi tạo đề thi nháp.
            </p>
          </div>

          {examsQuery.isLoading ? (
            <div className="space-y-2" role="status" aria-label="Đang kiểm tra danh sách đề">
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : examsQuery.isError ? (
            <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">
              Không tải được danh sách đề để kiểm tra trùng. Hãy thử tải lại trang trước khi import.
            </div>
          ) : duplicateExam ? (
            <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900" role="status">
              Đã tồn tại đề “{duplicateExam.title}” (ID {duplicateExam.id}). Hãy xác nhận cẩn thận trước khi tiếp tục.
            </div>
          ) : validation ? (
            <div className="rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-800">
              Kiểm tra thành công. Chưa có đề cùng tên trong danh sách hiện tại.
            </div>
          ) : (
            <div className="rounded-md bg-slate-50 p-3 text-sm text-slate-500">
              Chưa có kết quả kiểm tra.
            </div>
          )}

          {importMutation.isError && (
            <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">
              {getTeacherExamErrorMessage(importMutation.error)}
            </div>
          )}

          <Button
            type="button"
            className="w-full bg-blue-600 hover:bg-blue-700"
            disabled={!isValidated || !examsQuery.isSuccess || importMutation.isPending}
            onClick={() => setConfirmOpen(true)}
          >
            Import đề thi
          </Button>
        </aside>
      </div>

      {importMutation.data && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-green-200 bg-green-50 p-4">
          <div>
            <p className="font-semibold text-green-900">Đã import đề thi #{importMutation.data.id}</p>
            <p className="mt-1 text-sm text-green-800">
              Đề được tạo ở trạng thái bản nháp, chưa xuất bản.
            </p>
          </div>
          <Button asChild variant="outline">
            <Link
              to="/exams/$examId"
              params={{ examId: String(importMutation.data.id) }}
            >
              Xem đề thi
            </Link>
          </Button>
        </div>
      )}

      <Dialog open={confirmOpen} onOpenChange={(open)=>{if(!importMutation.isPending)setConfirmOpen(open)}}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Xác nhận import đề thi</DialogTitle>
            <DialogDescription>
              Hệ thống sẽ tạo một đề thi nháp từ tệp đã kiểm tra. Thao tác này không tự xuất bản đề.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 rounded-md bg-slate-50 p-3 text-sm">
            <p className="font-medium text-slate-900">{validation?.title}</p>
            <p className="text-slate-600">
              {validation?.total_questions} câu hỏi · {selectedFile?.name}
            </p>
          </div>
          {duplicateExam && (
            <div className="flex gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900" role="alert">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              <span>
                Đề cùng tên đã tồn tại với ID {duplicateExam.id}. Bạn vẫn có thể tiếp tục nếu đã xác nhận đây là dữ liệu cần import.
              </span>
            </div>
          )}
          {importMutation.isError && <p role="alert" className="text-sm text-red-700">{getTeacherExamErrorMessage(importMutation.error)}</p>}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmOpen(false)}
              disabled={importMutation.isPending}
            >
              Hủy
            </Button>
            <Button
              type="button"
              className="bg-blue-600 hover:bg-blue-700"
              onClick={confirmImport}
              disabled={!isValidated || !examsQuery.isSuccess || importMutation.isPending}
            >
              {importMutation.isPending ? "Đang import..." : "Xác nhận import"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function SummaryItem({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="text-xs text-green-800/75">{label}</p>
      <p className="font-semibold tabular-nums">{value.toLocaleString("vi-VN")}</p>
    </div>
  )
}