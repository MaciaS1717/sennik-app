import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

// Przełącznik kilku opcji w jednym pasku (np. Mężczyzna / Kobieta,
// wczoraj / dziś). Wybrana opcja to białe „pole” na szarym torze.
// Dla czytników ekranu to grupa przycisków radiowych.
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: ReactNode }[]
  value: T
  onChange: (value: T) => void
  label: string
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="grid auto-cols-fr grid-flow-col gap-1 rounded-full bg-muted p-1"
    >
      {options.map((option) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              "h-10 rounded-full text-base text-muted-foreground transition-colors md:h-9",
              selected &&
                "bg-card font-medium text-foreground shadow-sm dark:bg-input",
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
