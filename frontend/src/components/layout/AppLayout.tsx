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
      {/* min-w-0: bez tego kolumna obok menu nie zwęża się poniżej szerokości
          najszerszej zawartości (tabela, wykres) i strona wystaje w bok na tablecie */}
      <SidebarInset className="min-w-0">
        <Outlet />
      </SidebarInset>
    </SidebarProvider>
  )
}
