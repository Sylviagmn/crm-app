"use client";
import { useMemo } from "react";
import { t, type Lang, type Translations } from "./i18n";

export function useTranslation(): Translations {
  const lang = (typeof document !== "undefined"
    ? (document.documentElement.dataset.lang as Lang)
    : "de") ?? "de";
  return useMemo(() => t(lang), [lang]);
}
