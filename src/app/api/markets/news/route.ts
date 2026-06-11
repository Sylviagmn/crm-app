export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";

const LANG_NAMES: Record<string, string> = {
  de: "German", en: "English", fr: "French", es: "Spanish", pt: "Portuguese", it: "Italian",
};

export async function POST(req: Request) {
  const { country, countryName, companyNames = [], lang = "de" } = await req.json();

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "no_key" }, { status: 400 });

  const langName = LANG_NAMES[lang] ?? "German";
  const companiesCtx = companyNames.length > 0
    ? `Companies tracked in our CRM for this market: ${companyNames.slice(0, 12).join(", ")}.`
    : "";

  const prompt = `You are a business intelligence analyst. Generate 5 market intelligence briefing items for ${countryName} (${country}).
${companiesCtx}
Focus on business-relevant developments: leadership changes (CEO/C-suite appointments or departures), market expansions, mergers & acquisitions, regulatory changes, economic developments.
If specific companies are listed above, include intelligence about them when you have relevant knowledge.

Respond ONLY with a JSON array (no markdown, no code block) of exactly 5 items:
[
  {
    "headline": "Concise headline (max 12 words)",
    "summary": "2-3 sentence explanation with specific details",
    "category": "Leadership",
    "impact": "High",
    "company": "Company name if specific, otherwise null"
  }
]

Category must be one of: Leadership | Market | Regulatory | M&A | Economic
Impact must be one of: High | Medium | Low
Respond in ${langName}.`;

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 2048,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  const data = await res.json();
  const text = data.content?.[0]?.text ?? "";

  try {
    const parsed = JSON.parse(text);
    return NextResponse.json({ news: Array.isArray(parsed) ? parsed : [] });
  } catch {
    return NextResponse.json({ error: "parse_error" }, { status: 500 });
  }
}
