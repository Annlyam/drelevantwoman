import { NextRequest, NextResponse } from "next/server";
import { donationSettings, PROGRAM, siteUrl } from "@/lib/fundraiser/config";
import { formatMoney, toMinorUnits } from "@/lib/fundraiser/money";
import { stripe } from "@/lib/fundraiser/stripe";
import { readInviteToken } from "@/lib/fundraiser/token";

/** A short, safe cause to show on screen. The full error is only in the server log. */
function reference(err: unknown): string {
  const e = err as { type?: string; code?: string; param?: string; message?: string };
  if (e.message?.startsWith("Missing environment variable")) return "setup incomplete";
  const parts = [e.type, e.code, e.param].filter(Boolean).join(", ") || "server error";
  // In test mode, say more. Authentication errors are left out as they quote part of the key.
  const testMode = /^(sk|rk)_test_/.test(process.env.FUNDRAISER_STRIPE_SECRET_KEY ?? "");
  return testMode && e.type !== "StripeAuthenticationError" ? `${parts}: ${e.message}` : parts;
}

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const { currency, min, max } = donationSettings();
    const amount = toMinorUnits(String(form.get("custom") || form.get("amount") || ""));
    if (amount === null || amount < min * 100 || amount > max * 100) {
      const range = `${formatMoney(min * 100, currency)} and ${formatMoney(max * 100, currency)}`;
      return NextResponse.json({ error: `Please enter an amount between ${range}.` }, { status: 400 });
    }

    const token = String(form.get("i") || "");
    const invitee = token ? readInviteToken(token) : null;
    const metadata = { program: PROGRAM, invitee: invitee ?? "" };

    const session = await stripe().checkout.sessions.create({
      mode: "payment",
      ui_mode: "elements", // the payment form is our own page, not Stripe's
      // Managed Payments (on by default for some accounts) does not allow our own payment form.
      managed_payments: { enabled: false },
      name_collection: { individual: { enabled: true } },
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency,
            unit_amount: amount,
            product_data: { name: "Donation: Women's Leadership, Intelligence & Independence" },
          },
        },
      ],
      metadata,
      payment_intent_data: { metadata },
      return_url: `${siteUrl()}/thank-you?session_id={CHECKOUT_SESSION_ID}`,
    });

    return NextResponse.json({ clientSecret: session.client_secret, amount });
  } catch (err) {
    console.error("[fundraiser checkout]", err);
    return NextResponse.json(
      { error: `We could not start the payment. Please try again. (${reference(err)})` },
      { status: 500 },
    );
  }
}
