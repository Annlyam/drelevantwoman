"use client";

import { useState } from "react";
import { formatMoney } from "@/lib/fundraiser/money";

type Props = { currency: string; min: number; max: number; presets: number[]; invitation: string };

export default function DonateForm({ currency, min, max, presets, invitation }: Props) {
  const [amount, setAmount] = useState(String(presets[1] ?? presets[0] ?? min));
  const [custom, setCustom] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/fundraiser/checkout", { method: "POST", body: new FormData(e.currentTarget) });
      const data = await res.json();
      if (!data.url) throw new Error(data.error);
      window.location.assign(data.url);
    } catch (err) {
      setError((err as Error).message || "We could not start the payment. Please try again.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="fr-card mx-auto mt-8 max-w-md">
      <h2 className="text-xl font-bold">Make your gift</h2>
      <input type="hidden" name="i" value={invitation} />
      <input type="hidden" name="amount" value={amount} />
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
      {error && <p role="alert" className="mt-3 text-sm text-red-300">{error}</p>}
      <button disabled={busy} className="fr-btn mt-4 w-full">{busy ? "Opening secure checkout…" : "Donate"}</button>
      <p className="mt-3 text-xs text-white/50">Payment is handled securely by Stripe. We never see your card details.</p>
    </form>
  );
}
