import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { sendNotice, updateGifts } from "@/lib/fundraiser/brevo";
import { donationSettings, required, siteUrl } from "@/lib/fundraiser/config";
import { readBilling, type Gift } from "@/lib/fundraiser/gifts";
import { formatMoney, toMinorUnits } from "@/lib/fundraiser/money";
import { escapeHtml } from "@/lib/fundraiser/template";
import { readInviteToken } from "@/lib/fundraiser/token";

const EMAIL = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
// Per server instance: slows down anyone flooding the form.
const recent = new Map<string, number[]>();

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    if (form.get("website")) return NextResponse.json({ reference: "received" }); // hidden field only bots fill in

    const { currency, min, max } = donationSettings();
    const amount = toMinorUnits(String(form.get("custom") || form.get("amount") || ""));
    if (amount === null || amount < min * 100 || amount > max * 100) {
      return fail(`Please enter an amount between ${formatMoney(min * 100, currency)} and ${formatMoney(max * 100, currency)}.`);
    }
    const email = String(form.get("email") ?? "").trim().toLowerCase();
    if (email.length > 150 || !EMAIL.test(email)) return fail("Please enter a valid email address.");
    const result = readBilling((field) => form.get(field));
    if ("error" in result) return fail(result.error);

    const ip = req.headers.get("x-real-ip") || "unknown";
    const times = (recent.get(ip) ?? []).filter((at) => at > Date.now() - 3600_000);
    if (times.length >= 5) return fail("Too many requests. Please try again later.", 429);
    recent.set(ip, [...times, Date.now()]);

    const gift: Gift = {
      ...result.billing,
      id: `TRW-${randomBytes(4).toString("hex").toUpperCase()}`,
      createdAt: new Date().toISOString(),
      amount,
      currency,
      invitee: readInviteToken(String(form.get("i") || "")) ?? "",
    };

    // Saved for the dashboard, and emailed to the admin. Either one is enough not to lose the request.
    const outcomes = await Promise.allSettled([
      updateGifts(email, (gifts) => [...gifts, gift]),
      sendNotice({
        to: required("FUNDRAISER_ADMIN_EMAIL"),
        replyTo: email,
        tag: "trwf-notice",
        subject: `New gift request ${gift.id}: ${formatMoney(amount, currency)} from ${gift.name}`,
        html: `<p>${escapeHtml(gift.name)} (${escapeHtml(email)}) would like to give ${formatMoney(amount, currency)}.</p>
<p>${[gift.phone, gift.organisation, gift.address, gift.city, gift.region, gift.postcode, gift.country, gift.note].filter(Boolean).map(escapeHtml).join("<br>")}</p>
<p><a href="${siteUrl()}/admin">Open the dashboard to send the invoice and bank details</a></p>`,
      }),
    ]);
    for (const o of outcomes) if (o.status === "rejected") console.error("[fundraiser gift]", o.reason);
    if (outcomes.every((o) => o.status === "rejected")) return fail("We could not record your request. Please try again.", 500);

    return NextResponse.json({ reference: gift.id });
  } catch (err) {
    console.error("[fundraiser gift]", err);
    return fail("We could not record your request. Please try again.", 500);
  }
}
