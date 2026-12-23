export function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

/** Public address of the fundraiser, used in email links and Stripe redirects. */
export function siteUrl(): string {
  const origin = process.env.FUNDRAISER_SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || required("FUNDRAISER_SITE_URL");
  return `${origin.trim().replace(/\/+$/, "")}/fundraiser`;
}

/** Marks everything this program creates in the shared Stripe and Brevo accounts. */
export const PROGRAM = "trw-fundraiser";

// Only two-decimal currencies: amounts are stored in minor units (x100).
const SUPPORTED = ["usd", "gbp", "eur", "cad", "aud", "ngn"];

export function donationSettings() {
  const currency = (process.env.FUNDRAISER_CURRENCY || "usd").trim().toLowerCase();
  if (!SUPPORTED.includes(currency)) throw new Error(`Unsupported FUNDRAISER_CURRENCY: ${currency}`);
  const min = Number(process.env.FUNDRAISER_MIN) || 5;
  const max = Number(process.env.FUNDRAISER_MAX) || 100000;
  const presets = (process.env.FUNDRAISER_PRESETS || "25,50,100,250")
    .split(",")
    .map(Number)
    .filter((n) => n >= min && n <= max);
  return { currency, min, max, presets };
}

/** When the fundraiser went live. Emails sent before this were tests and are left off the dashboard. */
export const LIVE_SINCE = "2026-12-23T12:44:00Z";
