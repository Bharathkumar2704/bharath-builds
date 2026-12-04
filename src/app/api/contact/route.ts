import { NextResponse, type NextRequest } from "next/server";
import { insertRow, supabaseConfigured } from "@/lib/server/supabase";
import { rateLimited, clientIp } from "@/lib/server/ratelimit";
import { profile } from "@/lib/profile";
import { escapeHtml } from "@/lib/markdown";

/** Contact form: saves the message to Supabase and emails it to you (Resend), if configured. */
export async function POST(req: NextRequest) {
  if (rateLimited(`contact:${clientIp(req)}`, 3, 60 * 60 * 1000)) {
    return NextResponse.json({ error: "Too many messages. Email me directly instead." }, { status: 429 });
  }
  const b = await req.json().catch(() => ({}));
  if (b.website) return NextResponse.json({ ok: true }); // honeypot: pretend success for bots
  const name = String(b.name || "").trim().slice(0, 120);
  const email = String(b.email || "").trim().slice(0, 200);
  const message = String(b.message || "").trim().slice(0, 5000);
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 10) {
    return NextResponse.json({ error: "Fill in your name, a valid email and a message." }, { status: 400 });
  }

  const saved = await insertRow("contact_messages", { name, email, message });

  let emailed = false;
  if (process.env.RESEND_API_KEY) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM_EMAIL || "Portfolio <onboarding@resend.dev>",
        to: [process.env.CONTACT_TO_EMAIL || profile.links.email],
        reply_to: email,
        subject: `Portfolio message from ${name}`,
        html: `<p><b>${escapeHtml(name)}</b> (${escapeHtml(email)}) wrote:</p><p style="white-space:pre-wrap">${escapeHtml(message)}</p>`,
      }),
    });
    emailed = res.ok;
    if (!res.ok) console.error("Resend failed", res.status, await res.text().catch(() => ""));
  }

  if (!saved && !emailed) {
    const configured = supabaseConfigured() || Boolean(process.env.RESEND_API_KEY);
    return NextResponse.json(
      { error: configured ? "Couldn't send right now. Email me directly instead." : `The contact form isn't set up yet. Email ${profile.links.email} instead.` },
      { status: 503 }
    );
  }
  return NextResponse.json({ ok: true });
}
