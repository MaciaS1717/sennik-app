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
