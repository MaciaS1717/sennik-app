import { Outlet } from "react-router"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { AppSidebar } from "./AppSidebar"

// Rama aplikacji po zalogowaniu: menu boczne (tylko komputer) i obok
// miejsce na stronę. <Outlet /> to miejsce, w które router wstawia
// stronę pasującą do adresu.
export function AppLayout() {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <Outlet />
      </SidebarInset>
    </SidebarProvider>
  )
}
