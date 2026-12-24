"use server";

import { revalidatePath } from "next/cache";
import { summarise } from "@/lib/fundraiser/activity";
import * as auth from "@/lib/fundraiser/auth";
import { invoiceHtml } from "@/lib/fundraiser/invoice";
import { BrevoError, emailReport, forgetEmailEvents, listGifts, sendInvitation, sendNotice, unsubscribedEmails, updateGifts } from "@/lib/fundraiser/brevo";
import { parseRecipients, type Recipient } from "@/lib/fundraiser/recipients";

// Server actions are public endpoints: every one except login must call requireAdmin().

export async function loginAction(_: string | null, form: FormData): Promise<string | null> {
  const error = await auth.login(String(form.get("email") ?? ""), String(form.get("password") ?? ""));
  if (!error) revalidatePath("/fundraiser/admin");
  return error;
}

export async function logoutAction() {
  await auth.requireAdmin();
  await auth.logout();
  revalidatePath("/fundraiser/admin");
}

const MESSAGE_LIMIT = 5000;

/** Works out who in the pasted list still needs an email. Sends nothing. */
export async function planAction(list: string) {
  await auth.requireAdmin();
  const { recipients } = parseRecipients(list);
  if (!recipients.length) return { error: "No email addresses found." };
  if (recipients.length > 2000) return { error: "Please paste at most 2000 people at a time." };

  try {
    const [{ events }, unsubscribed] = await Promise.all([emailReport(true), unsubscribedEmails()]);
    const emailed = new Set(summarise(events).filter((p) => p.sentAt || p.deliveredAt).map((p) => p.email));
    return {
      send: recipients.filter((r) => !emailed.has(r.email) && !unsubscribed.has(r.email)),
      alreadyEmailed: recipients.filter((r) => emailed.has(r.email)).length,
      unsubscribed: recipients.filter((r) => unsubscribed.has(r.email)).length,
    };
  } catch (err) {
    // Without this check people could be emailed twice or after unsubscribing, so do not send.
    return { error: `Could not check with Brevo, so nothing was sent. ${(err as Error).message}` };
  }
}

/** Sends a few invitations; the browser calls this until the list is done. */
export async function sendBatchAction(batch: Recipient[], subject: string, message: string) {
  await auth.requireAdmin();
  const sent: string[] = [];
  const failed: { email: string; reason: string }[] = [];
  let stopped: string | null = null;

  if (!subject.trim() || !message.trim()) return { sent, failed, stopped: "Subject and message are required." };
  // Re-parse: what arrives from the browser is not trusted to be a single valid address.
  const { recipients } = parseRecipients(batch.slice(0, 5).map((r) => `${r.name} <${r.email}>`).join("\n"));

  for (const person of recipients) {
    try {
      await sendInvitation({
        ...person,
        subject: subject.trim().slice(0, 200),
        message: message.trim().slice(0, MESSAGE_LIMIT),
      });
      sent.push(person.email);
    } catch (err) {
      const reason = (err as Error).message;
      // Account limits and missing settings fail the same way for everyone.
      if (!(err instanceof BrevoError) || err.kind === "limit") {
        stopped = reason;
        break;
      }
      failed.push({ email: person.email, reason: err.kind === "uncertain" ? `${reason} (may have been sent)` : reason });
    }
  }

  forgetEmailEvents();
  return { sent, failed, stopped };
}

export async function testEmailAction(subject: string, message: string) {
  await auth.requireAdmin();
  const email = process.env.FUNDRAISER_ADMIN_EMAIL!.trim();
  try {
    await sendInvitation({ email, name: "Admin", subject, message, test: true });
    return { ok: `Test sent to ${email}.` };
  } catch (err) {
    return { error: (err as Error).message };
  }
}

export async function giftAction(_: string | null, form: FormData): Promise<string | null> {
  await auth.requireAdmin();
  const email = String(form.get("email") ?? "");
  const id = String(form.get("id") ?? "");
  const intent = String(form.get("intent") ?? "");
  try {
    const gift = (await listGifts()).find((g) => g.email === email && g.id === id);
    if (!gift) return "That request no longer exists.";
    const now = new Date().toISOString();

    let bank = "";
    if (intent === "invoice") {
      // Typed for this donor: the account to use depends on where they are.
      bank = String(form.get("bank") ?? "").replace(/\r/g, "").trim().slice(0, 600);
      if (bank.length < 10) return "Enter the bank details for this donor.";
      await sendNotice({
        to: email,
        tag: "trwf-invoice",
        subject: `Your invoice ${gift.id} from The Relevant Woman`,
        html: invoiceHtml(gift, bank, now),
      });
    }
    await updateGifts(email, (gifts) =>
      intent === "remove"
        ? gifts.filter((g) => g.id !== id)
        : gifts.map((g) =>
            g.id !== id ? g : intent === "invoice" ? { ...g, invoicedAt: now, bank } : intent === "received" ? { ...g, receivedAt: now } : g,
          ),
    );
  } catch (err) {
    return (err as Error).message;
  }
  revalidatePath("/fundraiser/admin");
  return null;
}
