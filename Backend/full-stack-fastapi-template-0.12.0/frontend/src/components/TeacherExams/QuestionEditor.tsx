import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useBlocker } from "@tanstack/react-router"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { z } from "zod"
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
import { Input } from "@/components/ui/input"
import {
  getTeacherExamErrorMessage,
  updateTeacherQuestion,
} from "@/services/teacherExams"
import type {
  EditTeacherQuestionPayload,
  OptionLabel,
  TeacherExamQuestion,
} from "@/types/teacherExams"

const optionLabels = ["A", "B", "C", "D"] as const

const formSchema = z.object({
  question_text: z.string(),
  hint: z.string().trim().min(1, "Gợi ý không được để trống."),
  explanation: z.string().trim().min(1, "Giải thích không được để trống."),
  options: z.object({
    A: z.string().trim().min(1, "Phương án không được để trống."),
    B: z.string().trim().min(1, "Phương án không được để trống."),
    C: z.string().trim().min(1, "Phương án không được để trống."),
    D: z.string().trim().min(1, "Phương án không được để trống."),
  }),
  answer: z.string().refine(
    (value) => optionLabels.some((label) => label === value),
    "Chọn một đáp án đúng.",
  ),
})

type FormInput = z.input<typeof formSchema>
type FormValues = z.output<typeof formSchema>

interface QuestionEditorProps {
  examId: number
  question: TeacherExamQuestion
  onCancel: () => void
  onSaved: () => void
}

export function QuestionEditor({
  examId,
  question,
  onCancel,
  onSaved,
}: QuestionEditorProps) {
  const queryClient = useQueryClient()
  const form = useForm<FormInput, unknown, FormValues>({
    resolver: zodResolver(formSchema),
    mode: "onSubmit",
    defaultValues: {
      question_text: question.question_text ?? "",
      hint: question.hint ?? "",
      explanation: question.explanation ?? "",
      options: {
        A: question.options.find((option) => option.option_label === "A")?.option_text ?? "",
        B: question.options.find((option) => option.option_label === "B")?.option_text ?? "",
        C: question.options.find((option) => option.option_label === "C")?.option_text ?? "",
        D: question.options.find((option) => option.option_label === "D")?.option_text ?? "",
      },
      answer:
        question.answer ??
        (question.options.find((option) => option.is_correct)?.option_label as OptionLabel | undefined) ??
        "",
    },
  })
  const isDirty = form.formState.isDirty
  const [discardOpen, setDiscardOpen] = useState(false)
  const blocker = useBlocker({
    shouldBlockFn: () => isDirty,
    enableBeforeUnload: isDirty,
    withResolver: true,
  })

  const saveMutation = useMutation({
    mutationFn: (payload: EditTeacherQuestionPayload) =>
      updateTeacherQuestion(examId, question.question_no, payload),
    retry: false,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["teacherExam", examId] })
      toast.success("Đã lưu thay đổi câu hỏi")
      onSaved()
    },
  })

  const submit = (values: FormValues) => {
    const questionText = values.question_text.trim()
    if (question.part_no !== 6 && !questionText) {
      form.setError("question_text", {
        type: "manual",
        message: "Nội dung câu hỏi không được để trống.",
      })
      return
    }

    const payload: EditTeacherQuestionPayload = {
      question_text: question.part_no === 6 && !questionText ? null : questionText,
      hint: values.hint.trim(),
      explanation: values.explanation.trim(),
      options: {
        A: values.options.A.trim(),
        B: values.options.B.trim(),
        C: values.options.C.trim(),
        D: values.options.D.trim(),
      },
      answer: values.answer as OptionLabel,
      shuffle_options_override: question.shuffle_options_override ?? null,
    }
    saveMutation.mutate(payload)
  }

  const requestCancel = () => {
    if (isDirty) {
      setDiscardOpen(true)
    } else {
      onCancel()
    }
  }

  const discardChanges = () => {
    form.reset()
    setDiscardOpen(false)
    onCancel()
  }

  return (
    <section className="space-y-5 rounded-lg border border-blue-200 bg-white p-5 sm:p-6">
      <header>
        <p className="text-sm font-medium text-blue-700">Đang chỉnh sửa câu {question.question_no}</p>
        <h2 className="mt-1 text-lg font-semibold text-slate-900">Nội dung câu hỏi</h2>
        {isDirty && <p className="mt-1 text-xs text-amber-700">Có thay đổi chưa được lưu.</p>}
      </header>

      <form className="space-y-5" onSubmit={form.handleSubmit(submit)} noValidate>
        <div>
          <label htmlFor="question-text" className="text-sm font-medium text-slate-800">
            Câu hỏi {question.part_no === 6 && "(có thể để trống ở Part 6)"}
          </label>
          <textarea
            id="question-text"
            rows={3}
            {...form.register("question_text")}
            className="mt-2 w-full rounded-md border border-input bg-white px-3 py-2 text-sm outline-none focus-visible:border-blue-500 focus-visible:ring-2 focus-visible:ring-blue-500/20"
          />
          <FieldError message={form.formState.errors.question_text?.message} />
        </div>

        <fieldset className="space-y-3">
          <legend className="text-sm font-medium text-slate-800">Phương án trả lời</legend>
          {optionLabels.map((label) => (
            <div key={label} className="grid grid-cols-[auto_2rem_minmax(0,1fr)] items-start gap-2">
              <input
                type="radio"
                value={label}
                {...form.register("answer")}
                aria-label={`Chọn phương án ${label} là đáp án đúng`}
                className="mt-3 size-4 accent-blue-600"
              />
              <span className="pt-2 text-sm font-semibold text-slate-700">{label}.</span>
              <div>
                <Input
                  {...form.register(`options.${label}`)}
                  aria-label={`Nội dung phương án ${label}`}
                />
                <FieldError message={form.formState.errors.options?.[label]?.message} />
              </div>
            </div>
          ))}
          <FieldError message={form.formState.errors.answer?.message} />
        </fieldset>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="question-hint" className="text-sm font-medium text-slate-800">
              Gợi ý
            </label>
            <textarea
              id="question-hint"
              rows={3}
              {...form.register("hint")}
              className="mt-2 w-full rounded-md border border-input bg-white px-3 py-2 text-sm outline-none focus-visible:border-blue-500 focus-visible:ring-2 focus-visible:ring-blue-500/20"
            />
            <FieldError message={form.formState.errors.hint?.message} />
          </div>
          <div>
            <label htmlFor="question-explanation" className="text-sm font-medium text-slate-800">
              Giải thích
            </label>
            <textarea
              id="question-explanation"
              rows={3}
              {...form.register("explanation")}
              className="mt-2 w-full rounded-md border border-input bg-white px-3 py-2 text-sm outline-none focus-visible:border-blue-500 focus-visible:ring-2 focus-visible:ring-blue-500/20"
            />
            <FieldError message={form.formState.errors.explanation?.message} />
          </div>
        </div>

        {saveMutation.isError && (
          <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
            {getTeacherExamErrorMessage(saveMutation.error)}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2 border-t pt-4">
          <Button type="button" variant="outline" onClick={requestCancel} disabled={saveMutation.isPending}>
            Hủy
          </Button>
          <Button
            type="submit"
            className="bg-blue-600 hover:bg-blue-700"
            disabled={saveMutation.isPending}
          >
            {saveMutation.isPending ? "Đang lưu..." : "Lưu thay đổi"}
          </Button>
        </div>
      </form>

      <Dialog
        open={discardOpen}
        onOpenChange={(open) => setDiscardOpen(open)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Bỏ các thay đổi chưa lưu?</DialogTitle>
            <DialogDescription>
              Nội dung bạn vừa sửa sẽ không được lưu.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDiscardOpen(false)}>
              Tiếp tục chỉnh sửa
            </Button>
            <Button type="button" variant="destructive" onClick={discardChanges}>
              Bỏ thay đổi
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={blocker.status === "blocked"}
        onOpenChange={(open) => {
          if (!open && blocker.status === "blocked") blocker.reset()
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Thay đổi chưa được lưu</DialogTitle>
            <DialogDescription>
              Bạn có muốn rời khỏi trang và bỏ các thay đổi này không?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => blocker.status === "blocked" && blocker.reset()}
            >
              Ở lại trang
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => blocker.status === "blocked" && blocker.proceed()}
            >
              Rời trang
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  )
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="mt-1 text-xs text-red-700" role="alert">{message}</p>
}