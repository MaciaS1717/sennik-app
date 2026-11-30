import { useEffect, useState, type FormEvent } from "react"
import {
  AlarmClock,
  BookOpen,
  ChartColumn,
  Coffee,
  MoonStar,
  Send,
  Trash2,
} from "lucide-react"
import { toast } from "sonner"
import { apiSendChat } from "@/api/recommendations"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  clearChat,
  loadChat,
  saveChat,
  type ChatMessage,
} from "@/lib/chatHistory"
import { cn } from "@/lib/utils"

// Gotowe pytania pod rozmową (kliknięcie od razu wysyła)
const SUGGESTIONS = [
  "Jak poprawić sen?",
  "Czy stres mi szkodzi?",
  "Podsumuj mój tydzień",
]

const TOPICS = [
  { icon: ChartColumn, text: "Podsumowanie tygodnia lub miesiąca" },
  { icon: AlarmClock, text: "Kiedy się położyć, żeby wstać o danej godzinie" },
  {
    icon: Coffee,
    text: "Jak nawyki (kawa, alkohol, ekrany, stres) wpływają na Twój sen",
  },
  { icon: BookOpen, text: "Ogólne zalecenia dotyczące snu" },
]

// Limity jak w backendzie (ChatRequest i ChatTurn)
const MESSAGE_MAX = 500
const HISTORY_TURNS = 6
const TURN_MAX = 1000

// Ten sam tekst co DISCLAIMER w backendzie; pokazany od początku, nie po pierwszej odpowiedzi
const DISCLAIMER =
  "Sennik nie jest narzędziem medycznym. Odpowiedzi opierają się na Twoich raportach i ogólnych zaleceniach. Nie są diagnozą."

// Zakładka „Asystent”: rozmowa o śnie na podstawie raportów użytkownika
export default function AssistantPage() {
  const [messages, setMessages] = useState<ChatMessage[]>(loadChat)
  const [draft, setDraft] = useState("")
  const [sending, setSending] = useState(false)

  // Każda zmiana rozmowy trafia od razu do przeglądarki
  useEffect(() => saveChat(messages), [messages])

  // Po nowej wiadomości przewijamy stronę na sam dół: pole wpisywania jest
  // ostatnie, więc tuż nad nim widać najnowszą wiadomość
  useEffect(() => {
    if (messages.length > 0)
      window.scrollTo({
        top: document.documentElement.scrollHeight,
        behavior: "smooth",
      })
  }, [messages.length, sending])

  async function send(text: string) {
    const message = text.trim()
    if (!message || sending) return

    // Do backendu ostatnie wypowiedzi, żeby rozumiał pytania typu „A alkohol?”
    const history = messages.slice(-HISTORY_TURNS).map((turn) => ({
      role: turn.role,
      content: turn.content.slice(0, TURN_MAX),
    }))
    setMessages([...messages, { role: "user", content: message }])
    setDraft("")
    setSending(true)
    try {
      const reply = await apiSendChat(message, history)
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: reply.answer,
          evidence: reply.evidence,
          source: reply.source,
        },
      ])
    } catch (err) {
      // Pytanie wraca do pola, żeby można było wysłać je jeszcze raz
      setMessages((current) => current.slice(0, -1))
      setDraft(message)
      toast.error(
        err instanceof Error ? err.message : "Nie udało się wysłać pytania.",
      )
    } finally {
      setSending(false)
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    send(draft)
  }

  function clear() {
    clearChat()
    setMessages([])
  }

  return (
    <div className="flex flex-col gap-4 xl:grid xl:grid-cols-12 xl:items-start xl:gap-6">
      {/* Na komputerze rozmowa w karcie, na telefonie bez ramki */}
      <section className="flex flex-col gap-4 xl:col-span-8 xl:rounded-4xl xl:bg-card xl:p-6 xl:shadow-md xl:ring-1 xl:ring-foreground/5 xl:dark:ring-foreground/10">
        {messages.length === 0 ? (
          <Welcome />
        ) : (
          <div className="flex justify-end">
            <Button
              variant="ghost"
              size="sm"
              onClick={clear}
              disabled={sending}
            >
              <Trash2 />
              Wyczyść rozmowę
            </Button>
          </div>
        )}

        <div className="flex flex-col gap-4">
          {messages.map((message, index) =>
            message.role === "user" ? (
              <UserBubble key={index} text={message.content} />
            ) : (
              <AssistantBubble key={index} message={message} />
            ),
          )}
          {sending && <Typing />}
        </div>

        {/* Podpowiedzi; na telefonie przewijane w bok */}
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 xl:mx-0 xl:flex-wrap xl:px-0">
          {SUGGESTIONS.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              disabled={sending}
              onClick={() => send(suggestion)}
              className="h-10 shrink-0 rounded-full border bg-background px-4 text-base whitespace-nowrap transition-colors hover:bg-muted disabled:opacity-50"
            >
              {suggestion}
            </button>
          ))}
        </div>

        {/* Pole wiadomości: na telefonie przyklejone nad dolnym paskiem
            (pasek ma 3,75rem + dolny margines bezpieczeństwa ekranu).
            Ujemny margines dolny znosi odstęp ramki zakładek, żeby na końcu
            przewijania pole nie podjeżdżało do góry */}
        <div className="sticky bottom-[calc(3.75rem+max(0.5rem,env(safe-area-inset-bottom)))] -mx-4 -mb-6 flex flex-col gap-3 border-t bg-background px-4 py-3 md:bottom-0 md:-mb-8 xl:static xl:mx-0 xl:mb-0 xl:border-0 xl:bg-transparent xl:p-0">
          <form onSubmit={onSubmit} className="flex items-center gap-3">
            <Input
              aria-label="Pytanie do asystenta"
              placeholder="Zapytaj o swój sen…"
              value={draft}
              maxLength={MESSAGE_MAX}
              onChange={(e) => setDraft(e.target.value)}
              className="h-12 px-5 md:h-12 md:text-base"
            />
            <Button
              type="submit"
              aria-label="Wyślij"
              disabled={sending || !draft.trim()}
              className="size-12 rounded-full [&_svg:not([class*='size-'])]:size-5"
            >
              <Send />
            </Button>
          </form>
          <p className="text-sm text-muted-foreground">{DISCLAIMER}</p>
        </div>
      </section>

      <Card className="hidden xl:col-span-4 xl:flex">
        <CardContent>
          <Topics />
        </CardContent>
      </Card>
    </div>
  )
}

// Lista tematów, o które można zapytać
function Topics() {
  return (
    <div className="flex flex-col gap-4">
      <p className="font-medium text-muted-foreground">O co możesz zapytać</p>
      <ul className="flex flex-col gap-3">
        {TOPICS.map(({ icon: Icon, text }) => (
          <li key={text} className="flex gap-3 text-base">
            <Icon className="mt-0.5 size-5 shrink-0 text-amber-icon" />
            {text}
          </li>
        ))}
      </ul>
      <p className="border-t pt-4 text-sm text-muted-foreground">
        Asystent odpowiada tylko o śnie i Twoich raportach. Liczby bierze z
        Twoich danych.
      </p>
    </div>
  )
}

// Pusta rozmowa: powitanie; na telefonie też lista tematów (tam nie ma bocznej karty)
function Welcome() {
  return (
    <div className="flex flex-col gap-4">
      <AssistantBubble
        message={{
          role: "assistant",
          content:
            "Cześć! Zapytaj mnie o swój sen. Odpowiadam na podstawie Twoich raportów i ogólnych zaleceń.",
        }}
      />
      <Card className="xl:hidden">
        <CardContent>
          <Topics />
        </CardContent>
      </Card>
    </div>
  )
}

function UserBubble({ text }: { text: string }) {
  return (
    <p className="max-w-[85%] self-end rounded-3xl rounded-br-lg bg-primary px-5 py-3 text-base whitespace-pre-line text-primary-foreground">
      {text}
    </p>
  )
}

// Znak asystenta: księżyc na ciemnym kółku
function AssistantAvatar() {
  return (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-hero text-amber md:size-10">
      <MoonStar className="size-5" />
    </span>
  )
}

function AssistantBubble({ message }: { message: ChatMessage }) {
  const unavailable = message.source === "unavailable"
  return (
    <div className="flex items-start gap-3">
      <AssistantAvatar />
      <div
        className={cn(
          "flex min-w-0 flex-1 flex-col gap-3 rounded-3xl rounded-tl-lg border px-5 py-4 text-base",
          unavailable ? "bg-muted text-muted-foreground" : "bg-card",
        )}
      >
        {/* whitespace-pre-line zachowuje akapity z odpowiedzi */}
        <p className="whitespace-pre-line">{message.content}</p>
        {message.evidence && message.evidence.length > 0 && (
          <details open className="border-t pt-3 text-sm">
            <summary className="cursor-pointer font-medium text-muted-foreground">
              Na podstawie Twoich danych
            </summary>
            <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 text-muted-foreground">
              {message.evidence.map((fact) => (
                <li key={fact}>{fact}</li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </div>
  )
}

// Czekanie na odpowiedź: trzy migające kropki
function Typing() {
  return (
    <div
      className="flex items-start gap-3"
      role="status"
      aria-label="Asystent pisze"
    >
      <AssistantAvatar />
      <div className="flex gap-1.5 rounded-3xl rounded-tl-lg border bg-card px-5 py-5">
        {[0, 150, 300].map((delay) => (
          <span
            key={delay}
            className="size-2 animate-bounce rounded-full bg-muted-foreground"
            style={{ animationDelay: `${delay}ms` }}
          />
        ))}
      </div>
    </div>
  )
}
