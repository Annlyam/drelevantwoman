import type Stripe from "stripe";
import { PROGRAM } from "./config";
import { stripe } from "./stripe";

export type Donation = {
  id: string;
  date: Date;
  name: string;
  email: string;
  amount: number;
  refunded: number;
  currency: string;
  status: "paid" | "pending" | "failed";
  invitee: string;
};

/** Stripe is the record of donations: read this program's completed checkouts straight from it. */
export async function listDonations(): Promise<Donation[]> {
  const donations: Donation[] = [];
  const sessions = stripe().checkout.sessions.list({
    status: "complete",
    limit: 100,
    expand: ["data.payment_intent.latest_charge"],
  });
  for await (const s of sessions) {
    if (s.metadata?.program !== PROGRAM) continue; // the Stripe account may hold other payments
    const intent = s.payment_intent as Stripe.PaymentIntent | null;
    const charge = intent?.latest_charge as Stripe.Charge | null | undefined;
    donations.push({
      id: s.id,
      date: new Date(s.created * 1000),
      name: s.customer_details?.individual_name ?? s.customer_details?.name ?? "",
      email: s.customer_details?.email ?? "",
      amount: s.amount_total ?? 0,
      refunded: charge?.amount_refunded ?? 0,
      currency: s.currency ?? "usd",
      status: s.payment_status === "paid" ? "paid" : intent?.status === "requires_payment_method" ? "failed" : "pending",
      invitee: s.metadata.invitee ?? "",
    });
  }
  return donations;
}
