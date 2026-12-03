"use client";

import React from "react";
import { Moon, Sun } from "lucide-react";
import { useStore } from "./StoreProvider";

export function ThemeToggleFab() {
  const { theme, toggleTheme } = useStore();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={
        theme === "dark" ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"
      }
      title={theme === "dark" ? "Chế độ sáng" : "Chế độ tối"}
      className="fixed bottom-4 right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full border border-cyan-400/60 bg-[var(--surface)] text-[var(--amber)] shadow-[0_0_20px_rgba(37,244,238,0.35)] transition-transform hover:scale-110 active:scale-95"
    >
      {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </button>
  );
}
