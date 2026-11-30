import { ChartColumn, History, House, Lightbulb } from "lucide-react"

// Cztery główne strony: w menu bocznym (komputer) i w dolnym pasku (telefon).
// "end: true" - pozycja jest aktywna tylko na dokładnie tym adresie
// (inaczej "/" świeciłby się na każdej stronie).
export const NAV_ITEMS = [
  { to: "/", label: "Panel", icon: House, end: true },
  { to: "/history", label: "Historia", icon: History, end: false },
  { to: "/statistics", label: "Statystyki", icon: ChartColumn, end: false },
  {
    to: "/recommendations",
    label: "Rekomendacje",
    icon: Lightbulb,
    end: false,
  },
]
