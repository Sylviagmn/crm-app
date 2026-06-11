import { headers, cookies } from "next/headers";
import type { Lang } from "./i18n";

const VALID_LANGS: Lang[] = ["de", "en", "fr", "es", "pt", "it"];

export async function getLang(): Promise<Lang> {
  const cookieStore = await cookies();
  const lang = cookieStore.get("lang")?.value as Lang;
  return VALID_LANGS.includes(lang) ? lang : "de";
}

export async function getUserId(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get("userId")?.value || null;
}

export async function getPathname(): Promise<string> {
  const h = await headers();
  return h.get("x-pathname") ?? "";
}
