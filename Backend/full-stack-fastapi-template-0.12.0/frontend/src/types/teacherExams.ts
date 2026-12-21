export type ExamStatus = "DRAFT" | "PUBLISHED" | string
export type OptionLabel = "A" | "B" | "C" | "D"

export interface TeacherExamSummary {
  id: number
  title: string
  author_student_code: string | null
  duration_minutes: number
  total_questions: number
  status: ExamStatus
  created_at: string | null
  published_at: string | null
}

export interface TeacherExamOption {
  option_label: OptionLabel | string
  option_text: string
  is_correct: boolean
}

export interface TeacherExamQuestion {
  id: number
  part_no: number
  passage_id: number | null
  question_no: number
  question_text: string | null
  hint: string | null
  explanation: string | null
  shuffle_options_override: boolean | null
  answer: OptionLabel | null
  options: TeacherExamOption[]
}

export interface TeacherExamPassageContent {
  id: number
  passage_id: number
  position: number
  content_type: "TEXT" | "IMAGE" | string
  text_content: string | null
  image_mime: string | null
  image_url: string | null
}

export interface TeacherExamPassage {
  id: number
  exam_id: number
  part_no: number
  start_question_no: number
  end_question_no: number
  contents: TeacherExamPassageContent[]
}

export interface TeacherExamPart {
  part_no: number
  shuffle_questions?: boolean
  shuffle_options?: boolean
}

export interface TeacherExamDetail extends TeacherExamSummary {
  author_name: string | null
  author_class: string | null
  parts: TeacherExamPart[]
  passages: TeacherExamPassage[]
  questions: TeacherExamQuestion[]
}

export interface ExamValidationResult {
  valid: boolean
  title: string
  total_questions: number
  total_options: number
  total_passages: number
  total_contents: number
  total_images: number
  parts: Record<string, number>
}

export interface ExamImportResult {
  id: number
  status: ExamStatus
  title: string
  total_questions: number
  total_options: number
  total_passages: number
  total_contents: number
  total_images: number
  parts: Record<string, number>
}

export interface EditTeacherQuestionPayload {
  question_text: string | null
  hint: string
  explanation: string
  options: Record<OptionLabel, string>
  answer: OptionLabel
  shuffle_options_override: boolean | null
}

export interface PublishExamResult {
  id: number
  status: ExamStatus
}
export interface ExamStatistics {
  id: number
  title: string
  attempts: number
  avg_percent: number | null
  top_wrong: { question_no: number; incorrect_count: number }[]
}
