"use client";

import { useRouter } from "next/navigation";
import { useActionState, useMemo, useRef, useState } from "react";
import { parseRecipients } from "@/lib/fundraiser/recipients";
import { DEFAULT_MESSAGE, DEFAULT_SUBJECT } from "@/lib/fundraiser/template";
import { loginAction, planAction, sendBatchAction, testEmailAction } from "./actions";

export function LoginForm() {
  const [error, action, pending] = useActionState(loginAction, null);
  return (
    <form action={action} className="fr-card mx-auto mt-24 flex w-full max-w-sm flex-col gap-3">
      <h1 className="text-xl font-bold">Fundraiser admin</h1>
      <input name="email" type="email" required placeholder="Email" autoComplete="username" className="fr-input" />
      <input name="password" type="password" required placeholder="Password" autoComplete="current-password" className="fr-input" />
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      <button disabled={pending} className="fr-btn">{pending ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}

export function InviteForm() {
  const router = useRouter();
  const [list, setList] = useState("");
  const [subject, setSubject] = useState(DEFAULT_SUBJECT);
  const [message, setMessage] = useState(DEFAULT_MESSAGE);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [problems, setProblems] = useState<string[]>([]);
  // Brevo's history lags a little, so also remember who was emailed from this window.
  const justSent = useRef(new Set<string>());
  const parsed = useMemo(() => parseRecipients(list), [list]);

  async function run(task: () => Promise<void>) {
    setBusy(true);
    try {
      await task();
    } catch {
      setNote("Something went wrong. Reload the page and check the activity before sending again.");
    } finally {
      setBusy(false);
    }
  }

  const send = () =>
    run(async () => {
      setProblems([]);
      setNote("Checking who has already been emailed…");
      const plan = await planAction(list);
      if (!plan.send) return setNote(plan.error ?? "Nothing to send.");
      const queue = plan.send.filter((r) => !justSent.current.has(r.email));
      const skipped = parsed.recipients.length - queue.length;
      const skipNote = skipped ? ` ${skipped} skipped (already emailed or unsubscribed).` : "";
      if (!queue.length) return setNote(`Nobody new to email.${skipNote}`);
      if (!window.confirm(`Email ${queue.length} invitation(s) now?${skipNote}`)) return setNote("");

      let sent = 0;
      const failed: string[] = [];
      let stopped: string | null = null;
      for (let i = 0; i < queue.length && !stopped; i += 5) {
        const r = await sendBatchAction(queue.slice(i, i + 5), subject, message);
        r.sent.forEach((email) => justSent.current.add(email));
        sent += r.sent.length;
        failed.push(...r.failed.map((f) => `${f.email}: ${f.reason}`));
        stopped = r.stopped;
        setNote(`Sending… ${sent} of ${queue.length}.`);
      }

      // Leave whoever was not sent in the box, ready to retry.
      const left = queue.filter((r) => !justSent.current.has(r.email));
      setList(left.map((r) => (r.name ? `${r.name} <${r.email}>` : r.email)).join("\n"));
      setProblems(failed);
      setNote(
        stopped
          ? `Stopped after ${sent} sent. The unsent people are still in the box. ${stopped}`
          : `Done: ${sent} sent, ${failed.length} failed.${skipNote}`,
      );
      router.refresh();
    });

  const test = () =>
    run(async () => {
      const r = await testEmailAction(subject, message);
      setNote(r.ok ?? r.error ?? "");
    });

  return (
    <section className="fr-card flex flex-col gap-3">
      <h2 className="text-lg font-bold">Invite people</h2>
      <label className="text-sm">
        Paste names and emails, one person per line
        <textarea value={list} onChange={(e) => setList(e.target.value)} rows={6} className="fr-input mt-1 w-full font-mono text-sm"
          placeholder={"Jane Doe <jane@example.com>\nAda Obi, ada@example.com\nsam@example.com"} />
      </label>
      {list && (
        <div className="text-sm text-white/70">
          <p>{parsed.recipients.length} found{parsed.duplicates ? `, ${parsed.duplicates} duplicate(s) ignored` : ""}.</p>
          {parsed.invalid.length > 0 && <p className="text-amber-300">Not understood: {parsed.invalid.join(" · ")}</p>}
          <ul className="max-h-32 overflow-auto">
            {parsed.recipients.slice(0, 200).map((r) => (
              <li key={r.email}>{r.name || <em>no name</em>} — {r.email}</li>
            ))}
          </ul>
        </div>
      )}
      <label className="text-sm">
        Subject
        <input value={subject} onChange={(e) => setSubject(e.target.value)} className="fr-input mt-1 w-full" />
      </label>
      <label className="text-sm">
        Message ({"{first_name}"} or {"{name}"} is replaced for each person; the donation link and unsubscribe line are added for you)
        <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={9} className="fr-input mt-1 w-full text-sm" />
      </label>
      <div className="flex flex-wrap gap-3">
        <button onClick={send} disabled={busy || !parsed.recipients.length} className="fr-btn">Send invitations</button>
        <button onClick={test} disabled={busy} className="fr-btn-outline">Send test to me</button>
      </div>
      {note && <p role="status" className="text-sm text-yellow-200">{note}</p>}
      {problems.length > 0 && (
        <ul className="text-xs text-red-300">
          {problems.map((p) => <li key={p}>{p}</li>)}
        </ul>
      )}
    </section>
  );
}
