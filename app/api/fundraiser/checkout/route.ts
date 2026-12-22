import { NextRequest, NextResponse } from "next/server";
import { donationSettings, PROGRAM, siteUrl } from "@/lib/fundraiser/config";
import { formatMoney, toMinorUnits } from "@/lib/fundraiser/money";
import { stripe } from "@/lib/fundraiser/stripe";
import { readInviteToken } from "@/lib/fundraiser/token";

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
    return NextResponse.json({ error: "We could not start the payment. Please try again." }, { status: 500 });
  }
}
