import { useState } from "react"
import { BookOpen, Lightbulb } from "lucide-react"
import {
  apiGetHabitsTable,
  type Guideline,
  type HabitCell,
  type HabitRow,
  type Insights,
} from "@/api/recommendations"
import { InsightCard } from "@/components/InsightCard"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useApi } from "@/hooks/useApi"
import { FACTORS, OUTCOMES } from "@/lib/factors"
import { useInsights } from "./context"

const loadHabits = () => apiGetHabitsTable()

// Zakładka „Wnioski”: najważniejsze wnioski, tabela wpływu nawyków i zalecenia
export default function InsightsPage() {
  const insights = useInsights()
  const habits = useApi(loadHabits)

  if (insights.loading) return <Skeleton className="h-96 rounded-4xl" />
  if (!insights.data)
    return (
      <p role="alert" className="text-destructive">
        {insights.error ?? "Nie udało się wczytać wniosków."}
      </p>
    )

  return (
    <>
      <TopFindings insights={insights.data} />

      <Card>
        <CardContent className="flex flex-col gap-4">
          <p className="font-medium text-muted-foreground">
            Wpływ nawyków na sen i dzień
          </p>
          {habits.loading ? (
            <Skeleton className="h-72" />
          ) : habits.data ? (
            <>
              <HabitsTable rows={habits.data.rows} />
              <HabitsList rows={habits.data.rows} />
            </>
          ) : (
            <p className="text-muted-foreground">
              Nie udało się wczytać tabeli.
            </p>
          )}
        </CardContent>
      </Card>

      <Guidelines guidelines={insights.data.guidelines} />
    </>
  )
}

// Nagłówek sekcji: tytuł z lewej, szary dopisek z prawej
function SectionHeader({ title, note }: { title: string; note?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <h2 className="font-medium text-muted-foreground">{title}</h2>
      {note && (
        <p className="hidden text-right text-sm text-muted-foreground md:block">
          {note}
        </p>
      )}
    </div>
  )
}

function TopFindings({ insights }: { insights: Insights }) {
  // Nowe konto: zamiast wniosków częstość nawyków i informacja, kiedy będą wnioski
  if (insights.level === "start")
    return (
      <section className="flex flex-col gap-3">
        <SectionHeader title="Najważniejsze wnioski" />
        <Card>
          <CardContent className="flex flex-col gap-3">
            <p className="flex items-center gap-2 font-medium">
              <Lightbulb className="size-5 text-primary" />
              Wnioski pojawią się po 7 nocach z raportami
            </p>
            {insights.note && (
              <p className="text-muted-foreground">{insights.note}</p>
            )}
            {insights.facts.length > 0 && (
              <ul className="flex list-disc flex-col gap-1 pl-5">
                {insights.facts.map((fact) => (
                  <li key={fact.id}>{fact.text}</li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </section>
    )

  return (
    <section className="flex flex-col gap-3">
      <SectionHeader
        title="Najważniejsze wnioski"
        note="najwyżej 3, od najsilniejszego"
      />
      {insights.cards.length === 0 ? (
        <Card>
          <CardContent>
            <p className="text-muted-foreground">
              Na razie nie widać wyraźnych zależności między nawykami a snem.
              Kolejne raporty pomogą je znaleźć.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 xl:grid-cols-3">
          {insights.cards.map((card) => (
            <Card key={card.factor}>
              <CardContent>
                <InsightCard card={card} showAlso />
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </section>
  )
}

// Komórka tabeli: wyraźna różnica (wniosek) wyróżniona, reszta szara
function DiffValue({ cell }: { cell?: HabitCell }) {
  if (!cell || cell.diff === null)
    return <span className="text-muted-foreground">-</span>
  if (cell.result === "wniosek")
    return (
      <span className="rounded-full bg-accent px-2.5 py-1 font-semibold whitespace-nowrap text-primary">
        {cell.diff}
      </span>
    )
  return (
    <span className="whitespace-nowrap text-muted-foreground">{cell.diff}</span>
  )
}

// Nazwa czynnika z ikoną i okresem, z którego jest porównanie
function FactorName({ row }: { row: HabitRow }) {
  const factor = FACTORS[row.factor]
  const Icon = factor?.icon
  return (
    <div className="flex items-start gap-3">
      {Icon && (
        <Icon className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
      )}
      <div>
        <p className="font-medium">{factor?.name ?? row.label}</p>
        <p className="text-sm text-muted-foreground">{row.cells[0]?.window}</p>
      </div>
    </div>
  )
}

// Komputer: tabela czynnik × wynik
function HabitsTable({ rows }: { rows: HabitRow[] }) {
  const outcomes = Object.keys(OUTCOMES)
  return (
    <div className="hidden flex-col gap-4 md:flex">
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b text-sm text-muted-foreground">
              <th className="px-2 pb-3 font-medium">Nawyk / sytuacja</th>
              {outcomes.map((outcome) => (
                <th
                  key={outcome}
                  className="px-2 pb-3 font-medium whitespace-nowrap"
                >
                  {OUTCOMES[outcome].short}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.factor} className="border-b last:border-0">
                <td className="px-2 py-3">
                  <FactorName row={row} />
                </td>
                {outcomes.map((outcome) => (
                  <td key={outcome} className="px-2 py-3">
                    <DiffValue
                      cell={row.cells.find((cell) => cell.outcome === outcome)}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
        <span className="flex items-center gap-2">
          <span className="rounded-full bg-accent px-2 py-0.5 font-semibold text-primary">
            +21 min
          </span>
          wyraźna różnica (wniosek)
        </span>
        <span>-0,4 pkt różnica niepewna, bez wniosku</span>
        <span>Różnica = noce z nawykiem minus noce bez niego</span>
      </p>
    </div>
  )
}

// Telefon: lista czynników, przy każdym tylko wyraźne różnice
function HabitsList({ rows }: { rows: HabitRow[] }) {
  return (
    <div className="flex flex-col md:hidden">
      {rows.map((row) => {
        const clear = row.cells.filter((cell) => cell.result === "wniosek")
        return (
          <div
            key={row.factor}
            className="flex flex-col gap-2 border-b py-3 first:pt-0 last:border-0"
          >
            <FactorName row={row} />
            {clear.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                bez wyraźnych różnic
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {clear.map((cell) => (
                  <span
                    key={cell.outcome}
                    className="rounded-full bg-accent px-2.5 py-1 text-sm font-semibold text-primary"
                  >
                    {OUTCOMES[cell.outcome]?.short} {cell.diff}
                  </span>
                ))}
              </div>
            )}
          </div>
        )
      })}
      <p className="pt-3 text-sm text-muted-foreground">
        Pokazane tylko wyraźne różnice: noce z nawykiem wobec nocy bez niego.
      </p>
    </div>
  )
}

// "Gardiner C. i in. (2023), Sleep Medicine Reviews..." → "Gardiner C. i in. (2023)"
function shortSource(source: string) {
  return source.match(/^.*?\(\d{4}\)/)?.[0] ?? source
}

function Guidelines({ guidelines }: { guidelines: Guideline[] }) {
  if (guidelines.length === 0) return null
  return (
    <section className="flex flex-col gap-3">
      <SectionHeader
        title="Zalecenia dla Ciebie"
        note="ogólne zalecenia ze źródeł naukowych, dobrane do Twoich nawyków"
      />
      <div className="grid gap-4 lg:grid-cols-2">
        {guidelines.map((guideline) => (
          <GuidelineCard key={guideline.id} guideline={guideline} />
        ))}
      </div>
    </section>
  )
}

// Na telefonie treść skrócona do 3 linii, „Więcej” rozwija całość
function GuidelineCard({ guideline }: { guideline: Guideline }) {
  const [expanded, setExpanded] = useState(false)
  return (
    <Card>
      <CardContent className="flex flex-col gap-2">
        <p className="flex items-center gap-2 text-lg font-medium">
          <BookOpen className="size-5 shrink-0 text-amber-icon" />
          {guideline.title}
        </p>
        <p className={expanded ? "" : "line-clamp-3 md:line-clamp-none"}>
          {guideline.text}
        </p>
        {!expanded && (
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="w-fit font-medium text-primary md:hidden"
          >
            Więcej
          </button>
        )}
        <p className="text-sm text-muted-foreground">
          Źródło: {guideline.sources.map(shortSource).join("; ")}
        </p>
      </CardContent>
    </Card>
  )
}
