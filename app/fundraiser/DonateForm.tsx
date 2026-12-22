"use client";

import { useState } from "react";
import { formatMoney, toMinorUnits } from "@/lib/fundraiser/money";
import PaymentStep from "./PaymentStep";

type Props = { currency: string; min: number; max: number; presets: number[]; invitation: string; publishableKey: string };

export default function DonateForm({ currency, min, max, presets, invitation, publishableKey }: Props) {
  const [amount, setAmount] = useState(String(presets[1] ?? presets[0] ?? min));
  const [custom, setCustom] = useState("");
  const [error, setError] = useState("");
  const [payment, setPayment] = useState<{ clientSecret: Promise<string>; amount: number; id: number } | null>(null);

  const [open, setOpen] = useState(false);
  const chosen = toMinorUnits(custom || amount);

  async function createSession(data: FormData): Promise<string> {
    const res = await fetch("/api/fundraiser/checkout", { method: "POST", body: data });
    const body = await res.json();
    if (!body.clientSecret) throw new Error(body.error);
    return body.clientSecret;
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (chosen === null || chosen < min * 100 || chosen > max * 100) {
      setError(`Please enter an amount between ${formatMoney(min * 100, currency)} and ${formatMoney(max * 100, currency)}.`);
      return;
    }
    const clientSecret = createSession(new FormData(e.currentTarget));
    clientSecret.catch((err: Error) => {
      setPayment(null);
      setError(err.message || "We could not start the payment. Please try again.");
    });
    setPayment({ clientSecret, amount: chosen, id: Date.now() });
  }

  if (payment) {
    return (
      <PaymentStep
        key={payment.id}
        publishableKey={publishableKey}
        clientSecret={payment.clientSecret}
        amountLabel={formatMoney(payment.amount, currency)}
        onBack={() => setPayment(null)}
      />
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
      <button className="fr-btn mt-4 w-full">{chosen ? `Donate ${formatMoney(chosen, currency)} now` : "Donate now"}</button>
      <p className="mt-3 text-xs text-white/50">Secure payment powered by Stripe.</p>
    </form>
  );
}
