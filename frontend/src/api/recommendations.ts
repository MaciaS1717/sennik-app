import { http } from "./http"

// Typy odwzorowują backend/schemas/recommendations.py
export type RatedOption = {
  duration: number
  mean_energy: number | null
  nights: number
  rating: "dobra" | "slabsza" | "za_malo_danych" | "brak_oceny"
}

export type SleepPlan = {
  bedtime: string
  onset: string
  wake: string
  option: RatedOption
}

export type SleepWindow = {
  mode: "wake_time" | "bedtime" | "best"
  duration_range: {
    low: number
    high: number
    source: string
    nights: number
    note: string | null
  }
  latency: number
  latency_source: string
  plans: SleepPlan[]
  notes: string[]
}

export type Fact = {
  id: string // np. "effect.coffee.latency_extra"
  kind: "effect" | "habit_rate" | "regularity"
  text: string
  values: Record<string, string> // gotowe napisy z liczbami
  nights: number
}

export type InsightCard = {
  factor: string
  fact: Fact
  also: Fact[]
}

export type Guideline = {
  id: string
  title: string
  text: string
  sources: string[]
}

export type Insights = {
  level: "start" | "osobisty"
  nights: number
  note: string | null
  cards: InsightCard[]
  facts: Fact[]
  guidelines: Guideline[]
}

export async function apiGetInsights(): Promise<Insights> {
  return http<Insights>("/recommendations")
}

// Kalkulator snu w trybie „najlepsza pora” (bez podawania godziny)
export async function apiGetBestSleepWindow(): Promise<SleepWindow> {
  return http<SleepWindow>("/recommendations/sleep-window?mode=best")
}

// Kalkulator snu z podaną godziną:
// "wake_time" - znam porę zaśnięcia (albo położenia się), szukam pobudki;
// "bedtime" - znam porę pobudki, szukam pory snu
export async function apiGetSleepWindow(
  mode: SleepWindow["mode"],
  time: string,
  timeType: "falls_asleep" | "goes_to_bed" = "falls_asleep",
): Promise<SleepWindow> {
  if (mode === "best") return apiGetBestSleepWindow()
  const params = new URLSearchParams({ mode, time, time_type: timeType })
  return http<SleepWindow>(`/recommendations/sleep-window?${params}`)
}

// Czat z asystentem; każde wysłanie to płatne zapytanie do modelu językowego
export type ChatTurn = { role: "user" | "assistant"; content: string }

export type ChatResponse = {
  answer: string
  intent: string | null
  level: "start" | "osobisty" | null
  evidence: string[] // zdania faktów policzone przez backend, nie przez model
  disclaimer: string
  // llm - odpowiedź modelu, template - z gotowych zdań (model się pomylił),
  // fixed - stała odpowiedź (pytanie spoza tematu), unavailable - model nie działa
  source: "llm" | "template" | "fixed" | "unavailable"
}

export async function apiSendChat(
  message: string,
  history: ChatTurn[],
): Promise<ChatResponse> {
  return http<ChatResponse>("/recommendations/chat", {
    method: "POST",
    body: JSON.stringify({ message, history }),
  })
}

// Tabela wpływu nawyków: wiersz = czynnik, komórka = jeden wynik
export type HabitCell = {
  outcome: string
  result: "wniosek" | "brak_wniosku" | "za_malo_danych"
  diff: string | null // np. "+21 min"; null przy za małej liczbie nocy
  nights_with: number
  nights_without: number
  window: string
}

export type HabitRow = {
  factor: string
  label: string
  cells: HabitCell[]
}

export async function apiGetHabitsTable(): Promise<{ rows: HabitRow[] }> {
  return http<{ rows: HabitRow[] }>("/recommendations/habits")
}
