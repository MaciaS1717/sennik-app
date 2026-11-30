//zapisywanie i pobieranie tokenu dostępu z localStorage (przeglądarka)
import { clearChat } from "@/lib/chatHistory"

const TOKEN_KEY = "sennik.access_token"
const SESSION_EXPIRED_KEY = "sennik.session_expired"

export function getAccessToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setAccessToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token)
}

// Koniec sesji (wylogowanie, wygasły token): razem z tokenem znika
// historia czatu, żeby następna osoba na tym komputerze jej nie zobaczyła
export function clearAccessToken(): void {
  localStorage.removeItem(TOKEN_KEY)
  clearChat()
}

// Znacznik „sesja wygasła” dla strony logowania. sessionStorage znika
// po zamknięciu karty. Strona logowania czyta znacznik, a potem go usuwa,
// więc komunikat pokaże się raz.
export function markSessionExpired(): void {
  sessionStorage.setItem(SESSION_EXPIRED_KEY, "1")
}

export function isSessionExpired(): boolean {
  return sessionStorage.getItem(SESSION_EXPIRED_KEY) === "1"
}

export function clearSessionExpired(): void {
  sessionStorage.removeItem(SESSION_EXPIRED_KEY)
}
