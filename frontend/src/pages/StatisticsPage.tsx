import { useEffect, useRef, useState, type ReactNode } from "react"
import { addDays, eachDayOfInterval, format } from "date-fns"
import { pl } from "date-fns/locale"
import { CalendarDays, Moon } from "lucide-react"
import type { DateRange } from "react-day-picker"
import { Link } from "react-router"
import { apiGetStatistics, type StatisticsResponse } from "@/api/statistics"
import { Segmented } from "@/components/Segmented"
import {
  DayScoreChart,
  SleepChart,
  type ChartDay,
} from "@/components/StatsCharts"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Card, CardContent } from "@/components/ui/card"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Skeleton } from "@/components/ui/skeleton"
import { toIsoDate } from "@/lib/dates"
import { formatScore } from "@/lib/format"

type Range = "7" | "30" | "90" | "custom"
type Period = { from: Date; to: Date }

const RANGES: { value: Range; label: ReactNode }[] = [
  { value: "7", label: "7 dni" },
  { value: "30", label: "30 dni" },
  { value: "90", label: "90 dni" },
  {
    value: "custom",
    label: (
      <>
        <span className="xl:hidden">Zakres</span>
        <span className="hidden xl:inline">Własny zakres</span>
      </>
    ),
  },
]

// Ostatnie `days` dni łącznie z dzisiejszym, liczone w czasie lokalnym
function lastDays(days: number): Period {
  const to = new Date()
  return { from: addDays(to, -(days - 1)), to }
}

// "3 lipca - 1 sierpnia 2026" (rok przy obu datach, gdy są różne)
function periodLabel({ from, to }: Period) {
  const sameYear = from.getFullYear() === to.getFullYear()
  const start = format(from, sameYear ? "d MMMM" : "d MMMM yyyy", {
    locale: pl,
  })
  return `${start} - ${format(to, "d MMMM yyyy", { locale: pl })}`
}

export default function StatisticsPage() {
  const [range, setRange] = useState<Range>("30")
  const [period, setPeriod] = useState<Period>(() => lastDays(30))
  const [data, setData] = useState<StatisticsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  // Własny zakres: okienko z kalendarzem i zakres zaznaczany przed „Pokaż”
  const [pickerOpen, setPickerOpen] = useState(false)
  const [draft, setDraft] = useState<DateRange | undefined>()
  // Spóźniona odpowiedź ze starego zakresu jest pomijana (jak w historii)
  const lastRequest = useRef(0)

  function load(next: Period) {
    const request = ++lastRequest.current
    apiGetStatistics(toIsoDate(next.from), toIsoDate(next.to))
      .then((result) => {
        if (request !== lastRequest.current) return
        setData(result)
        setError(null)
      })
      .catch((err) => {
        if (request === lastRequest.current)
          setError(err instanceof Error ? err.message : "Błąd")
      })
      .finally(() => {
        if (request === lastRequest.current) setLoading(false)
      })
  }

  // Pierwsze wczytanie: ostatnie 30 dni
  useEffect(() => {
    load(lastDays(30))
  }, [])

  function showPeriod(next: Period) {
    setPeriod(next)
    setLoading(true)
    load(next)
  }

  function changeRange(next: Range) {
    setRange(next)
    if (next === "custom") {
      // Pusty kalendarz: pierwsze kliknięcie to początek, drugie koniec zakresu
      setDraft(undefined)
      setPickerOpen(true)
    } else {
      showPeriod(lastDays(Number(next)))
    }
  }

  function applyDraft() {
    if (!draft?.from) return
    showPeriod({ from: draft.from, to: draft.to ?? draft.from })
    setPickerOpen(false)
  }

  return (
    <div className="flex flex-col gap-6 px-4 py-6 md:px-8 md:py-8">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <h1 className="text-3xl font-bold md:text-4xl">Statystyki</h1>
          <p className="text-muted-foreground">{periodLabel(period)}</p>
        </div>
        <div className="xl:w-[30rem]">
          <Segmented
            label="Okres statystyk"
            options={RANGES}
            value={range}
            onChange={changeRange}
          />
        </div>
      </div>

      {range === "custom" && (
        <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
          <PopoverTrigger className="flex h-11 w-full items-center justify-between rounded-3xl border border-input bg-muted px-3 text-left text-base md:h-9 md:text-sm xl:w-80 xl:self-end">
            {periodLabel(period)}
            <CalendarDays className="size-5 text-muted-foreground" />
          </PopoverTrigger>
          <PopoverContent
            align="end"
            className="flex w-auto flex-col gap-2 p-2"
          >
            <Calendar
              mode="range"
              locale={pl}
              selected={draft}
              onSelect={setDraft}
              defaultMonth={draft?.from ?? period.from}
              disabled={{ after: new Date() }}
            />
            <Button disabled={!draft?.from} onClick={applyDraft}>
              Pokaż
            </Button>
          </PopoverContent>
        </Popover>
      )}

      {loading ? (
        <Skeleton className="h-96 rounded-4xl" />
      ) : error ? (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      ) : (
        data && <Summary data={data} period={period} />
      )}
    </div>
  )
}

function Summary({
  data,
  period,
}: {
  data: StatisticsResponse
  period: Period
}) {
  const { summary } = data
  const nights = data.daily.filter((point) => point.sleep_duration !== null)

  if (data.daily.length === 0)
    return (
      <Card>
        <CardContent className="flex flex-col items-start gap-3">
          <p className="text-muted-foreground">
            W tym okresie nie ma żadnych wpisów.
          </p>
          <Button nativeButton={false} render={<Link to="/morning" />}>
            Wypełnij raport poranny
          </Button>
        </CardContent>
      </Card>
    )

  // Każdy dzień okresu, także bez wpisu, żeby przerwy były widoczne na wykresie
  const byDate = new Map(data.daily.map((point) => [point.date, point]))
  const days: ChartDay[] = eachDayOfInterval({
    start: period.from,
    end: period.to,
  }).map((day) => {
    const point = byDate.get(toIsoDate(day))
    return {
      date: toIsoDate(day),
      sleep: point?.sleep_duration ?? null,
      score: point?.day_score ?? null,
    }
  })

  const averageMinutes =
    summary.average_sleep_duration !== null
      ? Math.round(summary.average_sleep_duration * 60)
      : null
  const unit = "text-2xl font-medium text-hero-muted"

  return (
    <>
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-[1.3fr_repeat(4,1fr)]">
        <div className="col-span-2 flex flex-col gap-2 rounded-3xl bg-hero p-5 text-hero-foreground xl:col-span-1">
          <p className="flex items-center gap-2 font-medium text-hero-muted">
            <Moon className="size-5 text-amber" />
            Średni sen
          </p>
          <p className="text-5xl font-bold text-amber">
            {averageMinutes === null ? (
              "-"
            ) : (
              <>
                {Math.floor(averageMinutes / 60)}
                <span className={unit}> h </span>
                {averageMinutes % 60}
                <span className={unit}> min</span>
              </>
            )}
          </p>
          <p className="text-hero-muted">z {nights.length} nocy</p>
        </div>
        <AverageTile
          label="Jakość snu"
          value={summary.average_sleep_quality}
          outOf={10}
        />
        <AverageTile
          label="Energia rano"
          value={summary.average_morning_energy}
          outOf={10}
        />
        <AverageTile
          label="Wybudzenia"
          value={summary.average_night_awakenings}
        />
        <AverageTile
          label="Ocena dnia"
          value={summary.average_day_rating}
          outOf={10}
        />
      </div>

      <Card>
        <CardContent className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <p className="font-medium text-muted-foreground">Długość snu</p>
            <p className="text-sm text-muted-foreground">
              każdy słupek to jedna noc
            </p>
          </div>
          <SleepChart days={days} />
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <p className="font-medium text-muted-foreground">DayScore</p>
            <p className="text-right text-sm text-muted-foreground">
              <span className="hidden md:inline">
                jakość, energia i ocena dnia w jednej liczbie ·{" "}
              </span>
              dni bez oceny dnia pominięte
            </p>
          </div>
          <DayScoreChart days={days} />
        </CardContent>
      </Card>
    </>
  )
}

// Kafelek ze średnią z okresu, np. „Jakość snu 5,1 / 10 średnio”
function AverageTile({
  label,
  value,
  outOf,
}: {
  label: string
  value: number | null
  outOf?: number
}) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-1">
        <p className="text-muted-foreground">{label}</p>
        <p className="text-3xl font-semibold">
          {value !== null ? formatScore(value) : "-"}
          {outOf && value !== null && (
            <span className="text-sm font-normal text-muted-foreground">
              {" "}
              / {outOf}
            </span>
          )}
        </p>
        <p className="text-sm text-muted-foreground">średnio</p>
      </CardContent>
    </Card>
  )
}
