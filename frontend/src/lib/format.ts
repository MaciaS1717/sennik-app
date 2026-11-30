// Czas w minutach jako tekst po polsku: 431 → "7 h 11 min", 45 → "45 min", 480 → "8 h"
export function formatMinutes(total: number): string {
  const hours = Math.floor(total / 60)
  const minutes = total % 60
  if (hours === 0) return `${minutes} min`
  if (minutes === 0) return `${hours} h`
  return `${hours} h ${minutes} min`
}

// Godzina z backendu bez zera na początku: "07:15" → "7:15", "23:45" bez zmian
export function shortTime(time: string): string {
  return time.replace(/^0(\d)/, "$1")
}

// Ocena z jednym miejscem po przecinku: 5 → "5,0", 6.25 → "6,3"
export function formatScore(value: number): string {
  return value.toFixed(1).replace(".", ",")
}

// Odmiana słowa „noc”: 1 noc, 2-4 noce (ale 12-14 nocy), 5 nocy
export function nightsLabel(count: number): string {
  if (count === 1) return "1 noc"
  const last = count % 10
  const lastTwo = count % 100
  if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14))
    return `${count} noce`
  return `${count} nocy`
}
