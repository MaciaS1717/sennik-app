import { useState, type ReactNode } from "react"
import { addDays } from "date-fns"
import { Circle, CircleCheck, Lightbulb, MoonStar } from "lucide-react"
import { Link } from "react-router"
import { apiGetDailyLogsHistory, type DailyLogRead } from "@/api/log"
import {
  apiGetBestSleepWindow,
  apiGetInsights,
  type Insights,
  type SleepWindow,
} from "@/api/recommendations"
import { useAuth } from "@/auth/AuthContext"
import { InsightCard } from "@/components/InsightCard"
import { NightBars } from "@/components/NightBars"
import { StatTile } from "@/components/StatTile"
import { TonightCard } from "@/components/TonightCard"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { useApi } from "@/hooks/useApi"
import { fromIsoDate, longDayLabel, nightLabel, toIsoDate } from "@/lib/dates"
import { formatMinutes, formatScore, nightsLabel } from "@/lib/format"
import { cn } from "@/lib/utils"

// Ostatnie wpisy: 14, żeby znaleźć 7 nocy, nawet gdy w niektórych dniach
// zapisano tylko raport wieczorny
const loadRecentLogs = () => apiGetDailyLogsHistory(true, 14)

// Od tylu nocy z raportem backend pokazuje osobiste wnioski (START_NIGHTS)
const START_NIGHTS = 7

// Każda karta ładuje się osobno: wolniejsze wnioski nie wstrzymują reszty.
// Kolejność kart: na telefonie z `order-*`, na dużym ekranie siatka 12 kolumn.
export default function HomePage() {
  const { user } = useAuth()
  const [now] = useState(() => new Date())
  const logs = useApi(loadRecentLogs)
  const insights = useApi(apiGetInsights)
  const sleepWindow = useApi(apiGetBestSleepWindow)

  const rows = logs.data ?? []
  const todayRow = rows.find((row) => row.date === toIsoDate(now))
  const yesterdayRow = rows.find(
    (row) => row.date === toIsoDate(addDays(now, -1)),
  )
  const greeting =
    now.getHours() >= 5 && now.getHours() < 18 ? "Dzień dobry" : "Dobry wieczór"

  return (
    <div className="flex flex-col gap-6 px-4 py-6 md:px-8 md:py-8">
      <div>
        <h1 className="text-3xl font-bold md:text-4xl">{longDayLabel(now)}</h1>
        <p className="text-muted-foreground">
          {greeting}, {user?.name}
        </p>
      </div>

      <div className="flex flex-col gap-4 xl:grid xl:grid-cols-12 xl:gap-6">
        <Card className="order-3 xl:order-none xl:col-span-5">
          <CardContent className="flex flex-col gap-4">
            {logs.loading ? (
              <Skeleton className="h-56" />
            ) : (
              <LastNight row={todayRow} />
            )}
          </CardContent>
        </Card>

        <Card className="order-4 xl:order-none xl:col-span-7">
          <CardContent className="flex flex-col gap-4">
            {logs.loading ? (
              <Skeleton className="h-56" />
            ) : (
              <RecentNights rows={rows} />
            )}
          </CardContent>
        </Card>

        <Card className="order-1 xl:order-none xl:col-span-4">
          <CardContent className="flex flex-col gap-4">
            {logs.loading ? (
              <Skeleton className="h-56" />
            ) : (
              <TodayReports today={todayRow} yesterday={yesterdayRow} />
            )}
          </CardContent>
        </Card>

        <Card className="order-5 xl:order-none xl:col-span-4">
          <CardContent className="flex flex-col gap-4">
            {insights.loading ? (
              <Skeleton className="h-56" />
            ) : insights.data ? (
              <InsightsTeaser insights={insights.data} />
            ) : (
              <p className="text-muted-foreground">
                Nie udało się wczytać wniosków.
              </p>
            )}
          </CardContent>
        </Card>

        <Tonight
          loading={sleepWindow.loading}
          sleepWindow={sleepWindow.data}
          className="order-2 xl:order-none xl:col-span-4"
        />
      </div>
    </div>
  )
}

function CardTitle({ children }: { children: ReactNode }) {
  return <p className="font-medium text-muted-foreground">{children}</p>
}

// Szare zdanie z przyciskiem, gdy karta nie ma jeszcze danych
function EmptyNote({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-start gap-3">
      <p className="text-muted-foreground">{text}</p>
      <Button
        variant="outline"
        nativeButton={false}
        render={<Link to="/morning" />}
      >
        Wypełnij raport poranny
      </Button>
    </div>
  )
}

function LastNight({ row }: { row?: DailyLogRead }) {
  if (!row || row.sleep_duration === null || !row.sleep_start || !row.sleep_end)
    return (
      <>
        <CardTitle>Ostatnia noc</CardTitle>
        <EmptyNote text="Nie ma jeszcze raportu z ostatniej nocy." />
      </>
    )

  const minutes = Math.round(row.sleep_duration * 60)
  const unit = "text-3xl font-medium text-muted-foreground"

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <CardTitle>Ostatnia noc</CardTitle>
        <p className="text-sm text-muted-foreground">
          {nightLabel(fromIsoDate(row.date))}
        </p>
      </div>
      <p className="text-6xl font-bold">
        {Math.floor(minutes / 60)}
        <span className={unit}> h </span>
        {minutes % 60}
        <span className={unit}> min</span>
      </p>
      {/* "2026-08-01T00:11:00" → "00:11" */}
      <p className="text-muted-foreground">
        W łóżku {row.sleep_start.slice(11, 16)} - {row.sleep_end.slice(11, 16)}
      </p>
      <div className="grid grid-cols-3 gap-2 md:gap-3">
        <StatTile label="Jakość" value={row.sleep_quality ?? "-"} outOf={10} />
        <StatTile
          label="Energia"
          value={row.morning_energy ?? "-"}
          outOf={10}
        />
        <StatTile label="Wybudzenia" value={row.night_awakenings ?? "-"} />
      </div>
    </>
  )
}

function RecentNights({ rows }: { rows: DailyLogRead[] }) {
  // Wiersze przychodzą od najnowszego; bierzemy 7 nocy i odwracamy kolejność
  const nights = rows
    .filter((row) => row.sleep_duration !== null)
    .slice(0, 7)
    .reverse()
    .map((row) => ({
      date: fromIsoDate(row.date),
      minutes: Math.round((row.sleep_duration ?? 0) * 60),
    }))

  if (nights.length === 0)
    return (
      <>
        <CardTitle>Ostatnie noce</CardTitle>
        <EmptyNote text="Tu pojawią się Twoje noce, gdy zapiszesz pierwszy raport poranny." />
      </>
    )

  const average = Math.round(
    nights.reduce((sum, night) => sum + night.minutes, 0) / nights.length,
  )
  const full = nights.length === 7

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <CardTitle>{full ? "Ostatnie 7 nocy" : "Twoje noce"}</CardTitle>
        <p className="text-sm text-muted-foreground">
          {!full && `${nightsLabel(nights.length)} · `}średnio{" "}
          {formatMinutes(average)}
        </p>
      </div>
      <NightBars nights={nights} />
    </>
  )
}

function ReportRow({
  done,
  title,
  to,
}: {
  done: boolean
  title: string
  to: string
}) {
  const Icon = done ? CircleCheck : Circle
  return (
    // Cały wiersz jest linkiem: kliknięcie w nazwę raportu otwiera formularz
    <Link
      to={to}
      className="-mx-2 flex items-center gap-3 rounded-2xl px-2 py-1 hover:bg-muted"
    >
      <Icon
        className={cn(
          "size-6 shrink-0",
          done ? "text-primary" : "text-muted-foreground",
        )}
      />
      <div className="flex-1">
        <p className="text-lg">{title}</p>
        <p className="text-sm text-muted-foreground">
          {done ? "Zapisany" : "Czeka na wypełnienie"}
        </p>
      </div>
      <span className="font-medium text-primary">
        {done ? "Edytuj" : "Wypełnij"}
      </span>
    </Link>
  )
}

// Od 17:00 przycisk proponuje najpierw raport wieczorny
const EVENING_FROM_HOUR = 17
const MORNING = { to: "/morning", label: "Wypełnij raport poranny" }
const EVENING = { to: "/evening", label: "Wypełnij raport wieczorny" }

function TodayReports({
  today,
  yesterday,
}: {
  today?: DailyLogRead
  yesterday?: DailyLogRead
}) {
  // Raport poranny zapisuje noc do dzisiejszego wiersza, wieczorny - ocenę dnia
  const morningDone = !!today?.sleep_start
  const eveningDone = today?.day_rating != null
  const isEvening = new Date().getHours() >= EVENING_FROM_HOUR
  const next =
    isEvening && !eveningDone
      ? EVENING
      : !morningDone
        ? MORNING
        : !eveningDone
          ? EVENING
          : null

  return (
    <>
      <CardTitle>Dzisiejsze raporty</CardTitle>
      <ReportRow done={morningDone} title="Raport poranny" to="/morning" />
      <ReportRow done={eveningDone} title="Raport wieczorny" to="/evening" />
      {next && (
        // nativeButton={false}: przycisk jest linkiem, nie elementem <button>
        <Button
          className="h-11 text-base"
          nativeButton={false}
          render={<Link to={next.to} />}
        >
          {next.label}
        </Button>
      )}
      <Separator />
      <div className="flex items-center justify-between">
        <p className="text-muted-foreground">DayScore wczoraj</p>
        <p className="text-2xl font-semibold">
          {yesterday?.day_score != null
            ? formatScore(yesterday.day_score)
            : "-"}
          <span className="text-sm font-normal text-muted-foreground">
            {" "}
            / 10
          </span>
        </p>
      </div>
    </>
  )
}

function InsightsTeaser({ insights }: { insights: Insights }) {
  // Nowe konto: postęp do pierwszych osobistych wniosków
  if (insights.level === "start") {
    const nights = Math.min(insights.nights, START_NIGHTS)
    return (
      <>
        <p className="flex items-center gap-2 font-medium text-muted-foreground">
          <Lightbulb className="size-5" />
          Wnioski
        </p>
        <p className="text-3xl font-bold">
          {nights} z {START_NIGHTS} nocy
        </p>
        <div className="h-2.5 rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary"
            style={{ width: `${(nights / START_NIGHTS) * 100}%` }}
          />
        </div>
        <p className="text-muted-foreground">
          Po {START_NIGHTS} nocach z raportami zaczniemy porównywać noce po
          wieczorach z nawykiem (kawa, alkohol, ekrany, stres) z pozostałymi.
          Wyraźne zależności zwykle widać po ok. 3 tygodniach.
        </p>
      </>
    )
  }

  const link = (
    <Link
      to="/recommendations"
      className="font-medium text-primary hover:underline"
    >
      Wszystkie wnioski
    </Link>
  )

  if (insights.cards.length === 0)
    return (
      <>
        <CardTitle>Z Twoich danych</CardTitle>
        <p className="text-muted-foreground">
          Na razie nie widać wyraźnych zależności między nawykami a snem.
          Kolejne raporty pomogą je znaleźć.
        </p>
        {link}
      </>
    )

  return (
    <>
      <InsightCard card={insights.cards[0]} title="Z Twoich danych" />
      {link}
    </>
  )
}

function Tonight({
  loading,
  sleepWindow,
  className,
}: {
  loading: boolean
  sleepWindow: SleepWindow | null
  className: string
}) {
  if (loading) return <Skeleton className={cn("h-72 rounded-3xl", className)} />

  const plan = sleepWindow?.plans[0]
  if (plan)
    return (
      <TonightCard
        plan={plan}
        note={sleepWindow.notes.at(-1)}
        className={className}
      />
    )

  // Za mało nocy, żeby wskazać porę: zachęta do kalkulatora z własną godziną
  return (
    <div
      className={cn(
        "flex flex-col gap-4 rounded-3xl bg-hero p-5 text-hero-foreground",
        className,
      )}
    >
      <p className="flex items-center gap-2 font-medium text-hero-muted">
        <MoonStar className="size-5 text-amber" />
        Kalkulator snu
      </p>
      <p className="text-hero-muted">
        Najlepszą porę snu podpowiemy, gdy zbierzemy więcej nocy z raportami. Na
        razie podaj, o której chcesz wstać, a policzymy porę snu.
      </p>
      <Link
        to="/recommendations/calculator"
        className="font-semibold text-amber hover:underline"
      >
        Ustaw pobudkę
      </Link>
    </div>
  )
}
