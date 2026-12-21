import { zodResolver } from "@hookform/resolvers/zod"
import { createFileRoute, redirect } from "@tanstack/react-router"
import { useForm } from "react-hook-form"
import { z } from "zod"

import type { Body_login_login_access_token as AccessToken } from "@/client"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { LoadingButton } from "@/components/ui/loading-button"
import { PasswordInput } from "@/components/ui/password-input"
import useAuth, { isLoggedIn } from "@/hooks/useAuth"

const formSchema = z.object({
  username: z.email({ message: "Địa chỉ email không hợp lệ" }),
  password: z
    .string()
    .min(1, { message: "Vui lòng nhập mật khẩu" })
    .min(8, { message: "Mật khẩu phải có ít nhất 8 ký tự" }),
}) satisfies z.ZodType<AccessToken>

type FormData = z.infer<typeof formSchema>

export const Route = createFileRoute("/login")({
  component: Login,
  beforeLoad: async () => {
    if (isLoggedIn()) {
      throw redirect({
        to: "/",
        replace: true,
      })
    }
  },
  head: () => ({
    meta: [
      {
        title: "Đăng nhập - TOEIC Reading",
      },
    ],
  }),
})

function Login() {
  const { loginMutation } = useAuth()
  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    mode: "onBlur",
    criteriaMode: "all",
    defaultValues: {
      username: "",
      password: "",
    },
  })

  const onSubmit = (data: FormData) => {
    if (loginMutation.isPending) return
    loginMutation.mutate(data)
  }

  return (
    <main className="reading-login grid min-h-svh bg-white lg:grid-cols-2">
      <section className="hidden min-h-svh flex-col justify-between bg-blue-800 px-12 py-10 text-white lg:flex">
        <div>
          <p className="text-sm font-semibold tracking-[0.16em]">TOEIC</p>
          <h1 className="mt-2 text-4xl font-semibold">Reading</h1>
          <p className="mt-1 text-sm text-blue-100">
            Teacher Examination System
          </p>
        </div>
        <p className="text-sm text-blue-100">
          Không gian quản lý dành cho giảng viên
        </p>
      </section>

      <section className="flex min-h-svh flex-col px-6 py-8 sm:px-10 lg:px-16">
        <div className="flex items-center gap-2 lg:hidden">
          <span className="flex size-8 items-center justify-center rounded-md bg-blue-600 text-sm font-bold text-white">
            T
          </span>
          <span className="text-sm font-semibold">TOEIC Reading</span>
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-md">
            <div className="mb-8">
              <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
                Đăng nhập giảng viên
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Vui lòng đăng nhập để quản lý đề thi TOEIC Reading
              </p>
            </div>

            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="flex flex-col gap-5"
              >
                <FormField
                  control={form.control}
                  name="username"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input
                          data-testid="email-input"
                          placeholder="teacher@example.com"
                          type="email"
                          autoComplete="username"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <div className="flex items-center justify-between">
                        <FormLabel>Mật khẩu</FormLabel>
                      </div>
                      <FormControl>
                        <PasswordInput
                          data-testid="password-input"
                          showPasswordLabel="Hiện mật khẩu"
                          hidePasswordLabel="Ẩn mật khẩu"
                          placeholder="Nhập mật khẩu"
                          autoComplete="current-password"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />

                {loginMutation.isError && (
                  <p
                    role="alert"
                    className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700"
                  >
                    {loginMutation.error.message === "TEACHER_ONLY"
                      ? "Vui lòng dùng tài khoản giảng viên. Sinh viên đăng nhập trên ứng dụng di động."
                      : "Đăng nhập chưa thành công. Vui lòng kiểm tra thông tin và thử lại."}
                  </p>
                )}

                <LoadingButton
                  type="submit"
                  loading={loginMutation.isPending}
                  className="w-full bg-blue-600 hover:bg-blue-700"
                >
                  Đăng nhập
                </LoadingButton>
              </form>
            </Form>
          </div>
        </div>
        <p className="text-center text-xs text-slate-500">
          Dành cho giảng viên hệ thống TOEIC Reading
        </p>
      </section>
    </main>
  )
}
