// A gift is a donor's request to give by bank transfer. With no database, each donor's gifts are
// kept as JSON in one field on their Brevo contact, in a list used only by this fundraiser.

export type Billing = {
  name: string;
  phone: string;
  organisation: string;
  address: string;
  city: string;
  region: string;
  postcode: string;
  country: string;
  note: string;
};

export type Gift = Billing & {
  /** Also the invoice number and the bank transfer reference. */
  id: string;
  createdAt: string;
  amount: number; // minor units
  currency: string;
  invitee: string;
  invoicedAt?: string;
  /** The account details sent with the invoice. */
  bank?: string;
  receivedAt?: string;
};

export type DonorGift = Gift & { email: string };

const LIMITS: Record<keyof Billing, number> = {
  name: 100, phone: 30, organisation: 100, address: 200, city: 60, region: 60, postcode: 20, country: 60, note: 300,
};
const REQUIRED: (keyof Billing)[] = ["name", "address", "city", "country"];

export function readBilling(get: (field: string) => unknown): { billing: Billing } | { error: string } {
  const billing = {} as Billing;
  for (const [field, max] of Object.entries(LIMITS) as [keyof Billing, number][]) {
    billing[field] = String(get(field) ?? "").replace(/\s+/g, " ").trim().slice(0, max);
  }
  const missing = REQUIRED.filter((field) => !billing[field]);
  return missing.length ? { error: `Please fill in: ${missing.join(", ")}.` } : { billing };
}

export function parseGifts(value: unknown): Gift[] {
  try {
    const parsed = JSON.parse(String(value || "[]"));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const giftStatus = (g: Gift) => (g.receivedAt ? "Received" : g.invoicedAt ? "Invoice sent" : "Waiting for invoice");
