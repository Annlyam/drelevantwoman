"use client";

import { useMemo, useState } from "react";
import { loadStripe, type Appearance } from "@stripe/stripe-js";
import { CheckoutElementsProvider, PaymentElement, useCheckoutElements } from "@stripe/react-stripe-js/checkout";

// How Stripe's secure card fields look inside our page.
const appearance: Appearance = {
  theme: "night",
  variables: {
    colorPrimary: "#f9f871",
    colorBackground: "#4b3570",
    colorText: "#ffffff",
    colorDanger: "#fca5a5",
    fontFamily: "Inter, Arial, sans-serif",
    borderRadius: "8px",
  },
};
const fonts = [{ cssSrc: "https://fonts.googleapis.com/css2?family=Inter:wght@400;600&display=swap" }];

type Props = { publishableKey: string; clientSecret: Promise<string>; amountLabel: string; onBack: () => void };

export default function PaymentStep({ publishableKey, clientSecret, amountLabel, onBack }: Props) {
  const stripe = useMemo(() => loadStripe(publishableKey), [publishableKey]);
  return (
    <div className="fr-card mx-auto mt-8 max-w-md text-left">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-xl font-bold">Your gift: <span className="text-[#f9f871]">{amountLabel}</span></h2>
        <button type="button" onClick={onBack} className="cursor-pointer text-sm underline">Change</button>
      </div>
      <CheckoutElementsProvider stripe={stripe} options={{ clientSecret, elementsOptions: { appearance, fonts } }}>
        <PaymentForm amountLabel={amountLabel} />
      </CheckoutElementsProvider>
    </div>
  );
}

function PaymentForm({ amountLabel }: { amountLabel: string }) {
  const state = useCheckoutElements();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // Stripe's fields appear a few seconds after the session loads; keep the placeholder until they do.
  const [ready, setReady] = useState(false);

  if (state.type === "error") return <p role="alert" className="mt-4 text-sm text-red-300">{state.error.message}</p>;
  // The fields show straight away, so the donor can start typing while Stripe loads.
  const checkout = state.type === "success" ? state.checkout : null;

  async function pay(e: React.FormEvent) {
    e.preventDefault();
    if (!checkout) return;
    setBusy(true);
    setError("");
    try {
      await checkout.updateIndividualName(name.trim());
      // On success Stripe sends the donor on to the thank-you page.
      const result = await checkout.confirm({ email: email.trim() });
      if (result.type === "error") setError(result.error.message);
    } catch {
      setError("The payment could not be completed. Please try again.");
    }
    setBusy(false);
  }

  return (
    <form onSubmit={pay} className="mt-4 flex flex-col gap-3">
      <label className="text-sm">
        Full name
        <input value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" className="fr-input mt-1 w-full" />
      </label>
      <label className="text-sm">
        Email
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" className="fr-input mt-1 w-full" />
      </label>
      <div className={`relative ${ready ? "" : "min-h-40"}`}>
        {checkout && (
          <PaymentElement
            onReady={() => setReady(true)}
            onLoadError={() => setError("The payment form could not load. Please refresh the page and try again.")}
          />
        )}
        {!ready && !error && (
          <div role="status" className="absolute inset-0 flex animate-pulse items-center justify-center rounded-lg bg-[#4b3570] text-sm text-white/70">
            Loading secure payment…
          </div>
        )}
      </div>
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      <button disabled={busy || !checkout || !ready} className="fr-btn w-full">{busy ? "Processing…" : `Give ${amountLabel}`}</button>
      <p className="text-center text-xs text-white/50">Card details go directly to Stripe. We never see them.</p>
    </form>
  );
}
