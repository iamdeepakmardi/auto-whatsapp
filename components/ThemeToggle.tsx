// components/ThemeToggle.tsx
"use client";

import { useEffect } from "react";

export default function ThemeToggle() {
  useEffect(() => {
    // Ensure dark class is completely removed
    document.documentElement.classList.remove("dark");
    localStorage.removeItem("theme");
  }, []);

  return null;
}
