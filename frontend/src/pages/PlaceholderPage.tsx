import { FormLayout } from "@/components/layout/FormLayout"

// Tymczasowa strona dla adresów, których widoki jeszcze nie powstały.
// asForm: pokaż w układzie formularza (strzałka wstecz, bez dolnego paska).
export default function PlaceholderPage({
  title,
  asForm = false,
}: {
  title: string
  asForm?: boolean
}) {
  const note = <p className="text-muted-foreground">Ta strona powstaje.</p>

  if (asForm)
    return (
      <FormLayout title={title} back={{ to: "/", label: "Panel" }}>
        {note}
      </FormLayout>
    )

  return (
    <div className="flex flex-col gap-2 px-4 py-6 md:px-8 md:py-8">
      <h1 className="text-3xl font-bold">{title}</h1>
      {note}
    </div>
  )
}
