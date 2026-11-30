import { MoonStar } from "lucide-react"
import { Link } from "react-router"
import type { SleepPlan } from "@/api/recommendations"
import { formatMinutes, shortTime } from "@/lib/format"
import { cn } from "@/lib/utils"

// Ciemna karta z podpowiedzią kalkulatora snu na dziś:
// pora zaśnięcia, położenia się i pobudki. `note` = zdanie z backendu,
// skąd wzięła się pora (na panelu; w raporcie wieczornym bez niego).
export function TonightCard({
  plan,
  note,
  className,
}: {
  plan: SleepPlan
  note?: string
  className?: string
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 rounded-3xl bg-hero p-5 text-hero-foreground",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="flex items-center gap-2 font-medium text-hero-muted">
          <MoonStar className="size-5 text-amber" />
          Dziś wieczorem
        </span>
        <span className="text-hero-muted">z kalkulatora snu</span>
      </div>
      <p className="flex items-baseline gap-2">
        <span className="text-4xl font-bold text-amber">
          {shortTime(plan.onset)}
        </span>
        <span className="text-hero-muted">zaśnięcie</span>
      </p>
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-2xl bg-hero-tile px-3 py-2">
          <p className="text-sm text-hero-muted">Połóż się</p>
          <p className="text-lg font-semibold">ok. {shortTime(plan.bedtime)}</p>
        </div>
        <div className="rounded-2xl bg-hero-tile px-3 py-2">
          <p className="text-sm text-hero-muted">Pobudka</p>
          <p className="text-lg font-semibold">{shortTime(plan.wake)}</p>
        </div>
      </div>
      {note && (
        <p className="text-hero-muted">
          {formatMinutes(plan.option.duration)} snu. {note}
        </p>
      )}
      <Link
        to="/recommendations/calculator"
        className="font-semibold text-amber hover:underline"
      >
        Otwórz kalkulator
      </Link>
    </div>
  )
}
