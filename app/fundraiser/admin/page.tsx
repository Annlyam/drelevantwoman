import type { Metadata } from "next";
import { stage } from "@/lib/fundraiser/activity";
import { isAdmin } from "@/lib/fundraiser/auth";
import { donationSettings, LIVE_SINCE } from "@/lib/fundraiser/config";
import { formatMoney } from "@/lib/fundraiser/money";
import { liveMode } from "@/lib/fundraiser/stripe";
import { logoutAction } from "./actions";
import { dashboardData } from "./data";
import { InviteForm, LoginForm } from "./Forms";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

const when = (d: Date | string | undefined) =>
  d ? new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(new Date(d)) : "";

export default async function AdminPage() {
  if (!(await isAdmin())) return <LoginForm />;
  const { donations, people, donated, errors } = await dashboardData();

  const paid = donations.filter((d) => d.status === "paid");
  const currencies = [...new Set(paid.map((d) => d.currency))];
  const totals = (currencies.length ? currencies : [donationSettings().currency]).map((currency) => {
    const rows = paid.filter((d) => d.currency === currency);
    const refunded = rows.reduce((sum, d) => sum + d.refunded, 0);
    return { currency, refunded, count: rows.length, raised: rows.reduce((sum, d) => sum + d.amount, 0) - refunded };
  });
  const counts = {
    Emailed: people.length,
    Delivered: people.filter((p) => p.deliveredAt).length,
    Opened: people.filter((p) => p.openedAt).length,
    Clicked: people.filter((p) => p.clickedAt).length,
    Bounced: people.filter((p) => p.bouncedAt).length,
    Unsubscribed: people.filter((p) => p.unsubscribedAt).length,
    Spam: people.filter((p) => p.spamAt).length,
    Donated: people.filter((p) => donated.has(p.email)).length,
  };

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 p-4 sm:p-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Fundraiser dashboard</h1>
        <div className="flex gap-3">
          <a href="/fundraiser/admin" className="fr-btn-outline">Refresh</a>
          <form action={logoutAction}><button className="fr-btn-outline">Sign out</button></form>
        </div>
      </header>
      {!liveMode() && <p className="rounded-lg bg-amber-400/20 p-3 text-sm text-amber-200">Stripe is in test mode. These are test payments.</p>}
      {errors.map((e) => <p key={e} role="alert" className="rounded-lg bg-red-500/20 p-3 text-sm text-red-200">{e}</p>)}

      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {totals.map((t) => (
          <div key={t.currency} className="fr-card col-span-2 md:col-span-4">
            <p className="text-sm text-white/60">Raised (after refunds, before Stripe fees)</p>
            <p className="text-3xl font-extrabold text-[#f9f871]">{formatMoney(t.raised, t.currency)}</p>
            <p className="text-sm text-white/60">{t.count} donation(s), {formatMoney(t.refunded, t.currency)} refunded</p>
          </div>
        ))}
        {Object.entries(counts).map(([label, value]) => (
          <div key={label} className="fr-card">
            <p className="text-sm text-white/60">{label}</p>
            <p className="text-2xl font-bold">{value}</p>
          </div>
        ))}
      </section>

      <InviteForm />

      <section className="fr-card">
        <div className="mb-3 flex justify-between gap-3">
          <h2 className="text-lg font-bold">Donations</h2>
          <a href="/fundraiser/admin/export?type=donations" className="text-sm underline">Download CSV</a>
        </div>
        <div className="max-h-[32rem] overflow-auto">
          <table className="fr-table">
            <thead><tr><th>Date (UTC)</th><th>Donor</th><th>Amount</th><th>Status</th><th>Invitation</th></tr></thead>
            <tbody>
              {donations.map((d) => (
                <tr key={d.id}>
                  <td>{when(d.date)}</td>
                  <td>{d.name || "—"}<br /><span className="text-white/60">{d.email}</span></td>
                  <td>{formatMoney(d.amount, d.currency)}</td>
                  <td>{d.refunded > 0 ? `Refunded ${formatMoney(d.refunded, d.currency)}` : d.status}</td>
                  <td>{d.invitee || "Direct"}</td>
                </tr>
              ))}
              {!donations.length && <tr><td colSpan={5} className="text-white/60">No donations to show.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section className="fr-card">
        <div className="mb-1 flex justify-between gap-3">
          <h2 className="text-lg font-bold">Email activity</h2>
          <a href="/fundraiser/admin/export?type=emails" className="text-sm underline">Download CSV</a>
        </div>
        <p className="mb-3 text-xs text-white/60">
          Emails sent since go-live on {when(LIVE_SINCE)} UTC (up to 90 days), from Brevo. New activity can take a few minutes to appear. Opens are approximate.
        </p>
        <div className="max-h-[32rem] overflow-auto">
          <table className="fr-table">
            <thead><tr><th>Email</th><th>Latest</th><th>Sent (UTC)</th><th>Opened</th><th>Clicked</th><th>Donated</th></tr></thead>
            <tbody>
              {people.map((p) => (
                <tr key={p.email}>
                  <td>{p.email}</td>
                  <td>{stage(p)}{p.reason && <p className="max-w-xs text-xs text-red-300">{p.reason}</p>}</td>
                  <td>{when(p.sentAt)}</td>
                  <td>{when(p.openedAt)}</td>
                  <td>{when(p.clickedAt)}</td>
                  <td>{donated.has(p.email) ? "Yes" : ""}</td>
                </tr>
              ))}
              {!people.length && <tr><td colSpan={6} className="text-white/60">No email activity to show.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
