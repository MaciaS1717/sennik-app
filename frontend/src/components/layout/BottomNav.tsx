import { Link, useLocation } from "react-router"
import { cn } from "@/lib/utils"
import { NAV_ITEMS } from "./navItems"

// Dolny pasek na telefonie (poniżej 768 px; md:hidden chowa go na komputerze).
// Przyklejony do dołu ekranu; aktywna pozycja ma podświetlone tło pod ikoną.
export function BottomNav() {
  const { pathname } = useLocation()

  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 bg-sidebar pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] text-sidebar-muted md:hidden dark:border-t dark:border-sidebar-border">
      {NAV_ITEMS.map((item) => {
        const active = item.end
          ? pathname === item.to
          : pathname.startsWith(item.to)
        return (
          <Link
            key={item.to}
            to={item.to}
            className={cn(
              "flex flex-col items-center gap-1 text-xs",
              active && "font-semibold text-sidebar-foreground",
            )}
          >
            <span
              className={cn(
                "flex h-8 w-14 items-center justify-center rounded-full",
                active && "bg-sidebar-accent",
              )}
            >
              <item.icon className="size-5" />
            </span>
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}
