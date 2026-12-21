import { useEffect, useState } from "react"

import { Skeleton } from "@/components/ui/skeleton"
import { fetchTeacherExamImage, getTeacherExamErrorMessage } from "@/services/teacherExams"

interface ProtectedPassageImageProps {
  examId: number
  contentId: number
  alt: string
}

export function ProtectedPassageImage({
  examId,
  contentId,
  alt,
}: ProtectedPassageImageProps) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null)
  const [error, setError] = useState("")

  useEffect(() => {
    let active = true
    let createdUrl: string | null = null
    setObjectUrl(null)
    setError("")

    fetchTeacherExamImage(examId, contentId)
      .then((blob) => {
        createdUrl = URL.createObjectURL(blob)
        if (active) {
          setObjectUrl(createdUrl)
        } else {
          URL.revokeObjectURL(createdUrl)
        }
      })
      .catch((cause: unknown) => {
        if (active) setError(getTeacherExamErrorMessage(cause))
      })

    return () => {
      active = false
      if (createdUrl) URL.revokeObjectURL(createdUrl)
    }
  }, [examId, contentId])

  if (error) {
    return <p className="text-sm text-red-700" role="alert">{error}</p>
  }
  if (!objectUrl) {
    return <Skeleton className="h-48 w-full max-w-2xl" aria-label="Đang tải hình ảnh" />
  }

  return (
    <img
      src={objectUrl}
      alt={alt}
      className="max-h-[28rem] max-w-full rounded-md border object-contain"
    />
  )
}