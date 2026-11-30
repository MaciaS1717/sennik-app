import { shortDayName } from "@/lib/dates"
import { formatMinutes } from "@/lib/format"
import { cn } from "@/lib/utils"

// Zalecane minimum dla dorosłych; ta sama wartość co RECOMMENDED_MIN
// w backend/services/recommendations/sleep_window.py
const RECOMMENDED_MIN = 7 * 60

// Słupki długości snu, od najstarszej nocy do najnowszej.
// Najnowsza noc jest ciemniejsza i ma podpisaną długość.
export function NightBars({
  nights,
}: {
  nights: { date: Date; minutes: number }[]
}) {
  // Skala: najdłuższa noc (albo 7 h) z zapasem na podpis nad słupkiem
  const top =
    Math.max(RECOMMENDED_MIN, ...nights.map((night) => night.minutes)) * 1.15
  const percent = (minutes: number) => `${(minutes / top) * 100}%`
  const last = nights.length - 1

  return (
    <div className="flex flex-col gap-2">
      <div className="relative h-44">
        {/* Przerywana linia 7 h przez całą szerokość */}
        <div
          className="absolute inset-x-0 border-t border-dashed border-muted-foreground/60"
          style={{ bottom: percent(RECOMMENDED_MIN) }}
        >
          <span className="absolute -top-6 left-0 text-sm text-muted-foreground">
            7 h
          </span>
        </div>
        <div className="flex h-full items-end gap-2 pl-8 md:gap-3">
          {nights.map((night, index) => (
            <div
              key={night.date.toISOString()}
              className={cn(
                "relative flex-1 rounded-t-md",
                index === last ? "bg-chart-1" : "bg-chart-2",
              )}
              style={{ height: percent(night.minutes) }}
            >
              {index === last && (
                <span className="absolute -top-6 right-0 text-sm font-semibold whitespace-nowrap">
                  {formatMinutes(night.minutes)}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
      {/* Podpisy pod słupkami: na telefonie sam dzień, na komputerze też data */}
      <div className="flex gap-2 pl-8 text-center text-sm text-muted-foreground md:gap-3">
        {nights.map((night, index) => (
          <span
            key={night.date.toISOString()}
            className={cn(
              "flex-1 whitespace-nowrap",
              index === last && "font-semibold text-foreground",
            )}
          >
            {shortDayName(night.date)}
            <span className="hidden xl:inline">
              {" "}
              {night.date.getDate()}.
              {String(night.date.getMonth() + 1).padStart(2, "0")}
            </span>
          </span>
        ))}
      </div>
    </div>
  )
}
