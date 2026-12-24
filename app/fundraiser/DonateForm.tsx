"use client";

import { useState } from "react";
import { formatMoney, toMinorUnits } from "@/lib/fundraiser/money";

type Props = { currency: string; min: number; max: number; presets: number[]; invitation: string };

const FIELDS: [name: string, label: string, autoComplete: string, required?: boolean, type?: string][] = [
  ["name", "Full name", "name", true],
  ["email", "Email", "email", true, "email"],
  ["phone", "Phone (optional)", "tel", false, "tel"],
  ["organisation", "Organisation (optional)", "organization"],
  ["address", "Billing address", "street-address", true],
  ["city", "City", "address-level2", true],
  ["region", "State or region (optional)", "address-level1"],
  ["postcode", "Postcode (optional)", "postal-code"],
  ["country", "Country", "country-name", true],
  ["note", "Message or question (optional)", "off"],
];

export default function DonateForm({ currency, min, max, presets, invitation }: Props) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(String(presets[1] ?? presets[0] ?? min));
  const [custom, setCustom] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ reference: string; email: string } | null>(null);
  const chosen = toMinorUnits(custom || amount);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const data = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/fundraiser/gift", { method: "POST", body: data });
      const body = await res.json();
      if (!body.reference) throw new Error(body.error);
      setDone({ reference: body.reference, email: String(data.get("email")) });
    } catch (err) {
      setError((err as Error).message || "We could not record your request. Please try again.");
    }
    setBusy(false);
  }

  if (done) {
    return (
      <div role="status" className="fr-card mx-auto mt-8 max-w-md">
        <h3 className="text-xl font-bold text-[#f9f871]!">Thank you</h3>
        <p className="mt-3">We will email your invoice and our bank details to <strong>{done.email}</strong>.</p>
        <p className="mt-2 text-sm text-white/70">
          Your reference is {done.reference}. Please also check your Spam and Promotions folders.
        </p>
      </div>
    );
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="fr-btn mt-8 px-12 py-4 text-lg">
        Donate
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="fr-card mx-auto mt-8 max-w-md text-left">
      <h3 className="text-center text-xl font-bold">Make your gift</h3>
      <input type="hidden" name="i" value={invitation} />
      <input type="hidden" name="amount" value={amount} />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <div className="mt-4 grid grid-cols-2 gap-2">
        {presets.map((p) => (
          <button type="button" key={p} aria-pressed={!custom && amount === String(p)}
            onClick={() => { setAmount(String(p)); setCustom(""); }}
            className="fr-btn-outline aria-pressed:border-[#f9f871] aria-pressed:bg-[#f9f871]/20">
            {formatMoney(p * 100, currency)}
          </button>
        ))}
      </div>
      <input name="custom" inputMode="decimal" value={custom} onChange={(e) => setCustom(e.target.value)}
        aria-label={`Other amount in ${currency.toUpperCase()}`}
        placeholder={`Other amount (${currency.toUpperCase()}, ${min}–${max})`} className="fr-input mt-3 w-full" />
      <fieldset className="mt-5 flex flex-col gap-3">
        <legend className="mb-1 text-sm text-white/70">Your billing details, for the invoice</legend>
        {FIELDS.map(([name, label, autoComplete, required, type]) => (
          <label key={name} className="text-sm">
            {label}
            <input name={name} type={type ?? "text"} required={required} autoComplete={autoComplete} className="fr-input mt-1 w-full" />
          </label>
        ))}
      </fieldset>
      {error && <p role="alert" className="mt-3 text-sm text-red-300">{error}</p>}
      <button disabled={busy} className="fr-btn mt-4 w-full">
        {busy ? "Sending…" : chosen ? `Give ${formatMoney(chosen, currency)} by bank transfer` : "Give by bank transfer"}
      </button>
      <p className="mt-3 text-center text-xs text-white/50">
        No payment is taken on this page. We email you the bank details and an invoice.
      </p>
    </form>
  );
}
