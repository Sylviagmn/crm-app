export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";

const LANG_NAMES: Record<string, string> = {
  de: "German", en: "English", fr: "French", es: "Spanish", pt: "Portuguese", it: "Italian",
};

export async function POST(req: Request) {
  const { country, countryName, contactCount, hotLeads, signed, openDeals, pipelineValue, convRate, lang = "de" } = await req.json();

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "no_key" }, { status: 400 });

  const langName = LANG_NAMES[lang] ?? "German";

  const prompt = `You are a CRM business analyst. Provide a market analysis for ${countryName} (${country}) in ${langName}.

Current CRM data for this market:
- Total contacts: ${contactCount}
- Hot leads: ${hotLeads}
- Signed customers: ${signed}
- Open deals: ${openDeals}
- Pipeline value: €${pipelineValue?.toLocaleString() ?? 0}
- Conversion rate: ${convRate}%

Respond with a JSON object (no markdown, no code block) with exactly two arrays:
{
  "facts": ["3-4 concise bullet points about the business environment, culture, and market specifics in ${countryName}"],
  "recommendations": ["3-4 specific, actionable CRM recommendations based on the data above — e.g. which leads to prioritize, outreach timing, follow-up strategies"]
}

Keep each bullet point to 1-2 sentences. Be specific, practical, and business-focused. Respond in ${langName}.`;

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
      messages: [{ role: "user", content: prompt }],
    }),
  });

  const data = await res.json();
  const text = data.content?.[0]?.text ?? "";

  try {
    const parsed = JSON.parse(text);
    return NextResponse.json({ facts: parsed.facts ?? [], recommendations: parsed.recommendations ?? [] });
  } catch {
    return NextResponse.json({ error: "parse_error" }, { status: 500 });
  }
}
