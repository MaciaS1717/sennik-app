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
