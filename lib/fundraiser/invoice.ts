import { formatMoney } from "./money";
import { escapeHtml } from "./template";
import type { DonorGift } from "./gifts";

const day = (iso: string) => new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" }).format(new Date(iso));

const billedTo = (g: DonorGift) =>
  [g.name, g.organisation, g.address, [g.city, g.region, g.postcode].filter(Boolean).join(", "), g.country, g.email, g.phone]
    .filter(Boolean)
    .map(escapeHtml)
    .join("<br>");

export function invoiceHtml(g: DonorGift, bankDetails: string, issuedAt: string): string {
  const amount = formatMoney(g.amount, g.currency);
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"></head>
<body style="margin:0;padding:24px 12px;background:#f6f5f7;font-family:Arial,sans-serif;color:#222">
  <div style="max-width:600px;margin:0 auto;background:#fff;border:1px solid #e0dbe8;border-radius:12px;padding:28px;line-height:1.6">
    <h1 style="margin:0;color:#3a225c;font-size:20px">The Relevant Woman</h1>
    <p>Dear ${escapeHtml(g.name)},<br>Thank you for choosing to give. Here are your invoice and our bank details.</p>
    <p><strong>Invoice ${escapeHtml(g.id)}</strong><br>Date: ${day(issuedAt)}</p>
    <p><strong>Billed to</strong><br>${billedTo(g)}</p>
    <table style="width:100%;border-collapse:collapse;margin:16px 0">
      <tr><td style="border-bottom:1px solid #ddd;padding:8px 0">Donation towards facilitator fees, The Relevant Woman Academy</td>
          <td style="border-bottom:1px solid #ddd;padding:8px 0;text-align:right">${amount}</td></tr>
      <tr><td style="padding:8px 0"><strong>Total</strong></td><td style="padding:8px 0;text-align:right"><strong>${amount}</strong></td></tr>
    </table>
    <div style="background:#f9f6fc;border-radius:8px;padding:16px">
      <strong>Pay by bank transfer to</strong><br>${escapeHtml(bankDetails).replace(/\n/g, "<br>")}<br><br>
      Please use <strong>${escapeHtml(g.id)}</strong> as the payment reference.
    </div>
    <p style="font-size:13px;color:#666">If anything here looks wrong, reply to this email before paying.</p>
  </div>
</body></html>`;
}
