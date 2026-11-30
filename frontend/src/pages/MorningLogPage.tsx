import { useEffect, useState, type FormEvent } from "react"
import { addDays } from "date-fns"
import { Moon, Sunrise } from "lucide-react"
import { Link, useNavigate } from "react-router"
import { toast } from "sonner"
import { apiGetDailyLogsHistory, apiSubmitMorningLog } from "@/api/log"
import { useAuth } from "@/auth/AuthContext"
import { DateField } from "@/components/DateField"
import { DayTimeField, type DayChoice } from "@/components/DayTimeField"
import { ScoreSlider } from "@/components/ScoreSlider"
import { Stepper } from "@/components/Stepper"
import { FormLayout } from "@/components/layout/FormLayout"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { nightLabel, toIsoDate, toLocalDateTime } from "@/lib/dates"
import { formatMinutes } from "@/lib/format"
import { estimatedSleepMinutes, minutesInBed } from "@/lib/sleep"

// Najdłuższy czas w łóżku, jaki przyjmuje backend (crud/daily_logs.py)
const MAX_MINUTES_IN_BED = 18 * 60

export default function MorningLogPage() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [today] = useState(() => new Date())
  const [form, setForm] = useState({
    wakeDate: today,
    bedDay: "yesterday" as DayChoice,
    bedTime: "23:00",
    wakeTime: "07:00",
    latencyExtra: 0,
    quality: 5,
    awakenings: 0,
    energy: 5,
  })
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [savedToday, setSavedToday] = useState(false)

  // Jeśli dzisiejszy raport jest już zapisany, wczytujemy go do poprawy.
  // Najnowszy wiersz z historii to dzisiejszy, o ile istnieje.
  useEffect(() => {
    apiGetDailyLogsHistory(true, 1)
      .then(([row]) => {
        if (!row || row.date !== toIsoDate(today)) return
        if (!row.sleep_start || !row.sleep_end) return
        setForm((current) => ({
          ...current,
          // "2026-08-01T00:11:00": data to pierwsze 10 znaków, godzina 11-16
          bedDay:
            row.sleep_start!.slice(0, 10) === row.date ? "today" : "yesterday",
          bedTime: row.sleep_start!.slice(11, 16),
          wakeTime: row.sleep_end!.slice(11, 16),
          latencyExtra: row.sleep_latency_extra ?? 0,
          quality: row.sleep_quality ?? current.quality,
          awakenings: row.night_awakenings ?? current.awakenings,
          energy: row.morning_energy ?? current.energy,
        }))
        setSavedToday(true)
      })
      .catch(() => setError("Nie udało się wczytać zapisanego raportu."))
      .finally(() => setLoading(false))
  }, [today])

  // Poprawiamy zapisany raport tylko wtedy, gdy w kalendarzu nadal jest dziś
  const editing = savedToday && toIsoDate(form.wakeDate) === toIsoDate(today)

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm({ ...form, [key]: value })
  }

  // Pory składamy w pełne daty: położenie się „wczoraj” = dzień przed pobudką.
  const bedDate =
    form.bedDay === "yesterday" ? addDays(form.wakeDate, -1) : form.wakeDate
  const sleepStart = toLocalDateTime(bedDate, form.bedTime)
  const sleepEnd = toLocalDateTime(form.wakeDate, form.wakeTime)

  // Szacowany sen liczony na bieżąco, przy każdej zmianie w formularzu.
  const typicalLatency = user?.typical_sleep_latency ?? 0
  const inBed = minutesInBed(sleepStart, sleepEnd)
  const timesOk = inBed > 0 && inBed <= MAX_MINUTES_IN_BED
  const sleep = estimatedSleepMinutes(inBed, typicalLatency, form.latencyExtra)

  const night = nightLabel(form.wakeDate)
  const slept = user?.gender === "female" ? "spałaś" : "spałeś"

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    if (inBed <= 0) return setError("Pobudka musi być po położeniu się.")
    if (inBed > MAX_MINUTES_IN_BED)
      return setError("Czas w łóżku nie może przekraczać 18 godzin.")

    setSaving(true)
    try {
      await apiSubmitMorningLog({
        date: toIsoDate(form.wakeDate),
        sleep_start: sleepStart,
        sleep_end: sleepEnd,
        sleep_latency_extra: form.latencyExtra,
        sleep_quality: form.quality,
        night_awakenings: form.awakenings,
        morning_energy: form.energy,
      })
      toast.success(
        editing ? "Raport poranny poprawiony" : "Raport poranny zapisany",
      )
      navigate("/")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nie udało się zapisać.")
      setSaving(false)
    }
  }

  return (
    <form onSubmit={onSubmit}>
      <FormLayout
        title="Raport poranny"
        subtitle={`Jak ${slept} ${night}?`}
        back={{ to: "/", label: "Panel" }}
        aside={
          <>
            {/* Telefon: niska karta (liczba z prawej). Komputer: liczba pod tytułem.
                Siatka: tytuł i opis w 1. kolumnie, liczba w 2. kolumnie na dwa wiersze;
                od md jedna kolumna, więc elementy układają się jeden pod drugim. */}
            <div className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 rounded-3xl bg-hero p-4 text-hero-foreground lg:grid-cols-1 lg:gap-2 lg:p-5">
              <p className="flex items-center gap-2 font-medium text-hero-muted">
                <Moon className="size-5 text-amber" />
                Szacowany sen
              </p>
              <p className="row-span-2 text-2xl font-bold text-amber lg:row-span-1 lg:text-4xl">
                {timesOk ? formatMinutes(sleep) : "-"}
              </p>
              <p className="text-sm text-hero-muted">
                {timesOk
                  ? `W łóżku ${formatMinutes(inBed)} · zasypianie ${typicalLatency} + ${form.latencyExtra} min`
                  : "Sprawdź godziny położenia się i pobudki."}
              </p>
            </div>
            {error && (
              <p role="alert" className="text-destructive">
                {error}
              </p>
            )}
            <Button
              type="submit"
              disabled={loading || saving}
              className="h-11 text-base"
            >
              {saving
                ? "Zapisywanie…"
                : editing
                  ? "Zapisz poprawki"
                  : "Zapisz raport poranny"}
            </Button>
            <Button
              variant="outline"
              className="hidden h-11 text-base lg:flex"
              nativeButton={false}
              render={<Link to="/" />}
            >
              Anuluj
            </Button>
          </>
        }
      >
        {loading ? (
          <>
            <Skeleton className="h-96 rounded-4xl" />
            <Skeleton className="h-72 rounded-4xl" />
          </>
        ) : (
          <>
            {editing && (
              <p className="text-muted-foreground">
                Ten raport jest już zapisany. Możesz poprawić odpowiedzi.
              </p>
            )}
            <Card>
              <CardContent className="flex flex-col gap-5">
                <p className="flex items-center gap-2 text-muted-foreground">
                  <Moon className="size-5" />
                  Noc {night}
                </p>

                <Field>
                  <FieldLabel htmlFor="wakeDate">Dzień pobudki</FieldLabel>
                  <DateField
                    id="wakeDate"
                    value={form.wakeDate}
                    onChange={(date) => set("wakeDate", date)}
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor="bedTime">Położenie się</FieldLabel>
                  <DayTimeField
                    id="bedTime"
                    label="Położenie się"
                    day={form.bedDay}
                    time={form.bedTime}
                    onDayChange={(day) => set("bedDay", day)}
                    onTimeChange={(time) => set("bedTime", time)}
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
                  <FieldDescription>
                    Ile dłużej niż zwykle ({typicalLatency} min) trwało dziś
                    zasypianie?
                  </FieldDescription>
                </Field>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="flex flex-col gap-5">
                <p className="flex items-center gap-2 text-muted-foreground">
                  <Sunrise className="size-5" />
                  Samopoczucie
                </p>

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
              </CardContent>
            </Card>
          </>
        )}
      </FormLayout>
    </form>
  )
}
