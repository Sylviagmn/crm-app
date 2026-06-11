export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";

const LANG_NAMES: Record<string, string> = {
  de: "German", en: "English", fr: "French", es: "Spanish", pt: "Portuguese", it: "Italian",
};

export async function POST(req: Request) {
  const { text, lang = "de" } = await req.json();
  if (!text?.trim()) return NextResponse.json({ error: "text required" }, { status: 400 });

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "no_key" }, { status: 503 });

  const targetLang = LANG_NAMES[lang] ?? "German";
  const today = new Date().toISOString().split("T")[0];

  const prompt = `You are a CRM assistant. Parse this meeting summary and extract structured data.

Meeting summary:
---
${text}
---

Today's date: ${today}
Output language: ${targetLang}

Return ONLY valid JSON, no markdown, no explanation:
{
  "title": "Short meeting title (5-8 words, in ${targetLang})",
  "companyName": "Company name mentioned in the summary, or null",
  "meetingDate": "ISO date YYYY-MM-DD of when the meeting took place, or null",
  "participants": ["List of participant names mentioned"],
  "summary": "2-3 sentence summary of what was discussed and decided, in ${targetLang}",
  "keyPoints": ["Key discussion point 1", "Key discussion point 2"],
  "nextSteps": [
    {
      "title": "Action item title, in ${targetLang}",
      "type": "TASK or CALL or EMAIL or MEETING",
      "assignee": "Person responsible if mentioned, or null",
      "dueDate": "ISO date YYYY-MM-DD if a deadline is mentioned, or null"
    }
  ]
}`;

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 1500,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  const data = await res.json();
  const rawText = data.content?.[0]?.text ?? "";

  try {
    const parsed = JSON.parse(rawText);
    return NextResponse.json(parsed);
  } catch {
    return NextResponse.json({ error: "parse_failed", raw: rawText }, { status: 500 });
  }
}
