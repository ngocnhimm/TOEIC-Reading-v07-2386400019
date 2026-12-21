import {
  ChartNoAxesColumnIncreasing,
  FileUp,
  House,
  LibraryBig,
} from "lucide-react"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
} from "@/components/ui/sidebar"
import useAuth from "@/hooks/useAuth"
import { type Item, Main } from "./Main"
import { User } from "./User"

const baseItems: Item[] = [
  { icon: House, title: "Tổng quan", path: "/" },
  { icon: LibraryBig, title: "Quản lý đề thi", path: "/exams" },
  { icon: FileUp, title: "Import đề thi", path: "/exams/import" },
  { icon: ChartNoAxesColumnIncreasing, title: "Thống kê kết quả", path: "/results" },
]

export function AppSidebar() {
  const { user: currentUser } = useAuth()

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b px-4 py-5 group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:items-center">
        <div className="flex items-center gap-2.5 group-data-[collapsible=icon]:justify-center">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-blue-600 text-sm font-bold text-white">
            T
          </span>
          <span className="min-w-0 group-data-[collapsible=icon]:hidden">
            <span className="block text-sm font-semibold leading-4">TOEIC</span>
            <span className="block text-xs text-muted-foreground">Reading</span>
          </span>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <Main items={baseItems} />
      </SidebarContent>
      <SidebarFooter>
        <User user={currentUser} />
      </SidebarFooter>
    </Sidebar>
  )
}

export default AppSidebar
