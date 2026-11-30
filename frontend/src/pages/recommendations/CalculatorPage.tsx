import { Fragment, useCallback, useState } from "react"
import { ChevronDown, Info, MoonStar } from "lucide-react"
import {
  apiGetSleepWindow,
  type RatedOption,
  type SleepPlan,
  type SleepWindow,
} from "@/api/recommendations"
import { Segmented } from "@/components/Segmented"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { useApi } from "@/hooks/useApi"
import {
  formatMinutes,
  formatScore,
  nightsLabel,
  shortTime,
} from "@/lib/format"
import { cn } from "@/lib/utils"

type Mode = SleepWindow["mode"]
type TimeType = "falls_asleep" | "goes_to_bed"

// Tryby kalkulatora; nazwy trybów w backendzie mówią, czego szukamy:
// "bedtime" - pory snu (znam pobudkę), "wake_time" - pobudki (znam porę snu)
const MODES: { value: Mode; label: string; long: string }[] = [
  { value: "best", label: "Najlepsza pora", long: "Najlepsza pora zaśnięcia" },
  { value: "bedtime", label: "Chcę wstać o…", long: "Chcę wstać o…" },
  { value: "wake_time", label: "Chcę zasnąć o…", long: "Chcę zasnąć o…" },
]

const TIME_TYPES: { value: TimeType; label: string }[] = [
  { value: "falls_asleep", label: "zasnąć" },
  { value: "goes_to_bed", label: "położyć się" },
]

const DEFAULT_TIMES = { bedtime: "07:00", wake_time: "23:00" }

// Co pokazuje ciemna karta w każdym trybie: dużą liczbą to, czego szukamy,
// w kafelkach dwie pozostałe godziny
const HERO: Record<
  Mode,
  {
    title: string
    main: keyof Omit<SleepPlan, "option">
    mainLabel: string
    tiles: [string, keyof Omit<SleepPlan, "option">][]
  }
> = {
  best: {
    title: "Najlepsza pora na dziś",
    main: "onset",
    mainLabel: "zaśnięcie",
    tiles: [
      ["Połóż się", "bedtime"],
      ["Pobudka", "wake"],
    ],
  },
  bedtime: {
    title: "Najlepiej połóż się",
    main: "bedtime",
    mainLabel: "położenie się",
    tiles: [
      ["Zaśnięcie", "onset"],
      ["Pobudka", "wake"],
    ],
  },
  wake_time: {
    title: "Najlepiej nastaw budzik",
    main: "wake",
    mainLabel: "pobudka",
    tiles: [
      ["Połóż się", "bedtime"],
      ["Zaśnięcie", "onset"],
    ],
  },
}

// Zakładka „Kalkulator snu”: tryb i godzina → propozycje snu z backendu
export default function CalculatorPage() {
  const [mode, setMode] = useState<Mode>("best")
  const [times, setTimes] = useState(DEFAULT_TIMES)
  const [timeType, setTimeType] = useState<TimeType>("falls_asleep")

  // Wyczyszczone pole godziny → godzina domyślna, żeby nie wysyłać pustej
  const time = mode === "best" ? "" : times[mode] || DEFAULT_TIMES[mode]
  const type = mode === "wake_time" ? timeType : "falls_asleep"
  // Nowa funkcja tylko po zmianie trybu lub godziny, wtedy idzie nowe zapytanie
  const load = useCallback(
    () => apiGetSleepWindow(mode, time, type),
    [mode, time, type],
  )
  const result = useApi(load)
  const data = result.data

  return (
    // Telefon: jedna kolumna (kolejność z `order-*`); komputer: dwie kolumny,
    // po lewej wybór i lista, po prawej ciemna karta z najlepszą opcją
    <div className="flex flex-col gap-4 xl:grid xl:grid-cols-12 xl:items-start xl:gap-6">
      <div className="contents xl:col-span-7 xl:flex xl:flex-col xl:gap-6">
        <Card className="order-1">
          <CardContent className="flex flex-col gap-4">
            <p className="font-medium text-muted-foreground">Czego szukasz?</p>
            <div className="hidden lg:block">
              <Segmented
                label="Czego szukasz?"
                options={MODES}
                value={mode}
                onChange={setMode}
              />
            </div>
            <ModeSelect value={mode} onChange={setMode} />

            {mode !== "best" && (
              <div className="flex flex-col gap-4 md:flex-row md:items-end">
                {mode === "wake_time" && (
                  <Field className="md:flex-1">
                    <FieldLabel>Podaję porę, o której chcę</FieldLabel>
                    <Segmented
                      label="Podaję porę, o której chcę"
                      options={TIME_TYPES}
                      value={timeType}
                      onChange={setTimeType}
                    />
                  </Field>
                )}
                <Field className="md:w-40">
                  <FieldLabel htmlFor="calcTime">Godzina</FieldLabel>
                  <Input
                    id="calcTime"
                    type="time"
                    value={times[mode]}
                    onChange={(e) =>
                      setTimes({ ...times, [mode]: e.target.value })
                    }
                  />
                </Field>
              </div>
            )}

            <p className="flex gap-3 rounded-3xl bg-accent p-4">
              <Info className="mt-0.5 size-5 shrink-0 text-primary" />
              {intro(mode, data)}
            </p>
          </CardContent>
        </Card>

        {data && data.plans.length > 0 && (
          <Card className="order-3">
            <CardContent>
              <Options sleepWindow={data} />
            </CardContent>
          </Card>
        )}

        {data && (
          <Card className="order-4">
            <CardContent>
              <DurationRange sleepWindow={data} />
            </CardContent>
          </Card>
        )}
      </div>

      <div className="order-2 xl:sticky xl:top-8 xl:order-none xl:col-span-5">
        {result.loading ? (
          <Skeleton className="h-72 rounded-4xl" />
        ) : !data ? (
          <p role="alert" className="text-destructive">
            {result.error ?? "Nie udało się policzyć propozycji."}
          </p>
        ) : data.plans.length > 0 ? (
          <Hero sleepWindow={data} />
        ) : (
          <NoBestTime notes={data.notes} onPick={() => setMode("bedtime")} />
        )}
      </div>
    </div>
  )
}

// Wyjaśnienie trybu nad wynikami
function intro(mode: Mode, data: SleepWindow | null) {
  if (mode === "bedtime")
    return "Podaj, o której chcesz wstać. Policzę, kiedy się położyć, żeby spać tyle, ile Ci służy."
  if (mode === "wake_time")
    return "Podaj, o której chcesz zasnąć albo się położyć. Policzę, na którą nastawić budzik."
  const nights = data
    ? ` Liczę z Twoich ${data.duration_range.nights} nocy.`
    : ""
  return `Szukam pory zaśnięcia, po której rano masz najwięcej energii.${nights}`
}

// Telefon i tablet: trzy tryby nie mieszczą się w przełączniku, więc lista
// rozwijana przeglądarki (na telefonie otwiera systemowy wybór)
function ModeSelect({
  value,
  onChange,
}: {
  value: Mode
  onChange: (mode: Mode) => void
}) {
  return (
    <div className="relative lg:hidden">
      <select
        aria-label="Czego szukasz?"
        value={value}
        onChange={(e) => onChange(e.target.value as Mode)}
        className="h-11 w-full appearance-none rounded-3xl border border-input bg-muted pr-10 pl-4 text-base font-medium outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
      >
        {MODES.map((mode) => (
          <option key={mode.value} value={mode.value}>
            {mode.long}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-muted-foreground" />
    </div>
  )
}

// Ciemna karta z pierwszą (najlepiej ocenioną) propozycją
function Hero({ sleepWindow }: { sleepWindow: SleepWindow }) {
  const plan = sleepWindow.plans[0]
  const hero = HERO[sleepWindow.mode]
  const latency = `Zasypianie zajmuje Ci zwykle ok. ${sleepWindow.latency} min (${
    sleepWindow.latency_source === "dane"
      ? "z Twoich danych"
      : "z ustawień konta"
  }).`
  // Uwaga o zakresie snu jest na karcie zakresu, tu tylko uwagi do godzin
  const notes = sleepWindow.notes.filter(
    (note) => note !== sleepWindow.duration_range.note,
  )

  return (
    <div className="flex flex-col gap-4 rounded-4xl bg-hero p-6 text-hero-foreground">
      <p className="flex items-center gap-2 font-medium text-hero-muted">
        <MoonStar className="size-5 text-amber" />
        {hero.title}
      </p>
      <p className="flex items-baseline gap-3">
        <span className="text-6xl font-bold text-amber">
          {shortTime(plan[hero.main])}
        </span>
        <span className="text-lg text-hero-muted">{hero.mainLabel}</span>
      </p>
      <div className="grid grid-cols-2 gap-2">
        {hero.tiles.map(([label, key]) => (
          <div key={key} className="rounded-2xl bg-hero-tile px-4 py-3">
            <p className="text-sm text-hero-muted">{label}</p>
            <p className="text-xl font-semibold">
              {key === "bedtime" && "ok. "}
              {shortTime(plan[key])}
            </p>
          </div>
        ))}
      </div>
      <p className="text-hero-muted">
        {formatMinutes(plan.option.duration)} snu. {latency} {notes.join(" ")}
      </p>
    </div>
  )
}

// Tryb „najlepsza pora” bez wyniku: za mało nocy, trzeba podać godzinę
function NoBestTime({
  notes,
  onPick,
}: {
  notes: string[]
  onPick: () => void
}) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-4">
        <p className="flex items-center gap-2 font-medium">
          <MoonStar className="size-5 text-primary" />
          Najlepsza pora na dziś
        </p>
        <p className="text-muted-foreground">{notes.join(" ")}</p>
        <Button onClick={onPick} className="w-fit">
          Chcę wstać o…
        </Button>
      </CardContent>
    </Card>
  )
}

// 4 cykle, 5 cykli
function cyclesLabel(count: number) {
  return count >= 2 && count <= 4 ? `${count} cykle` : `${count} cykli`
}

// Lista propozycji; w trybie „Chcę wstać o…” główna godzina to pora położenia się
function Options({ sleepWindow }: { sleepWindow: SleepWindow }) {
  const forBedtime = sleepWindow.mode === "bedtime"
  const allCycles = sleepWindow.plans.every(
    (plan) => plan.option.duration % 90 === 0,
  )

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-4">
        <p className="font-medium text-muted-foreground">
          {forBedtime ? "Możliwe pory snu" : "Możliwe pobudki"}
        </p>
        {allCycles && (
          <p className="text-right text-sm text-muted-foreground">
            pełne cykle snu po 90 min
          </p>
        )}
      </div>
      {sleepWindow.plans.map((plan) => {
        const { duration } = plan.option
        const length = [
          `${formatMinutes(duration)} snu`,
          duration % 90 === 0 && cyclesLabel(duration / 90),
        ]
        const details = [
          forBedtime && `zaśnięcie ${shortTime(plan.onset)}`,
          ...optionDetails(plan.option),
        ]
        return (
          <div
            key={duration}
            className="flex items-center gap-4 border-b py-4 last:border-0"
          >
            <p className="w-18 shrink-0 text-2xl font-semibold md:w-24 md:text-3xl">
              {shortTime(forBedtime ? plan.bedtime : plan.wake)}
            </p>
            <div className="flex flex-1 flex-col gap-2 md:flex-row md:items-center md:justify-between md:gap-4">
              <div>
                <p className="text-lg font-medium">
                  <Parts parts={length} />
                </p>
                <p className="text-sm text-muted-foreground">
                  <Parts parts={details} />
                </p>
              </div>
              <RatingPill rating={plan.option.rating} />
            </div>
          </div>
        )
      })}
      <p className="text-sm text-muted-foreground">
        {sleepWindow.duration_range.source === "dane"
          ? "Ocena z Twojej energii rano po nocach o podobnej długości."
          : "Bez oceny: za mało nocy z raportem, więc długość snu według zaleceń."}
      </p>
    </div>
  )
}

// Kawałki napisu rozdzielone „ · ”; wiersz łamie się tylko między kawałkami,
// więc liczba nie odrywa się od słowa („55 nocy”)
function Parts({ parts }: { parts: (string | false)[] }) {
  return parts
    .filter((part) => part !== false)
    .map((part, index) => (
      <Fragment key={part}>
        {index > 0 && " · "}
        <span className="whitespace-nowrap">{part}</span>
      </Fragment>
    ))
}

// Energia rano po nocach o podobnej długości
function optionDetails(option: RatedOption) {
  if (option.mean_energy !== null)
    return [
      `energia rano średnio ${formatScore(option.mean_energy)}`,
      nightsLabel(option.nights),
    ]
  if (option.rating === "za_malo_danych")
    return [`za mało podobnych nocy do oceny (${option.nights})`]
  return ["zalecana długość snu"]
}

function RatingPill({ rating }: { rating: RatedOption["rating"] }) {
  if (rating === "brak_oceny") return null
  const label = {
    dobra: "dobra",
    slabsza: "wyraźnie słabsza",
    za_malo_danych: "za mało danych",
  }[rating]
  return (
    <span
      className={cn(
        "w-fit shrink-0 rounded-full px-3 py-1 text-sm font-medium whitespace-nowrap",
        rating === "dobra"
          ? "bg-accent text-primary"
          : "bg-muted text-muted-foreground",
      )}
    >
      {label}
    </span>
  )
}

// 360-480 min → "6-8 h"; niepełne godziny → "6 h 30 min - 8 h"
function rangeLabel(low: number, high: number) {
  if (low % 60 === 0 && high % 60 === 0) return `${low / 60}-${high / 60} h`
  return `${formatMinutes(low)} - ${formatMinutes(high)}`
}

function DurationRange({ sleepWindow }: { sleepWindow: SleepWindow }) {
  const range = sleepWindow.duration_range
  return (
    <div className="flex flex-col gap-2">
      <p className="font-medium text-muted-foreground">Twój zakres snu</p>
      <p className="text-3xl font-semibold">
        {rangeLabel(range.low, range.high)}
      </p>
      <p className="text-muted-foreground">
        {range.source === "dane"
          ? `Z Twoich danych (${range.nights} nocy): po takim śnie masz rano najwięcej energii.`
          : `Zalecana długość snu dla Twojego wieku.${
              range.nights < 14
                ? ` Własny zakres policzę po 14 nocach z raportem (teraz: ${range.nights}).`
                : ""
            }`}
      </p>
      {range.note && <p className="text-muted-foreground">{range.note}</p>}
    </div>
  )
}
