import type {
  EditTeacherQuestionPayload,
  ExamImportResult,
  ExamStatistics,
  ExamValidationResult,
  PublishExamResult,
  TeacherExamDetail,
  TeacherExamSummary,
} from "@/types/teacherExams"

export class TeacherExamApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
    this.name = "TeacherExamApiError"
  }
}

function getApiBaseUrl() {
  const configuredBase = (import.meta.env.VITE_API_URL ?? "").replace(/\/+$/, "")
  return configuredBase.endsWith("/api/v1")
    ? configuredBase
    : `${configuredBase}/api/v1`
}

function getErrorDetail(body: unknown) {
  if (!body || typeof body !== "object" || !("detail" in body)) return ""
  const detail = body.detail
  if (typeof detail === "string") return detail
  if (Array.isArray(detail)) {
    return detail
      .map((item) =>
        item && typeof item === "object" && "msg" in item
          ? String(item.msg)
          : String(item),
      )
      .join("; ")
  }
  return ""
}

export function getTeacherExamErrorMessage(error: unknown) {
  if (!(error instanceof TeacherExamApiError)) {
    return error instanceof Error
      ? error.message
      : "Đã xảy ra lỗi. Vui lòng thử lại."
  }

  switch (error.status) {
    case 401:
      return "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."
    case 403:
      return "Tài khoản hiện tại không có quyền giảng viên."
    case 404:
      return "Không tìm thấy đề thi hoặc câu hỏi được yêu cầu."
    case 409:
      return error.message || "Dữ liệu đã thay đổi. Vui lòng tải lại trang."
    case 422:
      return error.message || "Dữ liệu chưa đáp ứng điều kiện của hệ thống."
    default:
      return error.message || "Không thể kết nối máy chủ. Vui lòng thử lại."
  }
}

async function requestTeacherExam(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers)
  const token = localStorage.getItem("access_token")
  if (token) headers.set("Authorization", `Bearer ${token}`)

  if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json")
  }

  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    ...init,
    headers,
  })

  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null)
    const detail = getErrorDetail(body)
    if (response.status === 401) {
      localStorage.removeItem("access_token")
      window.location.assign("/login")
    }
    throw new TeacherExamApiError(
      detail || `Yêu cầu thất bại (HTTP ${response.status}).`,
      response.status,
    )
  }

  return response
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await requestTeacherExam(path, init)
  return (await response.json()) as T
}

export function listTeacherExams() {
  return requestJson<TeacherExamSummary[]>("/teacher/exams")
}

export function getTeacherExam(examId: number) {
  return requestJson<TeacherExamDetail>(`/teacher/exams/${examId}`)
}

export function validateTeacherExam(file: File) {
  const body = new FormData()
  body.append("file", file)
  return requestJson<ExamValidationResult>("/teacher/exams/validate", {
    method: "POST",
    body,
  })
}

export function importTeacherExam(file: File) {
  const body = new FormData()
  body.append("file", file)
  return requestJson<ExamImportResult>("/teacher/exams/import", {
    method: "POST",
    body,
  })
}

export function updateTeacherQuestion(
  examId: number,
  questionNo: number,
  payload: EditTeacherQuestionPayload,
) {
  return requestJson<{ updated: boolean; question_no: number }>(
    `/teacher/exams/${examId}/questions/${questionNo}`,
    { method: "PUT", body: JSON.stringify(payload) },
  )
}

export function publishTeacherExam(examId: number) {
  return requestJson<PublishExamResult>(`/teacher/exams/${examId}/publish`, {
    method: "POST",
  })
}

export async function fetchTeacherExamImage(examId: number, contentId: number) {
  const response = await requestTeacherExam(
    `/teacher/exams/${examId}/images/${contentId}`,
  )
  return response.blob()
}
export function getExamStatistics(examId: number) {
  return requestJson<ExamStatistics>(`/teacher/exams/${examId}/statistics`)
}
