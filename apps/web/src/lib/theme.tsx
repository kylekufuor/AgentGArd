"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

type Theme = "light" | "dark";

const ThemeContext = createContext<{ theme: Theme; toggle: () => void }>({
  theme: "dark",
  toggle: () => {},
});

export function ThemeProvider({ children, defaultTheme }: { children: ReactNode; defaultTheme?: Theme }) {
  const [theme, setTheme] = useState<Theme>(defaultTheme ?? "dark");

  useEffect(() => {
    const saved = localStorage.getItem("agentgard-theme") as Theme | null;
    if (saved && saved !== theme) {
      setTheme(saved);
      applyTheme(saved);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function applyTheme(t: Theme) {
    const el = document.documentElement;
    el.classList.toggle("dark", t === "dark");
    el.setAttribute("data-theme", t);
  }

  const toggle = async () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    applyTheme(next);
    localStorage.setItem("agentgard-theme", next);
    try {
      await fetch("/api/user/theme", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theme: next }),
      });
    } catch {
      // Non-critical — localStorage is the primary source
    }
  };

  return <ThemeContext.Provider value={{ theme, toggle }}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
