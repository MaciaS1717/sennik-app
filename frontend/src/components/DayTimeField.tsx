import { Input } from "@/components/ui/input"
import { Segmented } from "./Segmented"

export type DayChoice = "yesterday" | "today"

const DAYS: { value: DayChoice; label: string }[] = [
  { value: "yesterday", label: "wczoraj" },
  { value: "today", label: "dziś" },
]

// Pora z wyborem dnia: przełącznik „wczoraj / dziś” (względem dnia pobudki)
// i zwykłe pole godziny przeglądarki (na telefonie otwiera systemowy zegar).
export function DayTimeField({
  id,
  label,
  day,
  time,
  onDayChange,
  onTimeChange,
}: {
  id: string
  label: string
  day: DayChoice
  time: string
  onDayChange: (day: DayChoice) => void
  onTimeChange: (time: string) => void
}) {
  return (
    <div className="flex flex-col gap-2">
      <Segmented
        label={`${label}: dzień`}
        options={DAYS}
        value={day}
        onChange={onDayChange}
      />
      <Input
        id={id}
        type="time"
        required
        value={time}
        onChange={(e) => onTimeChange(e.target.value)}
      />
    </div>
  )
}
