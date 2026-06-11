export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";

const LANG_NAMES: Record<string, string> = {
  de: "German", en: "English", fr: "French", es: "Spanish", pt: "Portuguese", it: "Italian",
};

type Message = { role: "user" | "assistant"; content: string };

export async function POST(req: Request) {
  const { messages, context, lang = "de" } = await req.json();

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "no_key" }, { status: 400 });

  const langName = LANG_NAMES[lang] ?? "German";

  const systemPrompt = `You are an AI assistant integrated into a CRM system, specializing in market intelligence and business insights. You help sales and business development teams understand market dynamics, company developments, and strategic opportunities.

Current market context from CRM:
- Market: ${context.countryName ?? "All Markets"} ${context.country ? `(${context.country})` : ""}
- CRM Contacts in this market: ${context.contactCount ?? 0}
- Hot Leads: ${context.hotLeads ?? 0}
- Signed Customers: ${context.signed ?? 0}
- Open Deals: ${context.openDeals ?? 0}
- Pipeline Value: €${(context.pipelineValue ?? 0).toLocaleString()}
- Conversion Rate: ${context.convRate ?? 0}%
${context.companyNames?.length > 0 ? `- Companies tracked in CRM: ${context.companyNames.join(", ")}` : ""}

You have knowledge of business trends, company developments, leadership changes, and market dynamics based on your training data (up to early 2025). Be transparent when you don't have specific recent information.

Always respond in ${langName}. Be concise, practical, and actionable. When asked about specific companies or people, share what you know from your training data.`;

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
      system: systemPrompt,
      messages: (messages as Message[]).map((m) => ({ role: m.role, content: m.content })),
    }),
  });

  const data = await res.json();
  const text = data.content?.[0]?.text ?? "";
  return NextResponse.json({ response: text });
}
