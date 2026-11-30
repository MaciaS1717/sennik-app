import { Moon } from "lucide-react"

// Logo: bursztynowy księżyc i nazwa. Kolor napisu dziedziczy po otoczeniu.
// Na jasnym tle (górny pasek telefonu) księżyc ma ciemniejszy bursztyn,
// bo jasny byłby słabo widoczny; w ciemnym menu - zwykły bursztyn.
export function Logo({ inSidebar = false }: { inSidebar?: boolean }) {
  return (
    <span className="flex items-center gap-2 text-xl font-bold">
      <Moon
        className={inSidebar ? "size-6 text-amber" : "size-6 text-amber-icon"}
      />
      Sennik
    </span>
  )
}
