import { useState, type FormEvent, type ReactNode } from "react"
import { Lock, Mail, Moon, Trash2 } from "lucide-react"
import { toast } from "sonner"
import {
  apiChangeEmail,
  apiChangePassword,
  apiDeleteAccount,
  apiUpdateLatency,
  type User,
} from "@/api/auth"
import { useAuth } from "@/auth/AuthContext"
import { PasswordInput } from "@/components/PasswordInput"
import { Stepper } from "@/components/Stepper"
import { FormLayout } from "@/components/layout/FormLayout"
import { UserAvatar } from "@/components/layout/UserAvatar"
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

const PASSWORD_MIN = 6

// Przycisk zapisu w karcie: na telefonie na całą szerokość, na komputerze z prawej
const SUBMIT = "h-11 w-full text-base md:w-fit md:self-end md:px-6"

function errorText(err: unknown, fallback: string) {
  return err instanceof Error ? err.message : fallback
}

// Strona Konto: cztery niezależne karty, każda wysyła własne żądanie
export default function AccountPage() {
  const { user } = useAuth()
  if (!user) return null

  return (
    <FormLayout
      title="Konto"
      subtitle={`${user.name} · ${user.email}`}
      back={{ to: "/", label: "Panel" }}
    >
      {/* Telefon: imię i e-mail pod paskiem (na komputerze są w podtytule) */}
      <div className="flex items-center gap-4 md:hidden">
        <UserAvatar name={user.name} size="lg" />
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold">{user.name}</p>
          <p className="truncate text-muted-foreground">{user.email}</p>
        </div>
      </div>

      {/* Komputer: dwie kolumny; telefon: karty jedna pod drugą */}
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start lg:gap-6">
        <div className="flex flex-col gap-4 lg:gap-6">
          <LatencyCard user={user} />
          <EmailCard user={user} />
        </div>
        <div className="flex flex-col gap-4 lg:gap-6">
          <PasswordCard />
          <DeleteCard user={user} />
        </div>
      </div>
    </FormLayout>
  )
}

// Wspólny wygląd karty: ikona i nazwa u góry, potem pola
function AccountCard({
  icon,
  title,
  danger = false,
  children,
}: {
  icon: ReactNode
  title: string
  danger?: boolean
  children: ReactNode
}) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-4">
        <p
          className={cn(
            "flex items-center gap-2 font-medium text-muted-foreground [&_svg]:size-5",
            danger && "[&_svg]:text-destructive",
          )}
        >
          {icon}
          {title}
        </p>
        {children}
      </CardContent>
    </Card>
  )
}

function ErrorText({ error }: { error: string | null }) {
  if (!error) return null
  return (
    <p role="alert" className="text-destructive">
      {error}
    </p>
  )
}

function LatencyCard({ user }: { user: User }) {
  const { updateUser } = useAuth()
  const [latency, setLatency] = useState(user.typical_sleep_latency)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSaving(true)
    try {
      updateUser(await apiUpdateLatency(latency))
      toast.success("Zapisano czas zasypiania")
    } catch (err) {
      setError(errorText(err, "Nie udało się zapisać."))
    } finally {
      setSaving(false)
    }
  }

  return (
    <AccountCard icon={<Moon />} title="Sen">
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <Field>
          <FieldLabel>Typowy czas zasypiania</FieldLabel>
          <Stepper
            label="Typowy czas zasypiania"
            value={latency}
            onChange={setLatency}
            min={0}
            max={120}
            unit="min"
          />
          <FieldDescription>
            Ile zwykle mija od położenia się do zaśnięcia. Aplikacja odejmuje go
            od czasu w łóżku, gdy liczy długość snu; w raporcie porannym
            dopisujesz tylko to, co dłużej niż zwykle. Zmiana dotyczy nowych
            wpisów, zapisane noce zostają bez zmian.
          </FieldDescription>
        </Field>
        <ErrorText error={error} />
        <Button
          type="submit"
          disabled={saving || latency === user.typical_sleep_latency}
          className={SUBMIT}
        >
          Zapisz
        </Button>
      </form>
    </AccountCard>
  )
}

function EmailCard({ user }: { user: User }) {
  const { replaceToken } = useAuth()
  const [email, setEmail] = useState(user.email)
  const [password, setPassword] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSaving(true)
    try {
      const { access_token } = await apiChangeEmail(email.trim(), password)
      // Stary token przestał działać razem ze starym adresem
      await replaceToken(access_token)
      setPassword("")
      toast.success("Zmieniono adres e-mail")
    } catch (err) {
      setError(errorText(err, "Nie udało się zmienić adresu."))
    } finally {
      setSaving(false)
    }
  }

  return (
    <AccountCard icon={<Mail />} title="Adres e-mail">
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <Field>
          <FieldLabel htmlFor="newEmail">Nowy adres e-mail</FieldLabel>
          <Input
            id="newEmail"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="emailPassword">Hasło</FieldLabel>
          <PasswordInput
            id="emailPassword"
            autoComplete="current-password"
            placeholder="Wpisz hasło"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <FieldDescription>
            Dla bezpieczeństwa potwierdź zmianę hasłem.
          </FieldDescription>
        </Field>
        <ErrorText error={error} />
        <Button
          type="submit"
          disabled={saving || email.trim() === user.email}
          className={SUBMIT}
        >
          Zmień e-mail
        </Button>
      </form>
    </AccountCard>
  )
}

const EMPTY_PASSWORDS = { current: "", next: "", repeat: "" }

function PasswordCard() {
  const [form, setForm] = useState(EMPTY_PASSWORDS)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function set(key: keyof typeof EMPTY_PASSWORDS, value: string) {
    setForm({ ...form, [key]: value })
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (form.next.length < PASSWORD_MIN)
      return setError(
        `Nowe hasło musi mieć co najmniej ${PASSWORD_MIN} znaków.`,
      )
    if (form.next !== form.repeat) return setError("Hasła nie są takie same.")

    setSaving(true)
    try {
      await apiChangePassword(form.current, form.next)
      setForm(EMPTY_PASSWORDS)
      toast.success("Zmieniono hasło")
    } catch (err) {
      setError(errorText(err, "Nie udało się zmienić hasła."))
    } finally {
      setSaving(false)
    }
  }

  return (
    <AccountCard icon={<Lock />} title="Hasło">
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <Field>
          <FieldLabel htmlFor="currentPassword">Obecne hasło</FieldLabel>
          <PasswordInput
            id="currentPassword"
            autoComplete="current-password"
            placeholder="Wpisz hasło"
            required
            value={form.current}
            onChange={(e) => set("current", e.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="newPassword">Nowe hasło</FieldLabel>
          <PasswordInput
            id="newPassword"
            autoComplete="new-password"
            placeholder={`Co najmniej ${PASSWORD_MIN} znaków`}
            required
            value={form.next}
            onChange={(e) => set("next", e.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="repeatPassword">Powtórz nowe hasło</FieldLabel>
          <PasswordInput
            id="repeatPassword"
            autoComplete="new-password"
            placeholder="Wpisz hasło"
            required
            value={form.repeat}
            onChange={(e) => set("repeat", e.target.value)}
          />
        </Field>
        <ErrorText error={error} />
        <Button type="submit" disabled={saving} className={SUBMIT}>
          Zmień hasło
        </Button>
      </form>
    </AccountCard>
  )
}

// Usunięcie konta: przycisk otwiera okno, w którym trzeba wpisać hasło
function DeleteCard({ user }: { user: User }) {
  const { logout } = useAuth()
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState("")
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Zamknięcie okna czyści hasło i błąd
  function onOpenChange(next: boolean) {
    setOpen(next)
    if (!next) {
      setPassword("")
      setError(null)
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setDeleting(true)
    try {
      await apiDeleteAccount(password)
      toast.success("Konto zostało usunięte")
      // Czyści token i historię czatu; strona logowania pokaże się sama
      logout()
    } catch (err) {
      setError(errorText(err, "Nie udało się usunąć konta."))
      setDeleting(false)
    }
  }

  return (
    <AccountCard icon={<Trash2 />} title="Usuń konto" danger>
      <p className="text-base text-muted-foreground">
        Usunięcie konta kasuje Twoje dane logowania i wszystkie raporty, a z
        nimi statystyki i wnioski. Tego nie da się cofnąć.
      </p>
      <AlertDialog open={open} onOpenChange={onOpenChange}>
        <AlertDialogTrigger
          render={
            <Button
              variant="outline"
              className={cn(
                SUBMIT,
                "border-destructive text-destructive hover:bg-destructive/10 hover:text-destructive dark:border-destructive",
              )}
            />
          }
        >
          Usuń konto
        </AlertDialogTrigger>
        <AlertDialogContent>
          <form onSubmit={onSubmit} className="flex flex-col gap-4">
            <AlertDialogTitle>Usunąć konto?</AlertDialogTitle>
            <AlertDialogDescription>
              Usuniemy konto {user.email} i wszystkie Twoje raporty. Tego nie da
              się cofnąć. Wpisz hasło, żeby potwierdzić.
            </AlertDialogDescription>
            <Field>
              <FieldLabel htmlFor="deletePassword">Hasło</FieldLabel>
              <PasswordInput
                id="deletePassword"
                autoComplete="current-password"
                placeholder="Wpisz hasło"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </Field>
            <ErrorText error={error} />
            <AlertDialogFooter>
              <AlertDialogClose
                render={
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 text-base"
                  />
                }
              >
                Anuluj
              </AlertDialogClose>
              <Button
                type="submit"
                disabled={deleting || !password}
                className="h-11 bg-destructive text-base text-destructive-foreground hover:bg-destructive/90"
              >
                Usuń konto na zawsze
              </Button>
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>
    </AccountCard>
  )
}
