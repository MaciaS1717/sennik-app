import { Moon, Sun } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useTheme } from "@/lib/theme"

// Okrągły przycisk księżyc / słońce w górnym pasku telefonu.
// Pokazuje motyw, na który się przełączy.
export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  const dark = theme === "dark"

  return (
    <Button
      variant="ghost"
      size="icon-lg"
      onClick={toggleTheme}
      aria-label={dark ? "Włącz jasny motyw" : "Włącz ciemny motyw"}
      className="text-muted-foreground [&_svg:not([class*='size-'])]:size-6"
    >
      {dark ? <Sun /> : <Moon />}
    </Button>
  )
}
