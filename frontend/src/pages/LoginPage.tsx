import { useEffect, useState, type FormEvent } from "react"
import { Mail } from "lucide-react"
import { Link, useLocation, useNavigate } from "react-router"
import { useAuth } from "@/auth/AuthContext"
import { clearSessionExpired, isSessionExpired } from "@/auth/tokenStorage"
import { PasswordInput } from "@/components/PasswordInput"
import { AuthLayout } from "@/components/layout/AuthLayout"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

type LocationState = { from?: { pathname: string } }

export default function LoginPage() {
  const auth = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  // Strona, na którą użytkownik chciał wejść przed logowaniem (RequireAuth ją zapisuje).
  const from = (location.state as LocationState | null)?.from?.pathname ?? "/"

  const [form, setForm] = useState({ email: "", password: "" })
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  // Komunikat o wygasłej sesji: czytamy znacznik raz przy wejściu na stronę,
  // a po pierwszym narysowaniu go usuwamy.
  const [sessionExpired] = useState(isSessionExpired)
  useEffect(() => clearSessionExpired(), [])

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setSaving(true)
    try {
      await auth.login(form.email.trim(), form.password)
      navigate(from, { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nie udało się zalogować.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <AuthLayout title="Zaloguj się" subtitle="Witaj z powrotem.">
      {sessionExpired && !error && (
        <p role="status" className="rounded-2xl bg-accent px-4 py-3">
          Sesja wygasła, zaloguj się ponownie.
        </p>
      )}

      <form onSubmit={onSubmit} className="flex flex-col gap-5">
        <Field>
          <FieldLabel htmlFor="email">E-mail</FieldLabel>
          <div className="relative">
            <Input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="pr-12"
            />
            <Mail className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-muted-foreground" />
          </div>
        </Field>

        <Field>
          <FieldLabel htmlFor="password">Hasło</FieldLabel>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            required
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </Field>

        {error && (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        )}

        <Button type="submit" disabled={saving} className="h-11 text-base">
          {saving ? "Logowanie…" : "Zaloguj się"}
        </Button>
      </form>

      <p className="text-center text-muted-foreground">
        Nie masz konta?{" "}
        <Link to="/register" className="font-semibold text-primary">
          Zarejestruj się
        </Link>
      </p>
    </AuthLayout>
  )
}
