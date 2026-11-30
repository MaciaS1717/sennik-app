import { http } from "./http"

//login

export type LoginResponse = {
  access_token: string
  token_type: "bearer"
}

export type User = {
  id: number
  email: string
  name: string
  gender: "male" | "female"
  age: number
  typical_sleep_latency: number
}

// Backend logowania (OAuth2) przyjmuje formularz, a nie JSON:
// pola username (= e-mail) i password.
export async function login(
  email: string,
  password: string,
): Promise<LoginResponse> {
  const body = new URLSearchParams()
  body.set("username", email)
  body.set("password", password)

  return http<LoginResponse>("/auth/login", { method: "POST", body })
}

export async function me(): Promise<User> {
  return http<User>("/auth/me")
}

// Ustawienia konta. Każda zmiana poza czasem zasypiania wymaga hasła.

// Typowy czas zasypiania; działa na nowe wpisy, zapisane noce zostają bez zmian
export async function apiUpdateLatency(minutes: number): Promise<User> {
  return http<User>("/auth/me", {
    method: "PATCH",
    body: JSON.stringify({ typical_sleep_latency: minutes }),
  })
}

export async function apiChangePassword(
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  return http<void>("/auth/me/password", {
    method: "POST",
    body: JSON.stringify({
      current_password: currentPassword,
      new_password: newPassword,
    }),
  })
}

// Token zawiera e-mail, więc backend od razu zwraca nowy
export async function apiChangeEmail(
  email: string,
  password: string,
): Promise<LoginResponse> {
  return http<LoginResponse>("/auth/me/email", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  })
}

// Usuwa konto i wszystkie wpisy
export async function apiDeleteAccount(password: string): Promise<void> {
  return http<void>("/auth/me", {
    method: "DELETE",
    body: JSON.stringify({ password }),
  })
}

//register

export type RegisterRequest = {
  email: string
  password: string
  name: string
  gender: "male" | "female"
  age: number
  typical_sleep_latency: number
}

export async function register(data: RegisterRequest): Promise<User> {
  return http<User>("/auth/register", {
    method: "POST",
    body: JSON.stringify(data),
  })
}
