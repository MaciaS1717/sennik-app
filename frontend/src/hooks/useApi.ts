import { useEffect, useState } from "react"

// Wczytuje dane z backendu raz, po pokazaniu komponentu.
// `load` musi być stałą funkcją (zdefiniowaną poza komponentem),
// inaczej zapytanie szłoby przy każdym odświeżeniu widoku.
export function useApi<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Po opuszczeniu strony spóźniona odpowiedź nie zmienia już stanu
    let active = true
    load()
      .then((result) => active && setData(result))
      .catch(
        (err) =>
          active && setError(err instanceof Error ? err.message : "Błąd"),
      )
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [load])

  return { data, error, loading }
}
