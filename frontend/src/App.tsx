import { Routes, Route, Navigate } from "react-router"
import { RequireAuth } from "./auth/RequireAuth.tsx"
import { AppLayout } from "./components/layout/AppLayout.tsx"
import { PageLayout } from "./components/layout/PageLayout.tsx"
import HomePage from "./pages/HomePage.tsx"
import LoginPage from "./pages/LoginPage.tsx"
import RegisterPage from "./pages/RegisterPage.tsx"
import MorningLogPage from "./pages/MorningLogPage.tsx"
import EveningLogPage from "./pages/EveningLogPage.tsx"
import HistoryPage from "./pages/HistoryPage.tsx"
import EditLogPage from "./pages/EditLogPage.tsx"
import StatisticsPage from "./pages/StatisticsPage.tsx"
import PlaceholderPage from "./pages/PlaceholderPage.tsx"

// Trasy aplikacji. Trasa bez "path", ale z "element", to układ:
// rysuje ramę, a strony z tras w środku trafiają w jej <Outlet />.
export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Po zalogowaniu: menu boczne na komputerze */}
      <Route
        element={
          <RequireAuth>
            <AppLayout />
          </RequireAuth>
        }
      >
        {/* Zwykłe strony: na telefonie górny i dolny pasek */}
        <Route element={<PageLayout />}>
          <Route index element={<HomePage />} />
          <Route path="history" element={<HistoryPage />} />
          <Route path="statistics" element={<StatisticsPage />} />
          <Route
            path="recommendations"
            element={<PlaceholderPage title="Rekomendacje · Wnioski" />}
          />
          <Route
            path="recommendations/calculator"
            element={<PlaceholderPage title="Rekomendacje · Kalkulator snu" />}
          />
          <Route
            path="recommendations/assistant"
            element={<PlaceholderPage title="Rekomendacje · Asystent" />}
          />
        </Route>

        {/* Formularze: na telefonie pełny ekran ze strzałką wstecz */}
        <Route path="morning" element={<MorningLogPage />} />
        <Route path="evening" element={<EveningLogPage />} />
        <Route path="history/:id" element={<EditLogPage />} />
        <Route
          path="account"
          element={<PlaceholderPage title="Ustawienia konta" asForm />}
        />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
