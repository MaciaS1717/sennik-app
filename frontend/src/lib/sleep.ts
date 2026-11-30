// Szacowany sen i DayScore w formularzach (raport poranny, edycja wpisu).
// Ten sam wzór co backend (crud/daily_logs.py, _compute_sleep_duration):
// sen = czas w łóżku − (typowy czas zasypiania + dodatkowy czas zasypiania),
// nie mniej niż 0. Backend zapisuje wynik w godzinach, tu liczymy w minutach.

// Minuty od położenia się do pobudki (daty w formacie "2026-08-01T00:11:00").
export function minutesInBed(sleepStart: string, sleepEnd: string): number {
  const ms = new Date(sleepEnd).getTime() - new Date(sleepStart).getTime()
  return Math.round(ms / 60000)
}

export function estimatedSleepMinutes(
  inBed: number,
  typicalLatency: number,
  extraLatency: number,
): number {
  return Math.max(0, inBed - typicalLatency - extraLatency)
}

// DayScore jak w backendzie (crud/daily_logs.py, _compute_day_score):
// 0,25 · jakość snu + 0,25 · energia rano + 0,5 · ocena dnia; brak którejś wartości → null
export function estimatedDayScore(
  quality: number | null,
  energy: number | null,
  dayRating: number | null,
): number | null {
  if (quality === null || energy === null || dayRating === null) return null
  return 0.25 * quality + 0.25 * energy + 0.5 * dayRating
}
