"use client";

import { useActionState, useState } from "react";
import { giftAction } from "./actions";

type Props = {
  email: string;
  id: string;
  country: string;
  invoiced: boolean;
  received: boolean;
  /** Details last used for this donor, or else for someone in the same country. */
  suggestedBank: string;
};

export default function GiftButtons({ email, id, country, invoiced, received, suggestedBank }: Props) {
  const [error, action, pending] = useActionState(giftAction, null);
  const [writing, setWriting] = useState(false);
  const [bank, setBank] = useState(suggestedBank);
  if (received) return null;

  // One form per button: what to do travels as a hidden field.
  const hidden = (intent: string) => (
    <>
      <input type="hidden" name="email" value={email} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="intent" value={intent} />
    </>
  );
  const button = (intent: string, label: string, question: string) => (
    <form action={action} onSubmit={(e) => !window.confirm(question) && e.preventDefault()}>
      {hidden(intent)}
      <button disabled={pending} className="cursor-pointer underline disabled:opacity-40">{label}</button>
    </form>
  );

  return (
    <div className="flex min-w-56 flex-col items-start gap-1">
      {writing ? (
        <form
          action={action}
          onSubmit={(e) => {
            if (!window.confirm(`Email the invoice to ${email} (${country}) with these bank details?\n\n${bank}`)) e.preventDefault();
            else setWriting(false);
          }}
          className="flex w-full flex-col gap-2"
        >
          {hidden("invoice")}
          <label className="text-xs">
            Account to pay, for a donor in {country}
            <textarea name="bank" value={bank} onChange={(e) => setBank(e.target.value)} required minLength={10} maxLength={600}
              rows={5} className="fr-input mt-1 w-full text-xs" placeholder={"Bank name\nAccount name\nAccount number / IBAN\nSWIFT or sort code"} />
          </label>
          <div className="flex gap-3">
            <button disabled={pending} className="fr-btn-outline">Send invoice</button>
            <button type="button" onClick={() => setWriting(false)} className="cursor-pointer text-xs underline">Cancel</button>
          </div>
        </form>
      ) : (
        <button type="button" onClick={() => setWriting(true)} disabled={pending} className="cursor-pointer underline disabled:opacity-40">
          {invoiced ? "Send invoice again" : "Add bank details and send invoice"}
        </button>
      )}
      {button("received", "Mark as received", "Has this money arrived in the bank account?")}
      {button("remove", "Remove", "Remove this request?")}
      {pending && <span className="text-xs text-white/60">Working…</span>}
      {error && <span role="alert" className="text-xs text-red-300">{error}</span>}
    </div>
  );
}
