export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";

const LANG_NAMES: Record<string, string> = {
  de: "German", en: "English", fr: "French", es: "Spanish", pt: "Portuguese", it: "Italian",
};

export async function POST(req: Request) {
  const { text, sourceLang, targetLang } = await req.json();
  if (!text) return NextResponse.json({ translated: text });

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "no_key", translated: text });

  const tgt = LANG_NAMES[targetLang] ?? targetLang;
  const srcInstruction = (!sourceLang || sourceLang === "auto" || sourceLang === targetLang)
    ? `Detect the language and translate to ${tgt}`
    : `Translate from ${LANG_NAMES[sourceLang] ?? sourceLang} to ${tgt}`;

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 1024,
      messages: [{
        role: "user",
        content: `${srcInstruction}. Return ONLY the translated text, no explanation, no quotes.\n\n${text}`,
      }],
    }),
  });

  const data = await res.json();
  const translated = data.content?.[0]?.text ?? text;
  return NextResponse.json({ translated });
}
