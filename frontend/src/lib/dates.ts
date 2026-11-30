import { addDays, format, parseISO } from "date-fns"
import { pl } from "date-fns/locale"

// Daty zawsze w czasie lokalnym. Nie używamy toISOString(), bo zamienia
// czas na UTC i tuż po północy dawałby poprzedni dzień.

// Data w formacie backendu, np. "2026-08-01"
export function toIsoDate(date: Date): string {
  return format(date, "yyyy-MM-dd")
}

// Data i godzina w formacie backendu (bez strefy czasowej),
// np. dzień 2026-08-01 + "00:11" → "2026-08-01T00:11:00"
export function toLocalDateTime(day: Date, time: string): string {
  return `${toIsoDate(day)}T${time}:00`
}

// "Sobota, 1 sierpnia"
export function longDayLabel(date: Date): string {
  const text = format(date, "EEEE, d MMMM", { locale: pl })
  return text.charAt(0).toUpperCase() + text.slice(1)
}

// Nazwy dni w odmianie: „z piątku”, „na sobotę”. date-fns daje tylko
// mianownik („piątek”), więc odmiany wpisujemy ręcznie (0 = niedziela).
const DAY_FROM = [
  "niedzieli",
  "poniedziałku",
  "wtorku",
  "środy",
  "czwartku",
  "piątku",
  "soboty",
]
const DAY_TO = [
  "niedzielę",
  "poniedziałek",
  "wtorek",
  "środę",
  "czwartek",
  "piątek",
  "sobotę",
]

// Noc kończąca się w dniu pobudki, np. "z piątku na sobotę", "ze środy na czwartek"
export function nightLabel(wakeDay: Date): string {
  const from = DAY_FROM[addDays(wakeDay, -1).getDay()]
  const preposition = from === "środy" ? "ze" : "z"
  return `${preposition} ${from} na ${DAY_TO[wakeDay.getDay()]}`
}

// Data z backendu jako dzień lokalny: "2026-08-01" → 1 sierpnia, 00:00
export function fromIsoDate(text: string): Date {
  return parseISO(text)
}

const SHORT_DAYS = ["Nd", "Pn", "Wt", "Śr", "Cz", "Pt", "Sb"]

// Skrót dnia tygodnia, np. "Sb"
export function shortDayName(date: Date): string {
  return SHORT_DAYS[date.getDay()]
}
