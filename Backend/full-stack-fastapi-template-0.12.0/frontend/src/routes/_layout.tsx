import {
  createFileRoute,
  Outlet,
  redirect,
  useRouterState,
} from "@tanstack/react-router"

import { isAxiosError } from "axios"

import { UsersService } from "@/client"
import AppSidebar from "@/components/Sidebar/AppSidebar"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { isLoggedIn } from "@/hooks/useAuth"

export const Route = createFileRoute("/_layout")({
  component: Layout,
  beforeLoad: async () => {
    if (!isLoggedIn()) throw redirect({ to: "/login", replace: true })

    try {
      const { data } = await UsersService.readUserMe()
      if (data.is_superuser) return
    } catch (error) {
      // Keep the session on network failures and temporary API outages.
      if (!isAxiosError(error) || ![401, 403].includes(error.response?.status ?? 0)) {
        throw error
      }
    }
    localStorage.removeItem("access_token")
    throw redirect({ to: "/login", replace: true })
  },
})

function Layout() {
  const path = useRouterState({ select: (state) => state.location.pathname })
  const heading =
    path === "/results"
      ? "Thống kê kết quả"
      : path === "/exams/import"
        ? "Import đề thi"
        : path === "/exams"
          ? "Quản lý đề thi"
          : path.startsWith("/exams/")
            ? "Chi tiết đề thi"
            : "Tổng quan"
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="min-w-0">
        <header className="sticky top-0 z-10 flex h-16 shrink-0 items-center gap-2 border-b bg-white px-4">
          <SidebarTrigger className="-ml-1 text-muted-foreground" />
          <span className="text-sm font-semibold text-slate-800">
            {heading}
          </span>
          <span className="ml-auto text-xs text-slate-500">TOEIC Reading</span>
        </header>
        <main className="min-w-0 flex-1 bg-slate-50 p-4 md:p-6 xl:p-8">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
