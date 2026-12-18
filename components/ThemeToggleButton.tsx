"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "./ThemeProvider";

export default function ThemeToggleButton({
  className = "",
  iconClassName = "w-4 h-4",
}: {
  className?: string;
  iconClassName?: string;
}) {
  const { theme, toggleTheme } = useTheme();
  const label =
    theme === "dark" ? "Switch to light mode" : "Switch to dark mode";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={label}
      aria-label={label}
      className={`inline-flex items-center justify-center p-1.5 rounded-lg border border-bd-border bg-bd-surface/60 text-bd-text-muted hover:text-bd-text hover:bg-bd-surface-hover cursor-pointer transition-colors ${className}`}
    >
      {theme === "dark" ? (
        <Sun className={`${iconClassName} text-amber-400`} />
      ) : (
        <Moon className={`${iconClassName} text-bd-accent`} />
      )}
    </button>
  );
}
