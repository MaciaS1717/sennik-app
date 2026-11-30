import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { fromIsoDate, longDayLabel } from "@/lib/dates"
import { formatMinutes, formatScore } from "@/lib/format"

// Jeden dzień okresu. Dni bez wpisu też są na osi (sen i DayScore = null),
// dzięki temu przerwy w raportach widać jako puste miejsca.
export type ChartDay = {
  date: string // "2026-08-01"
  sleep: number | null // godziny
  score: number | null // DayScore
}

// Kolory z motywu (--chart-1, --chart-2), jasne i ciemne
const config = {
  sleep: { label: "Sen", color: "var(--chart-2)" },
  score: { label: "DayScore", color: "var(--chart-1)" },
} satisfies ChartConfig

// "2026-08-01" → "1.08"
function dayMonth(iso: string) {
  const date = fromIsoDate(iso)
  return `${date.getDate()}.${String(date.getMonth() + 1).padStart(2, "0")}`
}

// Kilka podpisów na osi zamiast wszystkich dni: co `step` dni od końca,
// tak żeby ostatni dzień zawsze miał podpis
function axisTicks(days: ChartDay[]) {
  const step = Math.max(1, Math.ceil(days.length / 5))
  return days
    .filter((_, index) => (days.length - 1 - index) % step === 0)
    .map((day) => day.date)
}

// Wspólna oś dni dla obu wykresów
function DaysAxis({ days }: { days: ChartDay[] }) {
  return (
    <XAxis
      dataKey="date"
      ticks={axisTicks(days)}
      tickFormatter={dayMonth}
      tickLine={false}
      axisLine={false}
      tickMargin={8}
    />
  )
}

// Słupki długości snu; najnowsza noc w ciemniejszym kolorze,
// przerywana linia na 7 h (zalecane minimum dla dorosłych)
export function SleepChart({ days }: { days: ChartDay[] }) {
  const lastNight = days.filter((day) => day.sleep !== null).at(-1)?.date

  return (
    <ChartContainer config={config} className="aspect-auto h-56 w-full">
      <BarChart data={days} margin={{ top: 16, left: 28, right: 0 }}>
        <DaysAxis days={days} />
        <YAxis hide domain={[0, (max: number) => Math.max(max, 7) * 1.1]} />
        <ChartTooltip
          cursor={false}
          content={
            <ChartTooltipContent
              labelFormatter={(_, payload) =>
                longDayLabel(fromIsoDate(payload[0]?.payload.date))
              }
              formatter={(value) => (
                <span className="font-medium">
                  Sen {formatMinutes(Math.round(Number(value) * 60))}
                </span>
              )}
            />
          }
        />
        <ReferenceLine
          y={7}
          stroke="var(--muted-foreground)"
          strokeDasharray="4 4"
          label={{
            value: "7 h",
            position: "left",
            fill: "var(--muted-foreground)",
            fontSize: 12,
          }}
        />
        <Bar dataKey="sleep" radius={[4, 4, 0, 0]}>
          {days.map((day) => (
            <Cell
              key={day.date}
              fill={
                day.date === lastNight
                  ? "var(--color-score)"
                  : "var(--color-sleep)"
              }
            />
          ))}
        </Bar>
      </BarChart>
    </ChartContainer>
  )
}

// Linia DayScore; dni bez wyniku są pomijane, linia łączy sąsiednie punkty
export function DayScoreChart({ days }: { days: ChartDay[] }) {
  return (
    <ChartContainer config={config} className="aspect-auto h-56 w-full">
      <LineChart data={days} margin={{ top: 8, left: 0, right: 8 }}>
        <CartesianGrid vertical={false} />
        <DaysAxis days={days} />
        <YAxis
          width={28}
          tickLine={false}
          axisLine={false}
          allowDecimals={false}
          domain={[
            (min: number) => Math.floor(min),
            (max: number) => Math.ceil(max),
          ]}
        />
        <ChartTooltip
          content={
            <ChartTooltipContent
              labelFormatter={(_, payload) =>
                longDayLabel(fromIsoDate(payload[0]?.payload.date))
              }
              formatter={(value) => (
                <span className="font-medium">
                  DayScore {formatScore(Number(value))}
                </span>
              )}
            />
          }
        />
        <Line
          dataKey="score"
          stroke="var(--color-score)"
          strokeWidth={2}
          dot={{ r: 3, fill: "var(--color-score)" }}
          connectNulls
        />
      </LineChart>
    </ChartContainer>
  )
}
