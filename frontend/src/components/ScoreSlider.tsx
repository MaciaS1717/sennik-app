import { Slider } from "@/components/ui/slider"

// Suwak oceny 1-10 z wartością po prawej („5 / 10”)
// i opisami skrajnych wartości pod spodem.
export function ScoreSlider({
  label,
  value,
  onChange,
  lowLabel,
  highLabel,
}: {
  label: string
  value: number
  onChange: (value: number) => void
  lowLabel: string
  highLabel: string
}) {
  return (
    <div className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2">
      {/* Slider przyjmuje tablicę (może mieć kilka uchwytów), u nas jest jeden */}
      <Slider
        aria-label={label}
        min={1}
        max={10}
        step={1}
        value={[value]}
        onValueChange={(v) => onChange(Array.isArray(v) ? v[0] : v)}
      />
      <p className="text-2xl font-semibold">
        {value}
        <span className="text-sm font-normal text-muted-foreground"> / 10</span>
      </p>
      <div className="flex justify-between text-sm text-muted-foreground">
        <span>{lowLabel}</span>
        <span>{highLabel}</span>
      </div>
    </div>
  )
}
