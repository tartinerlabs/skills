"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

type Theme = "light" | "dark";

const options: Theme[] = ["light", "dark"];

const labels: Record<Theme, string> = { light: "Light", dark: "Dark" };

const icons = { light: Sun, dark: Moon };

function subscribe() {
  return () => {};
}

export function ThemeToggle() {
  const { resolvedTheme, systemTheme, setTheme } = useTheme();
  // The theme is unknown on the server, so the radios stay unchecked until
  // hydration; the highlighted side comes from <html data-theme> in CSS.
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  // Picking the theme the system already uses goes back to following the
  // system setting.
  function choose(next: Theme) {
    setTheme(next === systemTheme ? "system" : next);
  }

  // Native radios: one choice, arrow keys move it.
  return (
    <fieldset className="theme-pill m-0 flex gap-1 rounded-full border-0 bg-surface p-1 shadow-field">
      <legend className="sr-only">Theme</legend>
      {options.map((option) => {
        const Icon = icons[option];
        return (
          <label
            key={option}
            data-theme-option={option}
            className="type-nav flex min-h-8 cursor-pointer items-center gap-2 rounded-full px-3 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-focus has-focus-visible:outline-offset-2"
          >
            <input
              type="radio"
              name="theme"
              value={option}
              aria-label={labels[option]}
              checked={mounted && resolvedTheme === option}
              onChange={() => choose(option)}
              className="sr-only"
            />
            <Icon />
            <span className="max-sm:hidden">/{option}</span>
          </label>
        );
      })}
    </fieldset>
  );
}
