import { useState } from "react"
import { LogOut, Settings } from "lucide-react"
import { useNavigate } from "react-router"
import { useAuth } from "@/auth/AuthContext"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer"
import { Separator } from "@/components/ui/separator"
import { UserAvatar } from "./UserAvatar"

// Telefon: awatar w górnym pasku. Stuknięcie wysuwa od dołu panel
// z imieniem, e-mailem, ustawieniami konta i wylogowaniem.
export function AccountDrawer() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  if (!user) return null

  function goToAccount() {
    setOpen(false)
    navigate("/account")
  }

  return (
    <Drawer open={open} onOpenChange={setOpen} showSwipeHandle>
      <DrawerTrigger
        aria-label="Konto"
        className="rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
      >
        <UserAvatar name={user.name} size="lg" />
      </DrawerTrigger>

      <DrawerContent>
        <div className="flex items-center gap-4 px-6 pt-4 pb-5">
          <UserAvatar name={user.name} size="lg" />
          <div className="min-w-0">
            <DrawerTitle className="truncate text-lg font-semibold">
              {user.name}
            </DrawerTitle>
            <DrawerDescription className="truncate text-muted-foreground">
              {user.email}
            </DrawerDescription>
          </div>
        </div>
        <Separator />
        <nav className="flex flex-col p-3 pb-6">
          <button onClick={goToAccount} className={DRAWER_ITEM}>
            <Settings />
            Ustawienia konta
          </button>
          <button onClick={logout} className={DRAWER_ITEM}>
            <LogOut />
            Wyloguj się
          </button>
        </nav>
      </DrawerContent>
    </Drawer>
  )
}

// Pozycja panelu: wysokość 48 px (wygodna pod palec), ikona i napis w rzędzie.
const DRAWER_ITEM =
  "flex h-12 items-center gap-3 rounded-2xl px-3 text-base hover:bg-accent [&_svg]:size-5 [&_svg]:text-muted-foreground"
