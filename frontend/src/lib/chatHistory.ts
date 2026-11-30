import type { ChatResponse } from "@/api/recommendations"

// Historia rozmowy z asystentem: tylko w tej przeglądarce (localStorage),
// czyszczona razem z tokenem przy wylogowaniu
export type ChatMessage = {
  role: "user" | "assistant"
  content: string
  evidence?: string[]
  source?: ChatResponse["source"]
}

const CHAT_KEY = "sennik.chat"
// Starsze wiadomości odpadają, żeby zapis nie rósł bez końca
const MAX_SAVED = 50

export function loadChat(): ChatMessage[] {
  try {
    const saved = localStorage.getItem(CHAT_KEY)
    return saved ? (JSON.parse(saved) as ChatMessage[]) : []
  } catch {
    // uszkodzony zapis albo brak dostępu do localStorage - zaczynamy od nowa
    return []
  }
}

export function saveChat(messages: ChatMessage[]): void {
  try {
    localStorage.setItem(CHAT_KEY, JSON.stringify(messages.slice(-MAX_SAVED)))
  } catch {
    // brak miejsca albo dostępu - rozmowa działa dalej, tylko się nie zapisze
  }
}

export function clearChat(): void {
  localStorage.removeItem(CHAT_KEY)
}
