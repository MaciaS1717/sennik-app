import type { InsightCard as InsightCardData } from "@/api/recommendations"
import { FACTORS, OUTCOMES } from "@/lib/factors"

// Liczba z gotowego napisu backendu, potrzebna tylko do długości paska:
// "1 h 5 min" → 65, "17 min" → 17, "4,6 pkt" → 4.6
function parseValue(text: string): number {
  const hours = text.match(/(\d+)\s*h/)
  const minutes = text.match(/(\d+)\s*min/)
  if (hours || minutes)
    return (
      (hours ? Number(hours[1]) * 60 : 0) + (minutes ? Number(minutes[1]) : 0)
    )
  // parseFloat czyta liczbę z początku napisu i pomija resztę (" pkt")
  return parseFloat(text.replace(",", ".")) || 0
}

// Karta jednego wniosku: zdanie z backendu i porównanie dwóch grup nocy paskami.
// `title` - napis nad kartą (na panelu „Z Twoich danych”); bez niego sam znacznik.
// `showAlso` - pozostałe wnioski tego nawyku pod kreską („Także”).
export function InsightCard({
  card,
  title,
  showAlso = false,
}: {
  card: InsightCardData
  title?: string
  showAlso?: boolean
}) {
  const factor = FACTORS[card.factor]
  const { values } = card.fact
  const outcome = OUTCOMES[card.fact.id.split(".")[2]]
  const rows = [
    { label: factor?.with ?? "Z nawykiem", value: values.with },
    { label: factor?.without ?? "Bez nawyku", value: values.without },
  ]
  const max = Math.max(...rows.map((row) => parseValue(row.value)), 1)
  const period = values.window.charAt(0).toUpperCase() + values.window.slice(1)
  const Icon = factor?.icon

  const badge = factor && Icon && (
    <span className="flex w-fit items-center gap-1.5 rounded-full bg-chip px-3 py-1 text-sm font-medium text-chip-foreground">
      <Icon className="size-4" />
      {factor.name}
    </span>
  )

  return (
    <div className="flex flex-col gap-4">
      {title ? (
        <div className="flex items-center justify-between gap-2">
          <p className="font-medium text-muted-foreground">{title}</p>
          {badge}
        </div>
      ) : (
        badge
      )}
      <p className="text-xl font-semibold">{card.fact.text}</p>
      {outcome && <p className="text-muted-foreground">{outcome.long}</p>}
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
        {period} · {values.nights_with} i {values.nights_without} nocy
      </p>
      {showAlso && card.also.length > 0 && (
        <div className="flex flex-col gap-2 border-t pt-4">
          <p className="text-sm text-muted-foreground">Także</p>
          <ul className="flex list-disc flex-col gap-1 pl-5">
            {card.also.map((fact) => (
              <li key={fact.id}>{fact.text}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
