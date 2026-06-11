export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getOrgContext } from "@/lib/org";

const LANG_NAMES: Record<string, string> = {
  de: "German", en: "English", fr: "French", es: "Spanish", pt: "Portuguese", it: "Italian",
};

export async function POST(req: Request) {
  const ctx = await getOrgContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { contactId, lang = "de" } = await req.json();
  if (!contactId) return NextResponse.json({ error: "contactId required" }, { status: 400 });

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "no_key" }, { status: 503 });

  const contact = await prisma.contact.findFirst({
    where: { id: contactId, orgId: ctx.orgId },
    include: {
      activities: { orderBy: { createdAt: "desc" }, take: 8 },
      deals: { orderBy: { updatedAt: "desc" }, take: 5, select: { title: true, stage: true, value: true, closeDate: true } },
      company: { select: { name: true, industry: true, country: true } },
    },
  });
  if (!contact) return NextResponse.json({ error: "not found" }, { status: 404 });

  const now = Date.now();
  const lastActivity = contact.activities[0];
  const daysSinceLast = lastActivity
    ? Math.floor((now - new Date(lastActivity.createdAt).getTime()) / 86400000)
    : null;

  const openDeals = contact.deals.filter(d => !["CLOSED_WON", "CLOSED_LOST"].includes(d.stage));
  const closedWon = contact.deals.filter(d => d.stage === "CLOSED_WON");
  const totalPipelineValue = openDeals.reduce((s, d) => s + (d.value ?? 0), 0);

  const overdueActivities = contact.activities.filter(a =>
    a.status !== "DONE" && a.dueDate && new Date(a.dueDate) < new Date()
  );

  const targetLang = LANG_NAMES[lang] ?? "German";
  const statusMap: Record<string, string> = {
    COLD_LEAD: "Cold Lead (first contact needed)",
    WARM_LEAD: "Warm Lead (showed interest)",
    HOT_LEAD: "Hot Lead (actively interested, high priority)",
    PROSPECT: "Prospect (in evaluation/proposal phase)",
    SIGNED: "Signed Customer (existing client)",
  };

  const prompt = `You are a senior sales advisor for Logora CRM. Analyze this contact and give sharp, specific CRM recommendations.

=== CONTACT ===
Name: ${contact.firstName} ${contact.lastName}
${contact.jobTitle ? `Role: ${contact.jobTitle}` : ""}
${contact.company ? `Company: ${contact.company.name}${contact.company.industry ? ` (${contact.company.industry})` : ""}${contact.company.country ? ` — ${contact.company.country}` : ""}` : ""}
${contact.email ? `Email: ${contact.email}` : ""}
${contact.phone ? `Phone: ${contact.phone}` : ""}
${contact.country ? `Country: ${contact.country}` : ""}
Status: ${statusMap[contact.status] ?? contact.status}
${contact.notes ? `Notes: ${contact.notes}` : ""}

=== ACTIVITY HISTORY ===
${daysSinceLast !== null ? `Last activity: ${daysSinceLast} day(s) ago` : "No activities yet"}
${overdueActivities.length > 0 ? `OVERDUE: ${overdueActivities.map(a => a.title).join(", ")}` : ""}
${contact.activities.length > 0
    ? `Recent: ${contact.activities.slice(0, 5).map(a => `${a.type}("${a.title}"${a.status === "DONE" ? " ✓" : a.status === "IN_PROGRESS" ? " ◑" : " pending"})`).join(", ")}`
    : "No activities recorded"}

=== DEALS ===
${openDeals.length > 0
    ? `Open deals (€${totalPipelineValue.toLocaleString()}): ${openDeals.map(d => `"${d.title}" [${d.stage}]${d.closeDate ? ` close: ${new Date(d.closeDate).toLocaleDateString()}` : ""}`).join(", ")}`
    : "No open deals"}
${closedWon.length > 0 ? `Won: ${closedWon.length} deal(s) — existing customer` : ""}

=== TASK ===
Respond ONLY in ${targetLang}. Return valid JSON only, no markdown, no explanation:
{
  "summary": "1-2 sentences: who is this person, current situation, and the key opportunity or risk right now",
  "nextAction": "The single most important action to take RIGHT NOW (2-3 sentences, very specific — mention names, topics, urgency)",
  "timing": "Exact timing (e.g. 'Heute noch kontaktieren', 'Dienstag Vormittag anrufen', '3 Tage warten dann follow-up')",
  "draft": "Professional personalized message ready to send. Tone fits the status. If email: first line 'Betreff: [subject]', then blank line, then body. Reference last activity if follow-up."
}`;

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 1100,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  const data = await res.json();
  const rawText = data.content?.[0]?.text ?? "";

  try {
    const parsed = JSON.parse(rawText);
    return NextResponse.json({
      summary: parsed.summary ?? "",
      nextAction: parsed.nextAction ?? "",
      timing: parsed.timing ?? "",
      draft: parsed.draft ?? "",
    });
  } catch {
    return NextResponse.json({ summary: "", nextAction: rawText, timing: "", draft: "" });
  }
}
