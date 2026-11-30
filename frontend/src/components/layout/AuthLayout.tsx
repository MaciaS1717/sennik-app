import type { ReactNode } from "react"
import { ChartColumn, Lightbulb, Sunrise } from "lucide-react"
import { Logo } from "./Logo"

const FEATURES = [
  { icon: Sunrise, text: "Raport rano i wieczorem, ok. minuty dziennie" },
  { icon: ChartColumn, text: "Statystyki snu i samopoczucia" },
  {
    icon: Lightbulb,
    text: "Wnioski z Twoich własnych nocy i pora snu dopasowana do Ciebie",
  },
]

// Układ logowania i rejestracji.
// Komputer: z lewej granatowa plansza z hasłem i listą możliwości, z prawej formularz.
// Telefon: granatowy nagłówek z zaokrąglonym dołem, pod nim formularz.
export function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle: string
  children: ReactNode
}) {
  return (
    <div className="min-h-svh md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
      <aside className="flex flex-col gap-6 rounded-b-4xl bg-sidebar px-6 pt-8 pb-10 text-sidebar-foreground md:sticky md:top-0 md:h-svh md:self-start md:rounded-none md:px-12 md:py-12 dark:border-r dark:border-sidebar-border">
        <Logo inSidebar />

        <div className="flex flex-col gap-4 md:my-auto md:gap-8">
          <h2 className="text-3xl leading-tight font-bold md:text-4xl">
            Lepszy sen zaczyna się od zapisania nocy.
          </h2>
          {/* Telefon: jedno zdanie. Komputer: lista z ikonami. */}
          <p className="text-sidebar-muted md:hidden">
            Raport rano i wieczorem, a z czasem wnioski z Twoich własnych nocy.
          </p>
          <ul className="hidden flex-col gap-4 text-lg text-sidebar-muted md:flex">
            {FEATURES.map((feature) => (
              <li key={feature.text} className="flex gap-3">
                <feature.icon className="mt-0.5 size-6 shrink-0 text-amber" />
                {feature.text}
              </li>
            ))}
          </ul>
        </div>

        <p className="hidden text-sm text-sidebar-muted md:block">
          Sennik nie jest narzędziem medycznym.
        </p>
      </aside>

      <main className="flex justify-center px-6 py-8 md:items-center md:px-12">
        <div className="flex w-full max-w-md flex-col gap-6">
          <div className="flex flex-col gap-1">
            <h1 className="text-3xl font-bold md:text-4xl">{title}</h1>
            <p className="text-muted-foreground">{subtitle}</p>
          </div>
          {children}
        </div>
      </main>
    </div>
  )
}
