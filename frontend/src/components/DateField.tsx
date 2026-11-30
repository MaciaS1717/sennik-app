import { useState } from "react"
import { CalendarDays } from "lucide-react"
import { pl } from "date-fns/locale"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { longDayLabel } from "@/lib/dates"

// Pole z datą („Sobota, 1 sierpnia”). Kliknięcie otwiera kalendarz w okienku.
// Przyszłe dni są wyłączone - raport dotyczy nocy, która już minęła.
export function DateField({
  id,
  value,
  onChange,
}: {
  id: string
  value: Date
  onChange: (date: Date) => void
}) {
  const [open, setOpen] = useState(false)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        id={id}
        className="flex h-11 w-full items-center justify-between rounded-3xl border border-input bg-muted px-3 text-left text-base md:h-9 md:text-sm"
      >
        {longDayLabel(value)}
        <CalendarDays className="size-5 text-muted-foreground" />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          mode="single"
          locale={pl}
          selected={value}
          defaultMonth={value}
          disabled={{ after: new Date() }}
          required
          onSelect={(date) => {
            onChange(date)
            setOpen(false)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}
