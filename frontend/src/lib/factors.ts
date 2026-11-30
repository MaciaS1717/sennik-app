import {
  Activity,
  Bed,
  CalendarDays,
  Coffee,
  Hourglass,
  Monitor,
  Wine,
  type LucideIcon,
} from "lucide-react"

// Czynniki porównywane w rekomendacjach (nazwy jak w
// backend/services/recommendations/compare.py, FACTORS):
// krótka nazwa, ikona i podpisy dwóch grup nocy
export const FACTORS: Record<
  string,
  { name: string; icon: LucideIcon; with: string; without: string }
> = {
  coffee: { name: "Kawa", icon: Coffee, with: "Z kawą", without: "Bez kawy" },
  alcohol: {
    name: "Alkohol",
    icon: Wine,
    with: "Z alkoholem",
    without: "Bez alkoholu",
  },
  screens_high: {
    name: "Dużo ekranów",
    icon: Monitor,
    with: "Dużo ekranów",
    without: "Mniej ekranów",
  },
  nap_long: {
    name: "Długa drzemka",
    icon: Bed,
    with: "Z długą drzemką",
    without: "Bez niej",
  },
  stress_high: {
    name: "Wysoki stres",
    icon: Activity,
    with: "Wysoki stres",
    without: "Niższy stres",
  },
  is_weekend: {
    name: "Weekend",
    icon: CalendarDays,
    with: "Weekend",
    without: "Dni robocze",
  },
  short_sleep_6h: {
    name: "Sen < 6 h",
    icon: Hourglass,
    with: "Sen < 6 h",
    without: "Dłuższy sen",
  },
  short_sleep_7h: {
    name: "Sen < 7 h",
    icon: Hourglass,
    with: "Sen < 7 h",
    without: "Dłuższy sen",
  },
}

// Wyniki porównań (OUTCOMES w compare.py), w kolejności kolumn tabeli
export const OUTCOMES: Record<string, { short: string; long: string }> = {
  latency_extra: {
    short: "Zasypianie",
    long: "Dodatkowy czas zasypiania, średnio",
  },
  awakenings: { short: "Wybudzenia", long: "Wybudzenia w nocy, średnio" },
  quality: { short: "Jakość snu", long: "Jakość snu, średnio" },
  duration: { short: "Długość snu", long: "Długość snu, średnio" },
  energy: { short: "Energia rano", long: "Energia rano, średnio" },
  day_rating: { short: "Ocena dnia", long: "Ocena dnia, średnio" },
}
