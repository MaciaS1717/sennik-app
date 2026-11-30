import {
  CalendarDays,
  Coffee,
  Flame,
  Hourglass,
  Smartphone,
  Sofa,
  Wine,
  type LucideIcon,
} from "lucide-react"
import type { InsightCard as InsightCardData } from "@/api/recommendations"
import { nightsLabel } from "@/lib/format"

// Opisy czynników (nazwy jak w backend/services/recommendations/compare.py):
// znaczek na karcie oraz podpisy dwóch grup nocy
const FACTORS: Record<
  string,
  { badge: string; icon: LucideIcon; with: string; without: string }
> = {
  coffee: { badge: "Kawa", icon: Coffee, with: "Z kawą", without: "Bez kawy" },
  alcohol: {
    badge: "Alkohol",
    icon: Wine,
    with: "Z alkoholem",
    without: "Bez alkoholu",
  },
  screens_high: {
    badge: "Ekrany",
    icon: Smartphone,
    with: "Dużo ekranów",
    without: "Mniej ekranów",
  },
  nap_long: {
    badge: "Drzemka",
    icon: Sofa,
    with: "Z długą drzemką",
    without: "Bez niej",
  },
  stress_high: {
    badge: "Stres",
    icon: Flame,
    with: "Wysoki stres",
    without: "Niższy stres",
  },
  is_weekend: {
    badge: "Weekend",
    icon: CalendarDays,
    with: "Weekend",
    without: "Dni robocze",
  },
  short_sleep_6h: {
    badge: "Krótki sen",
    icon: Hourglass,
    with: "Sen < 6 h",
    without: "Dłuższy sen",
  },
  short_sleep_7h: {
    badge: "Krótki sen",
    icon: Hourglass,
    with: "Sen < 7 h",
    without: "Dłuższy sen",
  },
}

// Czego dotyczy porównanie (ostatnia część id faktu, np. "latency_extra")
const OUTCOMES: Record<string, string> = {
  latency_extra: "Dodatkowy czas zasypiania, średnio",
  awakenings: "Wybudzenia w nocy, średnio",
  quality: "Jakość snu, średnio",
  duration: "Długość snu, średnio",
  energy: "Energia rano, średnio",
  day_rating: "Ocena dnia, średnio",
}

// Liczba z gotowego napisu backendu, potrzebna tylko do długości paska:
// "1 h 5 min" → 65, "17 min" → 17, "6,1" → 6.1
function parseValue(text: string): number {
  const hours = text.match(/(\d+)\s*h/)
  const minutes = text.match(/(\d+)\s*min/)
  if (hours || minutes)
    return (
      (hours ? Number(hours[1]) * 60 : 0) + (minutes ? Number(minutes[1]) : 0)
    )
  return Number(text.replace(",", ".")) || 0
}

// Karta jednego wniosku: zdanie z backendu i porównanie dwóch grup nocy paskami
export function InsightCard({ card }: { card: InsightCardData }) {
  const factor = FACTORS[card.factor]
  const { values } = card.fact
  const outcome = OUTCOMES[card.fact.id.split(".")[2]]
  const rows = [
    { label: factor?.with ?? "Z nawykiem", value: values.with },
    { label: factor?.without ?? "Bez nawyku", value: values.without },
  ]
  const max = Math.max(...rows.map((row) => parseValue(row.value)), 1)
  const nights = Number(values.nights_with) + Number(values.nights_without)
  const period = values.window.charAt(0).toUpperCase() + values.window.slice(1)
  const Icon = factor?.icon

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <p className="font-medium text-muted-foreground">Z Twoich danych</p>
        {factor && Icon && (
          <span className="flex items-center gap-1.5 rounded-full bg-chip px-3 py-1 text-sm font-medium text-chip-foreground">
            <Icon className="size-4" />
            {factor.badge}
          </span>
        )}
      </div>
      <p className="text-xl font-semibold">{card.fact.text}</p>
      {outcome && <p className="text-muted-foreground">{outcome}</p>}
      {/* Etykieta | pasek | wartość; pasek dłuższej grupy ma pełną szerokość */}
      <div className="grid grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-3">
        {rows.map((row, index) => (
          <div key={row.label} className="contents">
            <span>{row.label}</span>
            <div className="h-2.5 rounded-full bg-muted">
              <div
                className={
                  index === 0
                    ? "h-full rounded-full bg-chart-1"
                    : "h-full rounded-full bg-chart-2"
                }
                style={{ width: `${(parseValue(row.value) / max) * 100}%` }}
              />
            </div>
            <span className="text-right font-medium">{row.value}</span>
          </div>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">
        {period} · {nightsLabel(nights)}
      </p>
    </div>
  )
}
