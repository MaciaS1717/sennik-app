import { useSyncExternalStore } from "react"

// Jasny / ciemny motyw. Ciemny włącza klasa "dark" na <html>,
// a wybór zapamiętujemy w przeglądarce. Domyślnie jasny.
// Ten sam klucz czyta skrypt w index.html przed pierwszym rysowaniem strony.
const THEME_KEY = "sennik.theme"

export type Theme = "light" | "dark"

// Komponenty, które pokazują motyw (przełączniki), zapisują się tutaj,
// żeby po zmianie wszystkie odświeżyły się naraz.
const listeners = new Set<() => void>()

export function getTheme(): Theme {
  return localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light"
}

export function setTheme(theme: Theme): void {
  localStorage.setItem(THEME_KEY, theme)
  document.documentElement.classList.toggle("dark", theme === "dark")
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

// Hook dla komponentów: aktualny motyw i funkcja przełączająca.
export function useTheme() {
  const theme = useSyncExternalStore(subscribe, getTheme)
  const toggleTheme = () => setTheme(theme === "dark" ? "light" : "dark")
  return { theme, toggleTheme }
}
