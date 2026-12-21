import { MoonIcon, SunIcon } from "lucide-react";
import { setTheme, Theme, useTheme } from "@/app/theme";
import { Button } from "@/components/ui/button";

export function ThemeSwitch() {
  const isDark = useTheme() === Theme.Dark;
  const label = isDark ? "Use the light theme" : "Use the dark theme";

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      onClick={() => setTheme(isDark ? Theme.Light : Theme.Dark)}
    >
      {isDark ? <SunIcon /> : <MoonIcon />}
    </Button>
  );
}
