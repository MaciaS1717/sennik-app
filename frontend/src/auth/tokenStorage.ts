//zapisywanie i pobieranie tokenu dostępu z localStorage (przeglądarka)
const TOKEN_KEY = "sennik.access_token"
const SESSION_EXPIRED_KEY = "sennik.session_expired"

export function getAccessToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setAccessToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearAccessToken(): void {
  localStorage.removeItem(TOKEN_KEY)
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
