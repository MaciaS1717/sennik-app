import { useEffect, useState, type FormEvent, type ReactNode } from "react"
import { addDays, format } from "date-fns"
import { pl } from "date-fns/locale"
import { Info, Moon, MoonStar, Sunset } from "lucide-react"
import { Link, useNavigate, useParams } from "react-router"
import { toast } from "sonner"
import {
  apiGetDailyLogDetails,
  apiUpdateDailyLog,
  type DailyLogRead,
  type DailyLogUpdate,
  type NapType,
  type ScreensLastHour,
} from "@/api/log"
import { useAuth } from "@/auth/AuthContext"
import { DayTimeField, type DayChoice } from "@/components/DayTimeField"
import { ScoreSlider } from "@/components/ScoreSlider"
import { Segmented } from "@/components/Segmented"
import { Stepper } from "@/components/Stepper"
import { FormLayout } from "@/components/layout/FormLayout"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import {
  fromIsoDate,
  longDayLabel,
  nightLabel,
  toLocalDateTime,
} from "@/lib/dates"
import { formatMinutes, formatScore } from "@/lib/format"
import {
  estimatedDayScore,
  estimatedSleepMinutes,
  minutesInBed,
} from "@/lib/sleep"

const MAX_MINUTES_IN_BED = 18 * 60

const YES_NO = [
  { value: "no" as const, label: "Nie" },
  { value: "yes" as const, label: "Tak" },
]

const SCREENS: { value: ScreensLastHour; label: string }[] = [
  { value: "low", label: "Niski" },
  { value: "medium", label: "Średni" },
  { value: "high", label: "Wysoki" },
]

const NAPS: { value: NapType; label: string }[] = [
  { value: "none", label: "Brak" },
  { value: "short", label: "Krótka" },
  { value: "medium", label: "Średnia" },
  { value: "long", label: "Długa" },
]

// Formularz zbudowany z wpisu. Wpis może nie mieć którejś części
// (np. tylko noc, bez oceny dnia) - wtedy `has*` = false, a pola mają
// wartości startowe, które zapiszemy dopiero po „Uzupełnij”.
function formFromLog(log: DailyLogRead) {
  return {
    hasNight: !!log.sleep_start && !!log.sleep_end,
    // "2026-07-30T23:24:00": data to pierwsze 10 znaków, godzina 11-16
    bedDay: (log.sleep_start?.slice(0, 10) === log.date
      ? "today"
      : "yesterday") as DayChoice,
    bedTime: log.sleep_start?.slice(11, 16) ?? "23:00",
    wakeTime: log.sleep_end?.slice(11, 16) ?? "07:00",
    latencyExtra: log.sleep_latency_extra ?? 0,
    quality: log.sleep_quality ?? 5,
    awakenings: log.night_awakenings ?? 0,
    energy: log.morning_energy ?? 5,

    hasDay: log.day_rating !== null,
    dayRating: log.day_rating ?? 5,

    hasEvening:
      log.stress_level !== null ||
      log.screens_last_hour !== null ||
      log.nap_type !== null,
    stress: log.stress_level ?? 5,
    coffee: log.coffee_last_6h ?? false,
    alcohol: log.alcohol_last_4h ?? false,
    screens: log.screens_last_hour ?? ("low" as ScreensLastHour),
    nap: log.nap_type ?? ("none" as NapType),
  }
}

type Form = ReturnType<typeof formFromLog>

export default function EditLogPage() {
  const { id } = useParams()
  const [log, setLog] = useState<DailyLogRead | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    apiGetDailyLogDetails(Number(id))
      .then(setLog)
      .catch((err) => setLoadError(err instanceof Error ? err.message : "Błąd"))
  }, [id])

  const back = { to: "/history", label: "Historia" }

  if (loadError)
    return (
      <FormLayout title="Edytuj wpis" back={back}>
        <p role="alert" className="text-destructive">
          {loadError}
        </p>
      </FormLayout>
    )

  if (!log)
    return (
      <FormLayout title="Edytuj wpis" back={back}>
        <Skeleton className="h-96 rounded-4xl" />
      </FormLayout>
    )

  // Formularz rysujemy dopiero z wczytanym wpisem, więc startuje od jego wartości
  return <EditForm log={log} />
}

function EditForm({ log }: { log: DailyLogRead }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState<Form>(() => formFromLog(log))
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  function set<K extends keyof Form>(key: K, value: Form[K]) {
    setForm({ ...form, [key]: value })
  }

  const day = fromIsoDate(log.date)
  const dayBefore = addDays(day, -1)
  const dayName = format(day, "EEEE", { locale: pl })
  const dayBeforeName = format(dayBefore, "EEEE", { locale: pl })
  const night = nightLabel(day)

  // Pobudka zawsze w dniu wpisu (tak sprawdza backend), położenie się
  // „wczoraj” albo „dziś” względem niego
  const sleepStart = toLocalDateTime(
    form.bedDay === "yesterday" ? dayBefore : day,
    form.bedTime,
  )
  const sleepEnd = toLocalDateTime(day, form.wakeTime)
  const typicalLatency = user?.typical_sleep_latency ?? 0
  const inBed = minutesInBed(sleepStart, sleepEnd)
  const timesOk = inBed > 0 && inBed <= MAX_MINUTES_IN_BED
  const sleep = estimatedSleepMinutes(inBed, typicalLatency, form.latencyExtra)
  const dayScore = estimatedDayScore(
    form.hasNight ? form.quality : null,
    form.hasNight ? form.energy : null,
    form.hasDay ? form.dayRating : null,
  )

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    if (form.hasNight && inBed <= 0)
      return setError("Pobudka musi być po położeniu się.")
    if (form.hasNight && inBed > MAX_MINUTES_IN_BED)
      return setError("Czas w łóżku nie może przekraczać 18 godzin.")

    // Wysyłamy tylko części, które wpis ma (albo które uzupełniono)
    const changes: DailyLogUpdate = {}
    if (form.hasNight)
      Object.assign(changes, {
        sleep_start: sleepStart,
        sleep_end: sleepEnd,
        sleep_latency_extra: form.latencyExtra,
        sleep_quality: form.quality,
        night_awakenings: form.awakenings,
        morning_energy: form.energy,
      })
    if (form.hasDay) changes.day_rating = form.dayRating
    if (form.hasEvening)
      Object.assign(changes, {
        stress_level: form.stress,
        coffee_last_6h: form.coffee,
        alcohol_last_4h: form.alcohol,
        screens_last_hour: form.screens,
        nap_type: form.nap,
      })

    setSaving(true)
    try {
      await apiUpdateDailyLog(log.id, changes)
      toast.success("Wpis zapisany")
      navigate("/history")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nie udało się zapisać.")
      setSaving(false)
    }
  }

  const sleepText = form.hasNight && timesOk ? formatMinutes(sleep) : "-"
  const latencyText = `${typicalLatency} + ${form.latencyExtra} min`

  return (
    <form onSubmit={onSubmit}>
      <FormLayout
        title="Edytuj wpis"
        subtitle={longDayLabel(day)}
        back={{ to: "/history", label: "Historia" }}
        aside={
          <>
            {/* Telefon: niska karta z liczbą po prawej; komputer: pełna karta */}
            <div className="flex flex-col gap-3 rounded-3xl bg-hero p-4 text-hero-foreground lg:p-5">
              <div className="flex items-center justify-between gap-3 lg:flex-col lg:items-start">
                <div className="flex flex-col gap-1">
                  <p className="flex items-center gap-2 font-medium text-hero-muted">
                    <Moon className="size-5 text-amber" />
                    Długość snu
                  </p>
                  <p className="text-sm text-hero-muted lg:hidden">
                    W łóżku {form.hasNight ? formatMinutes(inBed) : "-"} ·
                    zasypianie {latencyText}
                  </p>
                </div>
                <p className="text-2xl font-bold whitespace-nowrap text-amber lg:text-4xl">
                  {sleepText}
                </p>
              </div>
              <dl className="hidden grid-cols-[1fr_auto] gap-y-1 text-hero-muted lg:grid">
                <dt>W łóżku</dt>
                <dd className="font-semibold text-hero-foreground">
                  {form.hasNight && timesOk ? formatMinutes(inBed) : "-"}
                </dd>
                <dt>Zasypianie</dt>
                <dd className="font-semibold text-hero-foreground">
                  {latencyText}
                </dd>
                <dt>DayScore</dt>
                <dd className="font-semibold text-hero-foreground">
                  {dayScore !== null ? `${formatScore(dayScore)} / 10` : "-"}
                </dd>
              </dl>
            </div>
            {error && (
              <p role="alert" className="text-destructive">
                {error}
              </p>
            )}
            <Button type="submit" disabled={saving} className="h-11 text-base">
              {saving ? "Zapisywanie…" : "Zapisz zmiany"}
            </Button>
            <Button
              variant="outline"
              className="hidden h-11 text-base lg:flex"
              nativeButton={false}
              render={<Link to="/history" />}
            >
              Anuluj
            </Button>
          </>
        }
      >
        <p className="text-muted-foreground md:hidden">{longDayLabel(day)}</p>

        <Card>
          <CardContent className="flex flex-col gap-5">
            <SectionTitle icon={Moon}>Noc {night}</SectionTitle>
            {!form.hasNight ? (
              <Missing
                text="Ten wpis nie ma raportu porannego."
                onAdd={() => set("hasNight", true)}
              />
            ) : (
              <>
                <div className="flex flex-col gap-5 md:grid md:grid-cols-2 md:gap-4">
                  <Field>
                    <FieldLabel htmlFor="bedTime">Położenie się</FieldLabel>
                    <DayTimeField
                      id="bedTime"
                      label="Położenie się"
                      day={form.bedDay}
                      time={form.bedTime}
                      onDayChange={(value) => set("bedDay", value)}
                      onTimeChange={(value) => set("bedTime", value)}
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="wakeTime">Pobudka</FieldLabel>
                    <Input
                      id="wakeTime"
                      type="time"
                      required
                      value={form.wakeTime}
                      onChange={(e) => set("wakeTime", e.target.value)}
                    />
                  </Field>
                </div>
                <Field>
                  <FieldLabel>Dodatkowy czas zasypiania</FieldLabel>
                  <Stepper
                    label="Dodatkowy czas zasypiania"
                    value={form.latencyExtra}
                    onChange={(value) => set("latencyExtra", value)}
                    min={0}
                    max={180}
                    step={5}
                    unit="min"
                  />
                </Field>
                <Field>
                  <FieldLabel>Jakość snu</FieldLabel>
                  <ScoreSlider
                    label="Jakość snu"
                    value={form.quality}
                    onChange={(value) => set("quality", value)}
                    lowLabel="bardzo źle"
                    highLabel="świetnie"
                  />
                </Field>
                <Field>
                  <FieldLabel>Wybudzenia w nocy</FieldLabel>
                  <Stepper
                    label="Wybudzenia w nocy"
                    value={form.awakenings}
                    onChange={(value) => set("awakenings", value)}
                    min={0}
                    max={10}
                  />
                </Field>
                <Field>
                  <FieldLabel>Energia rano</FieldLabel>
                  <ScoreSlider
                    label="Energia rano"
                    value={form.energy}
                    onChange={(value) => set("energy", value)}
                    lowLabel="bardzo nisko"
                    highLabel="bardzo wysoko"
                  />
                </Field>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex flex-col gap-5">
            <SectionTitle icon={Sunset}>
              {capitalize(dayName)} - ocena dnia
            </SectionTitle>
            {!form.hasDay ? (
              <Missing
                text="Ten dzień nie ma jeszcze oceny."
                onAdd={() => set("hasDay", true)}
              />
            ) : (
              <Field>
                <FieldLabel>Jak oceniasz ten dzień?</FieldLabel>
                <ScoreSlider
                  label="Ocena dnia"
                  value={form.dayRating}
                  onChange={(value) => set("dayRating", value)}
                  lowLabel="bardzo źle"
                  highLabel="świetnie"
                />
              </Field>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex flex-col gap-5">
            <SectionTitle icon={MoonStar}>
              Wieczór przed ({dayBeforeName})
            </SectionTitle>
            <p className="flex gap-3 rounded-3xl bg-accent p-4 text-sm">
              <Info className="mt-0.5 size-5 shrink-0 text-primary" />
              Stres i nawyki z poprzedniego wieczoru są zapisane przy tym dniu,
              bo wpływają na noc {night}.
            </p>
            {!form.hasEvening ? (
              <Missing
                text="Z tego wieczoru nie ma raportu."
                onAdd={() => set("hasEvening", true)}
              />
            ) : (
              <>
                <Field>
                  <FieldLabel>Poziom stresu</FieldLabel>
                  <ScoreSlider
                    label="Poziom stresu"
                    value={form.stress}
                    onChange={(value) => set("stress", value)}
                    lowLabel="brak"
                    highLabel="bardzo duży"
                  />
                </Field>
                <Field>
                  <FieldLabel>Kawa w ostatnich 6 h</FieldLabel>
                  <Segmented
                    label="Kawa w ostatnich 6 h"
                    options={YES_NO}
                    value={form.coffee ? "yes" : "no"}
                    onChange={(value) => set("coffee", value === "yes")}
                  />
                </Field>
                <Field>
                  <FieldLabel>Alkohol w ostatnich 4 h</FieldLabel>
                  <Segmented
                    label="Alkohol w ostatnich 4 h"
                    options={YES_NO}
                    value={form.alcohol ? "yes" : "no"}
                    onChange={(value) => set("alcohol", value === "yes")}
                  />
                </Field>
                <Field>
                  <FieldLabel>Ekrany w ostatniej godzinie</FieldLabel>
                  <Segmented
                    label="Ekrany w ostatniej godzinie"
                    options={SCREENS}
                    value={form.screens}
                    onChange={(value) => set("screens", value)}
                  />
                </Field>
                <Field>
                  <FieldLabel>Drzemka w ciągu dnia</FieldLabel>
                  <Segmented
                    label="Drzemka w ciągu dnia"
                    options={NAPS}
                    value={form.nap}
                    onChange={(value) => set("nap", value)}
                  />
                </Field>
              </>
            )}
          </CardContent>
        </Card>
      </FormLayout>
    </form>
  )
}

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function SectionTitle({
  icon: Icon,
  children,
}: {
  icon: typeof Moon
  children: ReactNode
}) {
  return (
    <p className="flex items-center gap-2 text-muted-foreground">
      <Icon className="size-5" />
      {children}
    </p>
  )
}

// Brakująca część wpisu: zdanie i przycisk, który odsłania pola
function Missing({ text, onAdd }: { text: string; onAdd: () => void }) {
  return (
    <div className="flex flex-col items-start gap-3">
      <p className="text-muted-foreground">{text}</p>
      <Button type="button" variant="outline" onClick={onAdd}>
        Uzupełnij
      </Button>
    </div>
  )
}
