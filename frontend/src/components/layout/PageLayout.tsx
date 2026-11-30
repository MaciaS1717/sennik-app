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

      {/* pb-28: miejsce pod dolnym paskiem, żeby nie zasłaniał końca strony */}
      <div className="flex-1 pb-28 md:pb-0">
        <Outlet />
      </div>

      <BottomNav />
    </>
  )
}
