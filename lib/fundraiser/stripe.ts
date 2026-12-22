import Stripe from "stripe";
import { required } from "./config";

let client: Stripe | undefined;

export function stripe(): Stripe {
  client ??= new Stripe(required("FUNDRAISER_STRIPE_SECRET_KEY"), { httpClient: Stripe.createFetchHttpClient() });
  return client;
}

export const liveMode = () => /^(sk|rk)_live_/.test(process.env.FUNDRAISER_STRIPE_SECRET_KEY ?? "");
