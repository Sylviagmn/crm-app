"use client";
import type { Lang } from "./i18n";

export function useLang(): Lang {
  if (typeof document === "undefined") return "de";
  return (document.documentElement.dataset.lang as Lang) ?? "de";
}
