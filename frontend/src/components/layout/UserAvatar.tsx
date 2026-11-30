import { Avatar, AvatarFallback } from "@/components/ui/avatar"

// Bursztynowe kółko z pierwszą literą imienia.
export function UserAvatar({
  name,
  size = "default",
}: {
  name: string
  size?: "default" | "lg"
}) {
  return (
    <Avatar size={size}>
      <AvatarFallback className="bg-amber font-semibold text-amber-foreground">
        {name.charAt(0).toUpperCase()}
      </AvatarFallback>
    </Avatar>
  )
}
