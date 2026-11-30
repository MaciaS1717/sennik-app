import { AlarmClock, Lightbulb, MessageCircle } from "lucide-react"
import { NavLink, Outlet } from "react-router"
import { apiGetInsights } from "@/api/recommendations"
import { useApi } from "@/hooks/useApi"
import { cn } from "@/lib/utils"
import type { RecommendationsContext } from "./context"

// `short` - krótszy napis na wąskim ekranie telefonu
const TABS = [
  {
    to: "/recommendations",
    label: "Wnioski",
    short: "Wnioski",
    icon: Lightbulb,
    end: true,
  },
  {
    to: "/recommendations/calculator",
    label: "Kalkulator snu",
    short: "Kalkulator",
    icon: AlarmClock,
  },
  {
    to: "/recommendations/assistant",
    label: "Asystent",
    short: "Asystent",
    icon: MessageCircle,
  },
]

const loadInsights = () => apiGetInsights()

// Wspólna rama trzech zakładek: tytuł, podtytuł i przełącznik zakładek.
// Każda zakładka ma własny adres, więc działa przycisk wstecz i skróty z panelu.
export default function RecommendationsLayout() {
  const insights = useApi(loadInsights)
  const data = insights.data

  return (
    <div className="flex flex-col gap-6 px-4 py-6 md:px-8 md:py-8">
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="text-3xl font-bold md:text-4xl">Rekomendacje</h1>
          <p className="text-muted-foreground">
            {data
              ? `Na podstawie ${data.nights} nocy · ${
                  data.level === "osobisty"
                    ? "wnioski osobiste"
                    : "tryb startowy"
                }`
              : " "}
          </p>
        </div>
        <nav
          aria-label="Zakładki rekomendacji"
          className="flex w-full gap-1 rounded-full bg-muted p-1 md:w-fit"
        >
          {TABS.map(({ to, label, short, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  "flex h-10 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full px-2 text-sm text-muted-foreground transition-colors md:h-9 md:flex-none md:gap-2 md:px-4 md:text-base",
                  isActive &&
                    "bg-card font-medium text-foreground shadow-sm dark:bg-input",
                )
              }
            >
              <Icon className="size-4 shrink-0" />
              <span className="truncate md:hidden">{short}</span>
              <span className="hidden md:inline">{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
      <Outlet context={{ insights } satisfies RecommendationsContext} />
    </div>
  )
}
