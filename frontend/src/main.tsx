import React from "react"
import ReactDOM from "react-dom/client"
import { BrowserRouter } from "react-router"
import App from "./App"
import "./index.css"
import { AuthProvider } from "./auth/AuthContext"
import { Toaster } from "./components/ui/sonner"

// Wejście aplikacji: montujemy React i włączamy routing dla całego UI.
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
        {/* Powiadomienia typu „Zapisano” (toast z biblioteki sonner) */}
        <Toaster position="top-center" />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
)

// Service worker potrzebny do instalacji aplikacji na ekranie głównym (public/sw.js)
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js")
}
