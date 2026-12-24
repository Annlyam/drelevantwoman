import type { Metadata } from "next";
import { AUTOMATIC_SECONDS, stage } from "@/lib/fundraiser/activity";
import { isAdmin } from "@/lib/fundraiser/auth";
import { donationSettings, LIVE_SINCE } from "@/lib/fundraiser/config";
import { formatMoney } from "@/lib/fundraiser/money";
import { giftStatus } from "@/lib/fundraiser/gifts";
import GiftButtons from "./GiftButtons";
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
  const { gifts, people, asked, errors } = await dashboardData();
  const sameCountry = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
  // Newest first, so this finds the latest details used for that country.
  const suggestedBank = (g: (typeof gifts)[number]) =>
    g.bank ?? gifts.find((other) => other.bank && sameCountry(other.country, g.country))?.bank ?? "";

  const currencies = [...new Set(gifts.map((g) => g.currency))];
  const totals = (currencies.length ? currencies : [donationSettings().currency]).map((currency) => {
    const rows = gifts.filter((g) => g.currency === currency);
    const received = rows.filter((g) => g.receivedAt);
    const sum = (list: typeof rows) => list.reduce((total, g) => total + g.amount, 0);
    return { currency, received: sum(received), count: received.length, waiting: sum(rows) - sum(received) };
  });
  const counts = {
    Emailed: people.length,
    Delivered: people.filter((p) => p.deliveredAt).length,
    "Opened by a person": people.filter((p) => p.personOpenedAt).length,
    "Clicked by a person": people.filter((p) => p.personClickedAt).length,
    "Automatic check only": people.filter((p) => stage(p) === "Automatic check only").length,
    Bounced: people.filter((p) => p.bouncedAt).length,
    Unsubscribed: people.filter((p) => p.unsubscribedAt).length,
    Spam: people.filter((p) => p.spamAt).length,
    "Asked to give": people.filter((p) => asked.has(p.email)).length,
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
      {errors.map((e) => <p key={e} role="alert" className="rounded-lg bg-red-500/20 p-3 text-sm text-red-200">{e}</p>)}

      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {totals.map((t) => (
          <div key={t.currency} className="fr-card col-span-2 md:col-span-4">
            <p className="text-sm text-white/60">Received in the bank (as marked by you)</p>
            <p className="text-3xl font-extrabold text-[#f9f871]">{formatMoney(t.received, t.currency)}</p>
            <p className="text-sm text-white/60">{t.count} gift(s). {formatMoney(t.waiting, t.currency)} requested and not yet received.</p>
          </div>
        ))}
        {Object.entries(counts).map(([label, value]) => (
          <div key={label} className="fr-card">
            <p className="text-sm text-white/60">{label}</p>
            <p className="text-2xl font-bold">{value}</p>
          </div>
        ))}
      </section>

      <section className="fr-card">
        <div className="mb-3 flex justify-between gap-3">
          <h2 className="text-lg font-bold">Gift requests</h2>
          <a href="/fundraiser/admin/export?type=gifts" className="text-sm underline">Download CSV</a>
        </div>
        <div className="max-h-[32rem] overflow-auto">
          <table className="fr-table">
            <thead><tr><th>Date (UTC)</th><th>Donor and billing</th><th>Country</th><th>Amount</th><th>Status</th><th /></tr></thead>
            <tbody>
              {gifts.map((g) => (
                <tr key={g.id}>
                  <td>{when(g.createdAt)}<br /><span className="text-white/60">{g.id}</span></td>
                  <td>
                    {g.name}<br />
                    <span className="text-white/60">
                      {[g.email, g.phone, g.organisation, g.address, g.city, g.region, g.postcode].filter(Boolean).join(", ")}
                    </span>
                    {g.note && <p className="text-xs italic">“{g.note}”</p>}
                  </td>
                  <td>{g.country}</td>
                  <td>{formatMoney(g.amount, g.currency)}</td>
                  <td>{giftStatus(g)}</td>
                  <td>
                    <GiftButtons email={g.email} id={g.id} country={g.country} suggestedBank={suggestedBank(g)}
                      invoiced={Boolean(g.invoicedAt)} received={Boolean(g.receivedAt)} />
                  </td>
                </tr>
              ))}
              {!gifts.length && <tr><td colSpan={6} className="text-white/60">No gift requests yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <InviteForm />

      <section className="fr-card">
        <div className="mb-1 flex justify-between gap-3">
          <h2 className="text-lg font-bold">Email activity</h2>
          <a href="/fundraiser/admin/export?type=emails" className="text-sm underline">Download CSV</a>
        </div>
        <p className="mb-3 text-xs text-white/60">
          Emails sent since go-live on {when(LIVE_SINCE)} UTC (up to 90 days), from Brevo. New activity can take a few minutes to appear. &ldquo;By a person&rdquo; is an estimate:
          opens and clicks within {AUTOMATIC_SECONDS} seconds of delivery, and opens by privacy proxies, are treated as automatic.
        </p>
        <div className="max-h-[32rem] overflow-auto">
          <table className="fr-table">
            <thead><tr><th>Email</th><th>Latest</th><th>Sent (UTC)</th><th>Opened</th><th>Clicked</th><th>Asked to give</th></tr></thead>
            <tbody>
              {people.map((p) => (
                <tr key={p.email}>
                  <td>{p.email}</td>
                  <td>{stage(p)}{p.reason && <p className="max-w-xs text-xs text-red-300">{p.reason}</p>}</td>
                  <td>{when(p.sentAt)}</td>
                  <td>{p.personOpenedAt ? when(p.personOpenedAt) : p.openedAt && "Automatic"}</td>
                  <td>{p.personClickedAt ? when(p.personClickedAt) : p.clickedAt && "Automatic"}</td>
                  <td>{asked.has(p.email) ? "Yes" : ""}</td>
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
