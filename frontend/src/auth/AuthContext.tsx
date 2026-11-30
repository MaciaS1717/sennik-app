// AuthContext zarządza globalnym stanem uwierzytelnienia użytkownika.
// Przechowuje informacje o aktualnym użytkowniku i statusie logowania
// oraz udostępnia funkcje login/logout dla całej aplikacji.

import React, { createContext, useContext, useEffect, useState } from "react"
import {
  login as apiLogin,
  me,
  register as apiRegister,
  type RegisterRequest,
  type User,
} from "../api/auth"
import {
  clearAccessToken,
  getAccessToken,
  setAccessToken,
} from "./tokenStorage"

type AuthStatus = "loading" | "authenticated" | "unauthenticated"

type AuthContextValue = {
  status: AuthStatus
  user: User | null
  login: (email: string, password: string) => Promise<void>
  register: (data: RegisterRequest) => Promise<void>
  logout: () => void
  updateUser: (user: User) => void
  replaceToken: (token: string) => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading")
  const [user, setUser] = useState<User | null>(null)

  useEffect(() => {
    const token = getAccessToken()
    if (!token) {
      setStatus("unauthenticated")
      return
    }

    ;(async () => {
      try {
        const currentUser = await me()
        setUser(currentUser)
        setStatus("authenticated")
      } catch {
        clearAccessToken()
        setUser(null)
        setStatus("unauthenticated")
      }
    })()
  }, [])

  async function login(email: string, password: string) {
    setStatus("loading")
    try {
      const { access_token } = await apiLogin(email, password)
      setAccessToken(access_token)

      const currentUser = await me()
      setUser(currentUser)
      setStatus("authenticated")
    } catch (err) {
      clearAccessToken()
      setUser(null)
      setStatus("unauthenticated")
      throw err
    }
  }

  // Rejestracja i od razu logowanie tym samym e-mailem i hasłem.
  async function register(data: RegisterRequest) {
    await apiRegister(data)
    await login(data.email, data.password)
  }

  function logout() {
    clearAccessToken()
    setUser(null)
    setStatus("unauthenticated")
  }

  // Nowe dane konta z odpowiedzi backendu (np. po zmianie czasu zasypiania)
  function updateUser(next: User) {
    setUser(next)
  }

  // Po zmianie e-maila backend wydaje nowy token (stary ma w sobie stary e-mail)
  async function replaceToken(token: string) {
    setAccessToken(token)
    setUser(await me())
  }

  const value: AuthContextValue = {
    status,
    user,
    login,
    register,
    logout,
    updateUser,
    replaceToken,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth musi być użyty wewnątrz <AuthProvider>")
  return ctx
}
