import { isAxiosError } from "axios"
import { Button } from "@/components/ui/button"

const ErrorComponent = ({ error }: { error: unknown }) => {
  const unavailable = isAxiosError(error) &&
    (!error.response || error.response.status >= 500)

  return (
    <main
      className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center"
      data-testid="error-component"
    >
      <h1 className="text-2xl font-bold">
        {unavailable ? "Chưa kết nối được máy chủ" : "Không thể mở trang"}
      </h1>
      <p className="max-w-md text-muted-foreground" role="alert">
        {unavailable
          ? "Vui lòng kiểm tra kết nối và thử lại sau ít phút."
          : "Hãy tải lại trang hoặc đăng nhập lại để tiếp tục."}
      </p>
      <div className="flex gap-3">
        <Button onClick={() => window.location.reload()}>Thử lại</Button>
        <Button
          variant="outline"
          onClick={() => {
            localStorage.removeItem("access_token")
            window.location.replace("/login")
          }}
        >
          Đăng nhập lại
        </Button>
      </div>
    </main>
  )
}

export default ErrorComponent
