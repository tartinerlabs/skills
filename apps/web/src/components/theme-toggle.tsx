"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";

// Same key as the inline theme script in app/layout.tsx.
const THEME_STORAGE_KEY = "skills-theme";

type Theme = "light" | "dark";

const darkQuery = "(prefers-color-scheme: dark)";

function savedTheme(): Theme | null {
  try {
    const theme = localStorage.getItem(THEME_STORAGE_KEY);
    return theme === "light" || theme === "dark" ? theme : null;
  } catch {
    return null;
  }
}

function applyTheme() {
  document.documentElement.dataset.theme =
    savedTheme() ?? (matchMedia(darkQuery).matches ? "dark" : "light");
}

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributeFilter: ["data-theme"],
  });
  return () => observer.disconnect();
}

function getSnapshot(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function getServerSnapshot(): Theme {
  return "light";
}

const options: Theme[] = ["light", "dark"];

const labels: Record<Theme, string> = { light: "Light", dark: "Dark" };

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  // Re-applies the theme after React's dev remount clears it, and follows the
  // system setting live while no other theme is saved.
  useLayoutEffect(() => {
    applyTheme();
    const media = matchMedia(darkQuery);
    media.addEventListener("change", applyTheme);
    return () => media.removeEventListener("change", applyTheme);
  }, []);

  // Picking the theme the system already uses clears the saved choice, so the
  // page follows the system setting again.
  function choose(next: Theme) {
    const systemTheme: Theme = matchMedia(darkQuery).matches ? "dark" : "light";
    try {
      if (next === systemTheme) {
        localStorage.removeItem(THEME_STORAGE_KEY);
      } else {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      }
    } catch {
      // Storage is unavailable: the choice lasts for this page only.
    }
    document.documentElement.dataset.theme = next;
  }

  // Native radios: one choice, arrow keys move it.
  return (
    <fieldset className="theme-pill m-0 flex gap-1 rounded-full border-0 bg-surface p-1 shadow-field">
      <legend className="sr-only">Theme</legend>
      {options.map((option) => (
        <label
          key={option}
          data-theme-option={option}
          className="type-nav flex min-h-8 cursor-pointer items-center rounded-full px-3 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-focus has-focus-visible:outline-offset-2"
        >
          <input
            type="radio"
            name="theme"
            value={option}
            aria-label={labels[option]}
            checked={theme === option}
            onChange={() => choose(option)}
            className="sr-only"
          />
          /{option}
        </label>
      ))}
    </fieldset>
  );
}
