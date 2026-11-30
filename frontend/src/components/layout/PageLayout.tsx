import { Outlet } from "react-router"
import { AccountDrawer } from "./AccountDrawer"
import { BottomNav } from "./BottomNav"
import { Logo } from "./Logo"
import { ThemeToggle } from "./ThemeToggle"

// Zwykłe strony (panel, historia, statystyki, rekomendacje).
// Na telefonie: górny pasek z logo, motywem i kontem oraz dolny pasek.
// Na komputerze oba paski są schowane (md:hidden) - tam jest menu boczne.
export function PageLayout() {
  return (
    <>
      <header className="flex items-center justify-between px-4 pt-3 md:hidden">
        <Logo />
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <AccountDrawer />
        </div>
      </header>

      {/* Miejsce pod dolnym paskiem równe jego wysokości (3,75rem + dolny
          margines bezpieczeństwa ekranu), żeby pasek nie zasłaniał końca strony */}
      <div className="flex-1 pb-[calc(3.75rem+max(0.5rem,env(safe-area-inset-bottom)))] md:pb-0">
        <Outlet />
      </div>

      <BottomNav />
    </>
  )
}
