import type { ReactNode } from "react"
import { ChevronLeft } from "lucide-react"
import { Link } from "react-router"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { ThemeToggle } from "./ThemeToggle"

// Układ formularzy (raporty, edycja wpisu, konto).
// Telefon: pełny ekran bez dolnego paska; u góry strzałka wstecz i tytuł,
// na dole przyklejony panel z podsumowaniem i przyciskiem zapisu (aside).
// Komputer: menu boczne zostaje; nad tytułem link „wstecz”.
// Od 1024 px panel z przyciskiem stoi w prawej kolumnie i nie ucieka przy
// przewijaniu; na węższym tablecie jest przyklejony na dole jak na telefonie.
export function FormLayout({
  title,
  subtitle,
  back,
  aside,
  children,
}: {
  title: string
  subtitle?: string
  back: { to: string; label: string }
  aside?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="flex min-h-svh flex-col md:min-h-0 md:px-8 md:py-6">
      {/* Telefon: pasek ze strzałką, tytułem i motywem */}
      <header className="sticky top-0 z-10 flex items-center gap-1 bg-background px-2 py-2 md:hidden">
        <Button
          variant="ghost"
          size="icon-lg"
          nativeButton={false}
          render={<Link to={back.to} />}
          aria-label={`Wróć: ${back.label}`}
        >
          <ChevronLeft className="size-6" />
        </Button>
        <h1 className="flex-1 text-xl font-semibold">{title}</h1>
        <ThemeToggle />
      </header>

      {/* Komputer: link wstecz, duży tytuł i podtytuł */}
      <div className="hidden flex-col gap-1 pb-6 md:flex">
        <Link
          to={back.to}
          className="flex items-center gap-1 text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="size-4" />
          {back.label}
        </Link>
        <h1 className="mt-3 text-3xl font-bold">{title}</h1>
        {subtitle && <p className="text-muted-foreground">{subtitle}</p>}
      </div>

      {/* Prawa kolumna tylko wtedy, gdy jest panel (aside); strona Konto ma
          przyciski w kartach, więc treść zajmuje całą szerokość */}
      <div
        className={cn(
          "flex flex-1 flex-col",
          aside &&
            "lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-8",
        )}
      >
        <div className="flex flex-col gap-4 px-4 pb-4 md:px-0">{children}</div>

        {aside && (
          <aside className="sticky bottom-0 flex flex-col gap-3 border-t bg-background p-4 lg:top-6 lg:bottom-auto lg:border-0 lg:p-0">
            {aside}
          </aside>
        )}
      </div>
    </div>
  )
}
