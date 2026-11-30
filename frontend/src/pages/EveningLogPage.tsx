import { useEffect, useState, type FormEvent } from "react"
import { Info, MoonStar, Sunset } from "lucide-react"
import { Link, useNavigate } from "react-router"
import { toast } from "sonner"
import {
  apiGetEveningLog,
  apiSubmitEveningLog,
  type NapType,
  type ScreensLastHour,
} from "@/api/log"
import { apiGetBestSleepWindow, type SleepPlan } from "@/api/recommendations"
import { ScoreSlider } from "@/components/ScoreSlider"
import { Segmented } from "@/components/Segmented"
import { TonightCard } from "@/components/TonightCard"
import { FormLayout } from "@/components/layout/FormLayout"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Skeleton } from "@/components/ui/skeleton"
import { longDayLabel, toIsoDate } from "@/lib/dates"

type YesNo = "no" | "yes"

const YES_NO: { value: YesNo; label: string }[] = [
  { value: "no", label: "Nie" },
  { value: "yes", label: "Tak" },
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

const EMPTY_FORM = {
  dayRating: 5,
  stress: 5,
  coffee: false,
  alcohol: false,
  screens: "low" as ScreensLastHour,
  nap: "none" as NapType,
}

export default function EveningLogPage() {
  const navigate = useNavigate()
  // Raport wieczorny dotyczy zawsze dzisiejszego dnia
  const [today] = useState(() => new Date())

  const [form, setForm] = useState(EMPTY_FORM)
  const [loading, setLoading] = useState(true)
  const [alreadySaved, setAlreadySaved] = useState(false)
  const [plan, setPlan] = useState<SleepPlan | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm({ ...form, [key]: value })
  }

  // Jeśli dzisiejszy wieczór jest już zapisany, wczytujemy go do poprawy.
  // Brakujące pola zostają z wartościami domyślnymi.
  useEffect(() => {
    apiGetEveningLog(toIsoDate(today))
      .then((saved) => {
        setForm((current) => ({
          dayRating: saved.day_rating ?? current.dayRating,
          stress: saved.stress_level ?? current.stress,
          coffee: saved.coffee_last_6h ?? current.coffee,
          alcohol: saved.alcohol_last_4h ?? current.alcohol,
          screens: saved.screens_last_hour ?? current.screens,
          nap: saved.nap_type ?? current.nap,
        }))
        setAlreadySaved(
          saved.day_rating !== null || saved.stress_level !== null,
        )
      })
      .catch(() => setError("Nie udało się wczytać zapisanego wieczoru."))
      .finally(() => setLoading(false))
  }, [today])

  // Podpowiedź z kalkulatora snu. Gdy danych jest za mało (brak planu)
  // albo zapytanie się nie uda, karty po prostu nie ma.
  useEffect(() => {
    apiGetBestSleepWindow()
      .then((result) => setPlan(result.plans[0] ?? null))
      .catch(() => setPlan(null))
  }, [])

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setSaving(true)
    try {
      await apiSubmitEveningLog({
        date: toIsoDate(today),
        day_rating: form.dayRating,
        stress_level: form.stress,
        coffee_last_6h: form.coffee,
        alcohol_last_4h: form.alcohol,
        screens_last_hour: form.screens,
        nap_type: form.nap,
      })
      toast.success(
        alreadySaved
          ? "Raport wieczorny poprawiony"
          : "Raport wieczorny zapisany",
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
        title="Raport wieczorny"
        subtitle={longDayLabel(today)}
        back={{ to: "/", label: "Panel" }}
        aside={
          <>
            {plan && <TonightCard plan={plan} className="hidden lg:flex" />}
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
                : alreadySaved
                  ? "Zapisz poprawki"
                  : "Zapisz raport wieczorny"}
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
            <Skeleton className="h-72 rounded-4xl" />
            <Skeleton className="h-96 rounded-4xl" />
          </>
        ) : (
          <>
            {alreadySaved && (
              <p className="text-muted-foreground">
                Ten wieczór jest już zapisany. Możesz poprawić odpowiedzi.
              </p>
            )}

            <Card>
              <CardContent className="flex flex-col gap-5">
                <p className="flex items-center gap-2 text-muted-foreground">
                  <Sunset className="size-5" />
                  Dzień
                </p>

                <Field>
                  <FieldLabel>Jak oceniasz dzisiejszy dzień?</FieldLabel>
                  <ScoreSlider
                    label="Ocena dnia"
                    value={form.dayRating}
                    onChange={(value) => set("dayRating", value)}
                    lowLabel="bardzo źle"
                    highLabel="świetnie"
                  />
                </Field>

                <Field>
                  <FieldLabel>Poziom stresu wieczorem</FieldLabel>
                  <ScoreSlider
                    label="Poziom stresu"
                    value={form.stress}
                    onChange={(value) => set("stress", value)}
                    lowLabel="brak"
                    highLabel="bardzo duży"
                  />
                </Field>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="flex flex-col gap-5">
                <p className="flex items-center gap-2 text-muted-foreground">
                  <MoonStar className="size-5" />
                  Nawyki wieczorem
                </p>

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
                  <FieldDescription>
                    Telefon, komputer, telewizor
                  </FieldDescription>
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
              </CardContent>
            </Card>

            <p className="flex gap-3 rounded-3xl bg-accent p-4">
              <Info className="mt-0.5 size-5 shrink-0 text-primary" />
              Ocena dnia trafi do dzisiejszego wpisu, a stres i nawyki do
              jutrzejszego, bo wpływają na noc, którą opiszesz rano.
            </p>
          </>
        )}
      </FormLayout>
    </form>
  )
}
