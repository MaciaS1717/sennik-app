import { Moon, Sun } from "lucide-react"
import { Link, useLocation } from "react-router"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { useTheme } from "@/lib/theme"
import { Logo } from "./Logo"
import { NAV_ITEMS } from "./navItems"
import { NavUser } from "./NavUser"

// Wygląd pozycji menu: większy napis i ikona, nieaktywne przygaszone,
// aktywna z bursztynową ikoną i bursztynowym paskiem z lewej (cień wewnętrzny 3 px).
const ITEM_CLASS =
  "h-11 gap-3 text-base text-sidebar-muted [&_svg]:size-5 data-active:text-sidebar-accent-foreground data-active:shadow-[inset_3px_0_0_var(--color-amber)] data-active:[&_svg]:text-amber"

// Ciemne menu boczne - tylko na komputerze (od 768 px, klasa md:flex).
export function AppSidebar() {
  const { pathname } = useLocation()
  const { theme, toggleTheme } = useTheme()

  return (
    <Sidebar
      collapsible="none"
      className="sticky top-0 hidden h-svh md:flex dark:border-r dark:border-sidebar-border"
    >
      <SidebarHeader className="px-5 pt-6 pb-4">
        <Logo inSidebar />
      </SidebarHeader>

      <SidebarContent className="px-3">
        <SidebarMenu className="gap-1">
          {NAV_ITEMS.map((item) => {
            const active = item.end
              ? pathname === item.to
              : pathname.startsWith(item.to)
            return (
              <SidebarMenuItem key={item.to}>
                <SidebarMenuButton
                  isActive={active}
                  className={ITEM_CLASS}
                  render={<Link to={item.to} />}
                >
                  <item.icon />
                  <span>{item.label}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            )
          })}
        </SidebarMenu>
      </SidebarContent>

      <SidebarFooter className="px-3 pb-4">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton className={ITEM_CLASS} onClick={toggleTheme}>
              {theme === "dark" ? <Sun /> : <Moon />}
              <span>{theme === "dark" ? "Motyw jasny" : "Motyw ciemny"}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  )
}
