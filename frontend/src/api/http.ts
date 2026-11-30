import {
  clearAccessToken,
  getAccessToken,
  markSessionExpired,
} from "../auth/tokenStorage"

// Błąd z backendu: kod HTTP i komunikat gotowy do pokazania użytkownikowi.
export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

// FastAPI zwraca błąd jako { "detail": ... }.
// Tekst (nasze komunikaty po polsku) pokazujemy wprost.
// Lista to błędy walidacji Pydantic (po angielsku), więc zamieniamy ją na ogólny komunikat.
async function errorMessage(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { detail?: unknown }
    if (typeof data.detail === "string") return data.detail
    if (Array.isArray(data.detail)) return "Sprawdź wpisane wartości."
  } catch {
    // odpowiedź bez JSON-a - niżej ogólny komunikat
  }
  return `Błąd serwera (${res.status}).`
}

// Wspólna funkcja do rozmowy z backendem. Ścieżka bez /api, np. http("/auth/me").
export async function http<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getAccessToken()
  const headers = new Headers(init?.headers)
  // JSON wysyłamy jako tekst; formularz logowania (URLSearchParams) ustawia nagłówek sam.
  if (typeof init?.body === "string") {
    headers.set("Content-Type", "application/json")
  }
  if (token) headers.set("Authorization", `Bearer ${token}`)

  let res: Response
  try {
    res = await fetch(`/api${path}`, { ...init, headers })
  } catch {
    throw new ApiError(0, "Brak połączenia z serwerem.")
  }

  // Token wygasł albo jest nieważny: czyścimy go i wracamy do logowania.
  if (res.status === 401 && token) {
    clearAccessToken()
    markSessionExpired()
    window.location.assign("/login")
  }

  if (!res.ok) {
    throw new ApiError(res.status, await errorMessage(res))
  }

  // 204 = sukces bez treści (np. usunięcie)
  if (res.status === 204) return undefined as T

  return (await res.json()) as T
}
