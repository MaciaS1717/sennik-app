import { ChevronsUpDown, LogOut, Settings } from "lucide-react"
import { useNavigate } from "react-router"
import { useAuth } from "@/auth/AuthContext"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { UserAvatar } from "./UserAvatar"

// Wiersz konta na dole menu bocznego. Kliknięcie otwiera menu nad nim:
// imię i e-mail, ustawienia konta, wylogowanie.
export function NavUser() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  if (!user) return null

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size="lg"
                className="text-base aria-expanded:bg-sidebar-accent"
              />
            }
          >
            <UserAvatar name={user.name} />
            <span className="flex-1 truncate font-medium">{user.name}</span>
            <ChevronsUpDown className="ml-auto text-sidebar-muted" />
          </DropdownMenuTrigger>

          <DropdownMenuContent side="top" sideOffset={8}>
            <div className="flex items-center gap-3 px-3 py-2.5">
              <UserAvatar name={user.name} size="lg" />
              <div className="min-w-0">
                <p className="truncate font-semibold">{user.name}</p>
                <p className="truncate text-sm text-muted-foreground">
                  {user.email}
                </p>
              </div>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => navigate("/account")}>
              <Settings />
              Ustawienia konta
            </DropdownMenuItem>
            <DropdownMenuItem onClick={logout}>
              <LogOut />
              Wyloguj się
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
