import { Minus, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"

// Licznik −/+ dla liczb całkowitych (np. czas zasypiania, wybudzenia).
// Wartość zmienia się tylko przyciskami, więc nie da się wpisać czegoś spoza zakresu.
export function Stepper({
  value,
  onChange,
  min,
  max,
  step = 1,
  unit,
  label,
}: {
  value: number
  onChange: (value: number) => void
  min: number
  max: number
  step?: number
  unit?: string
  label: string
}) {
  return (
    <div className="flex items-center gap-2" role="group" aria-label={label}>
      <Button
        type="button"
        variant="outline"
        size="icon-lg"
        className="size-11"
        onClick={() => onChange(Math.max(min, value - step))}
        disabled={value <= min}
        aria-label="Mniej"
      >
        <Minus />
      </Button>
      {/* aria-live: czytnik ekranu ogłosi nową wartość po kliknięciu */}
      <span
        aria-live="polite"
        className="min-w-24 text-center text-2xl font-semibold"
      >
        {value}
        {unit && ` ${unit}`}
      </span>
      <Button
        type="button"
        variant="outline"
        size="icon-lg"
        className="size-11"
        onClick={() => onChange(Math.min(max, value + step))}
        disabled={value >= max}
        aria-label="Więcej"
      >
        <Plus />
      </Button>
    </div>
  )
}
