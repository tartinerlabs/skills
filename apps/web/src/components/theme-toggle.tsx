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

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  // Re-applies the theme after React's dev remount clears it, and follows the
  // system setting live until someone picks a theme here.
  useLayoutEffect(() => {
    applyTheme();
    const media = matchMedia(darkQuery);
    media.addEventListener("change", applyTheme);
    return () => media.removeEventListener("change", applyTheme);
  }, []);

  function choose(next: Theme) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Storage is unavailable: the choice lasts for this page only.
    }
    document.documentElement.dataset.theme = next;
  }

  return (
    <fieldset className="theme-pill m-0 flex gap-1 rounded-full border-0 bg-surface p-1 shadow-field">
      <legend className="sr-only">Theme</legend>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          data-theme-option={option}
          aria-label={`${option} theme`}
          aria-pressed={theme === option}
          onClick={() => choose(option)}
          className="type-nav min-h-8 cursor-pointer rounded-full px-3 transition-colors"
        >
          /{option}
        </button>
      ))}
    </fieldset>
  );
}
