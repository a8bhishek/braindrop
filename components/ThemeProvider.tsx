"use client";

import { createContext, useContext, useEffect, useState } from "react";

export type Theme = "dark" | "light";

type ThemeContextValue = {
  theme: Theme;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextValue>({
  theme: "dark",
  toggleTheme: () => {},
});

const SCROLL_HIDE_DELAY_MS = 900;

export function ThemeProvider({
  initialTheme,
  children,
}: {
  initialTheme: Theme;
  children: React.ReactNode;
}) {
  const [theme, setTheme] = useState<Theme>(initialTheme);

  useEffect(() => {
    const timers = new Map<Element, ReturnType<typeof setTimeout>>();

    const handleScroll = (event: Event) => {
      const target =
        event.target === document
          ? document.documentElement
          : event.target instanceof Element
            ? event.target
            : null;
      if (!target) return;

      if (target.getAttribute("data-scrolling") !== "true") {
        target.setAttribute("data-scrolling", "true");
      }

      const prevTimer = timers.get(target);
      if (prevTimer) clearTimeout(prevTimer);

      const nextTimer = setTimeout(() => {
        target.removeAttribute("data-scrolling");
        timers.delete(target);
      }, SCROLL_HIDE_DELAY_MS);
      timers.set(target, nextTimer);
    };

    window.addEventListener("scroll", handleScroll, {
      capture: true,
      passive: true,
    });

    return () => {
      window.removeEventListener("scroll", handleScroll, { capture: true });
      for (const [el, timer] of timers.entries()) {
        clearTimeout(timer);
        el.removeAttribute("data-scrolling");
      }
      timers.clear();
    };
  }, []);

  function toggleTheme() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    document.cookie = `braindrop_theme=${next}; path=/; max-age=31536000; samesite=lax`;
  }

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
