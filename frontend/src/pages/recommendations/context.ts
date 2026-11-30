import { useOutletContext } from "react-router"
import type { Insights } from "@/api/recommendations"
import type { useApi } from "@/hooks/useApi"

// Wnioski wczytuje układ zakładek (nagłówek potrzebuje liczby nocy),
// a zakładki odczytują te same dane z kontekstu <Outlet />
export type RecommendationsContext = {
  insights: ReturnType<typeof useApi<Insights>>
}

export function useInsights() {
  return useOutletContext<RecommendationsContext>().insights
}
