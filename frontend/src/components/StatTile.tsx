// Mały szary kafelek: podpis i liczba, np. „Jakość 5 / 10”
export function StatTile({
  label,
  value,
  outOf,
}: {
  label: string
  value: string | number
  outOf?: number
}) {
  return (
    <div className="flex flex-col gap-1 rounded-2xl bg-muted px-4 py-3">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="text-2xl font-semibold">
        {value}
        {outOf && (
          <span className="text-sm font-normal text-muted-foreground">
            {" "}
            / {outOf}
          </span>
        )}
      </p>
    </div>
  )
}
