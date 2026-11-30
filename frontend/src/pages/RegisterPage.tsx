import { useState, type FormEvent } from "react"
import { Mail } from "lucide-react"
import { Link, useNavigate } from "react-router"
import { useAuth } from "@/auth/AuthContext"
import { PasswordInput } from "@/components/PasswordInput"
import { Segmented } from "@/components/Segmented"
import { Stepper } from "@/components/Stepper"
import { AuthLayout } from "@/components/layout/AuthLayout"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

type Gender = "male" | "female"

const GENDERS: { value: Gender; label: string }[] = [
  { value: "male", label: "Mężczyzna" },
  { value: "female", label: "Kobieta" },
]

export default function RegisterPage() {
  const auth = useAuth()
  const navigate = useNavigate()

  // Cały formularz w jednym obiekcie. Wiek trzymamy jako tekst,
  // bo pole liczbowe może być chwilowo puste podczas wpisywania.
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    gender: "male" as Gender,
    age: "",
    latency: 15,
  })
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  // Skrót: zmiana jednego pola w obiekcie formularza.
  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm({ ...form, [key]: value })
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)

    const age = Number(form.age)
    if (form.password.length < 6)
      return setError("Hasło musi mieć co najmniej 6 znaków.")
    if (form.password !== form.confirmPassword)
      return setError("Hasła nie są takie same.")
    if (!Number.isInteger(age) || age < 1 || age > 120)
      return setError("Podaj wiek od 1 do 120 lat.")

    setSaving(true)
    try {
      await auth.register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        gender: form.gender,
        age,
        typical_sleep_latency: form.latency,
      })
      navigate("/", { replace: true })
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Nie udało się założyć konta.",
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <AuthLayout
      title="Załóż konto"
      subtitle="Wiek i czas zasypiania są potrzebne do liczenia snu."
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-5">
        <Field>
          <FieldLabel htmlFor="name">Imię</FieldLabel>
          <Input
            id="name"
            autoComplete="given-name"
            required
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="email">E-mail</FieldLabel>
          <div className="relative">
            <Input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={form.email}
              onChange={(e) => set("email", e.target.value)}
              className="pr-12"
            />
            <Mail className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-muted-foreground" />
          </div>
        </Field>

        <Field>
          <FieldLabel htmlFor="password">Hasło</FieldLabel>
          <PasswordInput
            id="password"
            autoComplete="new-password"
            placeholder="Co najmniej 6 znaków"
            required
            value={form.password}
            onChange={(e) => set("password", e.target.value)}
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="confirmPassword">Powtórz hasło</FieldLabel>
          <PasswordInput
            id="confirmPassword"
            autoComplete="new-password"
            placeholder="Wpisz hasło"
            required
            value={form.confirmPassword}
            onChange={(e) => set("confirmPassword", e.target.value)}
          />
        </Field>

        <Field>
          <FieldLabel>Płeć</FieldLabel>
          <Segmented
            label="Płeć"
            options={GENDERS}
            value={form.gender}
            onChange={(value) => set("gender", value)}
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="age">Wiek</FieldLabel>
          <Input
            id="age"
            type="number"
            inputMode="numeric"
            min={1}
            max={120}
            required
            value={form.age}
            onChange={(e) => set("age", e.target.value)}
          />
        </Field>

        <Field>
          <FieldLabel>Typowy czas zasypiania</FieldLabel>
          <Stepper
            label="Typowy czas zasypiania"
            value={form.latency}
            onChange={(value) => set("latency", value)}
            min={0}
            max={120}
            unit="min"
          />
          <FieldDescription>
            Ile zwykle mija od położenia się do zaśnięcia. Zmienisz go później w
            ustawieniach konta.
          </FieldDescription>
        </Field>

        {error && (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        )}

        <Button type="submit" disabled={saving} className="h-11 text-base">
          {saving ? "Zakładanie konta…" : "Załóż konto"}
        </Button>
      </form>

      <p className="text-center text-muted-foreground">
        Masz już konto?{" "}
        <Link to="/login" className="font-semibold text-primary">
          Zaloguj się
        </Link>
      </p>
    </AuthLayout>
  )
}
