import { useEffect, useRef, useState } from "react"
import { format } from "date-fns"
import { pl } from "date-fns/locale"
import {
  Activity,
  Coffee,
  Monitor,
  Sofa,
  Wine,
  type LucideIcon,
} from "lucide-react"
import { Link, useNavigate } from "react-router"
import { apiGetDailyLogsHistory, type DailyLogRead } from "@/api/log"
import { Segmented } from "@/components/Segmented"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { fromIsoDate, shortDayName, toIsoDate } from "@/lib/dates"
import { formatMinutes, formatScore } from "@/lib/format"

type Range = "14" | "30" | "all"

const RANGES: { value: Range; label: string }[] = [
  { value: "14", label: "14 dni" },
  { value: "30", label: "30 dni" },
  { value: "all", label: "Wszystko" },
]

// „Wszystko” wczytujemy porcjami, bo historia może mieć setki wpisów
const PAGE_SIZE = 50
const LIMITS: Record<Range, number> = { "14": 14, "30": 30, all: PAGE_SIZE }

// Próg wysokiego stresu taki sam jak w rekomendacjach (stress_high = 7 lub więcej)
const HIGH_STRESS = 7

export default function HistoryPage() {
  const [range, setRange] = useState<Range>("14")
  const [rows, setRows] = useState<DailyLogRead[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Numer ostatniego zapytania: przy szybkim przełączaniu filtra
  // spóźniona odpowiedź ze starego zakresu jest pomijana
  const lastRequest = useRef(0)

  function load(nextRange: Range, offset: number) {
    const request = ++lastRequest.current
    return apiGetDailyLogsHistory(true, LIMITS[nextRange], offset)
      .then((page) => {
        if (request !== lastRequest.current) return
        setRows((current) => (offset === 0 ? page : [...current, ...page]))
        // Pełna porcja w „Wszystko” = mogą być kolejne wpisy
        setHasMore(nextRange === "all" && page.length === PAGE_SIZE)
        setError(null)
      })
      .catch((err) => {
        if (request === lastRequest.current)
          setError(err instanceof Error ? err.message : "Błąd")
      })
      .finally(() => {
        if (request !== lastRequest.current) return
        setLoading(false)
        setLoadingMore(false)
      })
  }

  // Pierwsze wczytanie po wejściu na stronę
  useEffect(() => {
    load("14", 0)
  }, [])

  function changeRange(nextRange: Range) {
    setRange(nextRange)
    setLoading(true)
    load(nextRange, 0)
  }

  function showMore() {
    setLoadingMore(true)
    load(range, rows.length)
  }

  return (
    <div className="flex flex-col gap-6 px-4 py-6 md:px-8 md:py-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-3xl font-bold md:text-4xl">Historia</h1>
          <p className="text-muted-foreground">Twoje wpisy, od najnowszego</p>
        </div>
        <div className="lg:w-80">
          <Segmented
            label="Zakres historii"
            options={RANGES}
            value={range}
            onChange={changeRange}
          />
        </div>
      </div>

      {loading ? (
        <Skeleton className="h-96 rounded-4xl" />
      ) : error ? (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      ) : rows.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-start gap-3">
            <p className="text-muted-foreground">
              Nie ma jeszcze żadnych wpisów.
            </p>
            <Button nativeButton={false} render={<Link to="/morning" />}>
              Wypełnij raport poranny
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Telefon: karty */}
          <div className="flex flex-col gap-3 md:hidden">
            {rows.map((row) => (
              <EntryCard key={row.id} row={row} />
            ))}
          </div>
          {/* Komputer: tabela */}
          <Card className="hidden md:flex">
            <CardContent>
              <EntryTable rows={rows} />
            </CardContent>
          </Card>
          <p className="text-sm text-muted-foreground">
            „Wieczór przed” = stres i nawyki z poprzedniego wieczoru, które
            wpływają na tę noc.
          </p>
          {hasMore && (
            <Button
              variant="outline"
              className="self-center"
              disabled={loadingMore}
              onClick={showMore}
            >
              {loadingMore ? "Wczytywanie…" : "Pokaż więcej"}
            </Button>
          )}
        </>
      )}
    </div>
  )
}

// --- Pomocnicze napisy dla jednego wpisu ---

function isToday(row: DailyLogRead) {
  return row.date === toIsoDate(new Date())
}

// Sen w minutach (backend zapisuje go w godzinach)
function sleepMinutes(row: DailyLogRead) {
  return row.sleep_duration === null
    ? null
    : Math.round(row.sleep_duration * 60)
}

// "00:11-08:26" z pełnych dat położenia się i pobudki
function bedTimes(row: DailyLogRead) {
  if (!row.sleep_start || !row.sleep_end) return null
  return `${row.sleep_start.slice(11, 16)}-${row.sleep_end.slice(11, 16)}`
}

// "1.08"
function dayMonth(date: Date) {
  return `${date.getDate()}.${String(date.getMonth() + 1).padStart(2, "0")}`
}

// Ocena dnia: dzisiejsza może jeszcze „czekać” na raport wieczorny
function dayRatingText(row: DailyLogRead) {
  if (row.day_rating !== null) return String(row.day_rating)
  return isToday(row) ? "czeka" : "-"
}

// Znaczniki „wieczoru przed”: tylko nawyki, które wystąpiły.
// Wieczór był zapisany, gdy jest stres, ekrany albo drzemka (kawa i alkohol
// mogą być puste także w starszych danych).
function habitChips(row: DailyLogRead) {
  const reported =
    row.stress_level !== null ||
    row.screens_last_hour !== null ||
    row.nap_type !== null
  const chips: { icon: LucideIcon; label: string }[] = []
  if (row.coffee_last_6h) chips.push({ icon: Coffee, label: "kawa" })
  if (row.alcohol_last_4h) chips.push({ icon: Wine, label: "alkohol" })
  if (row.screens_last_hour === "high")
    chips.push({ icon: Monitor, label: "ekrany" })
  if (row.nap_type === "long")
    chips.push({ icon: Sofa, label: "długa drzemka" })
  if (row.stress_level !== null && row.stress_level >= HIGH_STRESS)
    chips.push({ icon: Activity, label: `stres ${row.stress_level}` })
  return { reported, chips }
}

function HabitChips({ row }: { row: DailyLogRead }) {
  const { reported, chips } = habitChips(row)
  if (!reported)
    return (
      <span className="text-muted-foreground">brak raportu wieczornego</span>
    )
  if (chips.length === 0)
    return <span className="text-muted-foreground">bez nawyków</span>
  return (
    <div className="flex flex-wrap gap-2">
      {chips.map(({ icon: Icon, label }) => (
        <span
          key={label}
          className="flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-sm"
        >
          <Icon className="size-4 text-muted-foreground" />
          {label}
        </span>
      ))}
    </div>
  )
}

function TodayBadge() {
  return (
    <span className="rounded-full bg-chip px-2.5 py-0.5 text-sm text-chip-foreground">
      dziś
    </span>
  )
}

// --- Telefon: karta wpisu (cała karta prowadzi do edycji) ---

function EntryCard({ row }: { row: DailyLogRead }) {
  const date = fromIsoDate(row.date)
  const minutes = sleepMinutes(row)
  const times = bedTimes(row)
  const weekday = format(date, "EEEE", { locale: pl })

  return (
    <Link to={`/history/${row.id}`} className="block">
      <Card className="transition-colors active:bg-accent">
        <CardContent className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-2 font-medium">
              {weekday.charAt(0).toUpperCase() + weekday.slice(1)},{" "}
              {dayMonth(date)}
              {isToday(row) && <TodayBadge />}
            </p>
            {row.day_score !== null ? (
              <p className="text-muted-foreground">
                DayScore{" "}
                <span className="text-lg font-semibold text-foreground">
                  {formatScore(row.day_score)}
                </span>
              </p>
            ) : (
              isToday(row) && (
                <p className="text-sm text-muted-foreground">
                  ocena dnia czeka
                </p>
              )
            )}
          </div>
          {minutes !== null ? (
            <>
              <p className="flex items-baseline gap-2">
                <span className="text-2xl font-bold">
                  {formatMinutes(minutes)}
                </span>
                <span className="text-sm text-muted-foreground">{times}</span>
              </p>
              <p className="text-sm text-muted-foreground">
                Jakość {row.sleep_quality ?? "-"} · Energia{" "}
                {row.morning_energy ?? "-"} · Wybudzenia{" "}
                {row.night_awakenings ?? "-"}
              </p>
            </>
          ) : (
            <p className="text-muted-foreground">brak raportu porannego</p>
          )}
          <div className="pt-1">
            <HabitChips row={row} />
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}

// --- Komputer: tabela ---

const HEADERS = [
  "Data",
  "Sen",
  "W łóżku",
  "Jakość",
  "Energia",
  "Wybudz.",
  "Ocena dnia",
  "DayScore",
  "Wieczór przed",
]

function EntryTable({ rows }: { rows: DailyLogRead[] }) {
  const navigate = useNavigate()
  const cell = "px-2 py-4"

  return (
    // Na węższych ekranach tabelę można przewinąć w bok
    <div className="overflow-x-auto">
      <table className="w-full text-left">
        <thead>
          <tr className="border-b text-sm text-muted-foreground">
            {HEADERS.map((header) => (
              <th
                key={header}
                className="px-2 pb-3 font-medium whitespace-nowrap"
              >
                {header}
              </th>
            ))}
            <th>
              <span className="sr-only">Edycja</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const date = fromIsoDate(row.date)
            const minutes = sleepMinutes(row)
            return (
              <tr
                key={row.id}
                onClick={() => navigate(`/history/${row.id}`)}
                className="cursor-pointer border-b last:border-0 hover:bg-muted/50"
              >
                <td className={`${cell} whitespace-nowrap`}>
                  <span className="flex items-center gap-2 font-medium">
                    {shortDayName(date)} {dayMonth(date)}
                    {isToday(row) && <TodayBadge />}
                  </span>
                </td>
                <td className={`${cell} font-medium whitespace-nowrap`}>
                  {minutes !== null ? formatMinutes(minutes) : "-"}
                </td>
                <td
                  className={`${cell} whitespace-nowrap text-muted-foreground`}
                >
                  {bedTimes(row) ?? "-"}
                </td>
                <td className={cell}>{row.sleep_quality ?? "-"}</td>
                <td className={cell}>{row.morning_energy ?? "-"}</td>
                <td className={cell}>{row.night_awakenings ?? "-"}</td>
                <td
                  className={
                    row.day_rating === null
                      ? `${cell} text-muted-foreground`
                      : cell
                  }
                >
                  {dayRatingText(row)}
                </td>
                <td className={`${cell} font-semibold`}>
                  {row.day_score !== null ? formatScore(row.day_score) : "-"}
                </td>
                <td className={`${cell} min-w-60`}>
                  <HabitChips row={row} />
                </td>
                <td className={`${cell} text-right`}>
                  <Link
                    to={`/history/${row.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="font-medium text-primary hover:underline"
                  >
                    Edytuj
                  </Link>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
