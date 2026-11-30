//morning log
import { http } from "./http"

export type ScreensLastHour = "low" | "medium" | "high"
export type NapType = "none" | "short" | "medium" | "long"

export type MorningLog = {
  date: string
  sleep_start: string
  sleep_latency_extra: number
  sleep_end: string
  sleep_quality: number
  night_awakenings: number
  morning_energy: number
}

export type DailyLogRead = {
  id: number
  user_id: number
  date: string

  sleep_start: string | null
  sleep_latency_extra: number | null
  sleep_end: string | null
  sleep_quality: number | null
  night_awakenings: number | null
  morning_energy: number | null

  day_rating: number | null
  stress_level: number | null
  coffee_last_6h: boolean | null
  alcohol_last_4h: boolean | null
  screens_last_hour: ScreensLastHour | null
  nap_type: NapType | null

  sleep_duration: number | null
  day_score: number | null

  created_at: string
  updated_at: string
}

export async function apiSubmitMorningLog(
  data: MorningLog,
): Promise<DailyLogRead> {
  return http<DailyLogRead>("/daily-logs/morning", {
    method: "POST",
    body: JSON.stringify(data),
  })
}

//evening log
export type EveningLog = {
  date: string
  day_rating: number
  stress_level: number
  coffee_last_6h: boolean
  alcohol_last_4h: boolean
  screens_last_hour: ScreensLastHour
  nap_type: NapType
}

export type DailyLogEveningResponse = {
  //bo wieczorny raport zapisuje dane do 2 wpisow
  today: DailyLogRead
  tomorrow: DailyLogRead
}

// Zapisany wieczór z dnia D, złożony przez backend z wierszy D i D+1.
// Puste pola (null) = tej części raportu jeszcze nie zapisano.
export type SavedEveningLog = {
  [K in keyof EveningLog]: K extends "date" ? string : EveningLog[K] | null
}

export async function apiGetEveningLog(date: string): Promise<SavedEveningLog> {
  return http<SavedEveningLog>(`/daily-logs/evening?date=${date}`)
}

export async function apiSubmitEveningLog(
  data: EveningLog,
): Promise<DailyLogEveningResponse> {
  return http<DailyLogEveningResponse>("/daily-logs/evening", {
    method: "POST",
    body: JSON.stringify(data),
  })
}

// Do edycji wpisu dziennego. Daty wpisu nie można zmienić (backend jej nie przyjmuje).
export type DailyLogUpdate = Partial<{
  sleep_start: string
  sleep_latency_extra: number
  sleep_end: string
  sleep_quality: number
  night_awakenings: number
  morning_energy: number

  day_rating: number
  stress_level: number
  coffee_last_6h: boolean
  alcohol_last_4h: boolean
  screens_last_hour: ScreensLastHour
  nap_type: NapType
}>

export async function apiGetDailyLogsHistory(
  includeToday = false,
  limit = 50,
  offset = 0,
): Promise<DailyLogRead[]> {
  return http<DailyLogRead[]>(
    `/daily-logs/?include_today=${includeToday}&limit=${limit}&offset=${offset}`,
  )
}

export async function apiGetDailyLogDetails(
  logId: number,
): Promise<DailyLogRead> {
  return http<DailyLogRead>(`/daily-logs/${logId}`)
}

export async function apiUpdateDailyLog(
  logId: number,
  data: DailyLogUpdate,
): Promise<DailyLogRead> {
  return http<DailyLogRead>(`/daily-logs/${logId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  })
}
