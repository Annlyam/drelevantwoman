import { PROGRAM, required, siteUrl } from "./config";
import { invitationHtml, invitationText, personalise, SENDER_NAME } from "./template";
import { inviteToken } from "./token";
import type { BrevoEvent } from "./activity";
import { parseGifts, type DonorGift, type Gift } from "./gifts";

export class BrevoError extends Error {
  /** "limit": stop sending. "uncertain": it may have gone out. */
  kind: "rejected" | "limit" | "uncertain";
  status?: number;
  constructor(message: string, kind: BrevoError["kind"], status?: number) {
    super(message);
    this.kind = kind;
    this.status = status;
  }
}

async function brevo(path: string, body?: unknown): Promise<any> {
  const apiKey = required("BREVO_API_KEY");
  let response: Response;
  try {
    response = await fetch(`https://api.brevo.com/v3${path}`, {
      method: body ? "POST" : "GET",
      headers: { "api-key": apiKey, "content-type": "application/json", accept: "application/json" },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
  } catch (err) {
    throw new BrevoError(`No answer from Brevo: ${(err as Error).message}`, "uncertain");
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    // Account-wide problems would fail every remaining recipient too.
    const accountWide = [401, 402, 403, 429].includes(response.status) || data.code === "not_enough_credits";
    throw new BrevoError(
      `Brevo ${response.status}: ${data.message || response.statusText}`,
      accountWide ? "limit" : response.status >= 500 ? "uncertain" : "rejected",
      response.status,
    );
  }
  return data;
}

const replyAddress = () => process.env.FUNDRAISER_REPLY_TO_EMAIL || "drelevantwoman@gmail.com";

export async function sendInvitation(invite: {
  email: string;
  name: string;
  subject: string;
  message: string;
  test?: boolean;
}): Promise<void> {
  const base = siteUrl();
  const token = inviteToken(invite.email);
  const replyTo = replyAddress();
  const letter = {
    name: invite.name,
    message: invite.message,
    donateUrl: `${base}?i=${token}`,
    unsubscribeUrl: `${base}/unsubscribe?i=${token}`,
    askUrl: `mailto:${replyTo}?subject=${encodeURIComponent("A question about The Relevant Woman")}`,
    logoUrl: `${new URL(base).origin}/assets/images/logo/rellogo.png`,
  };
  await brevo("/smtp/email", {
    // A real person's address, not "noreply": people are invited to write back.
    sender: { name: SENDER_NAME, email: process.env.FUNDRAISER_EMAIL_FROM || required("EMAIL_FROM") },
    replyTo: { name: SENDER_NAME, email: replyTo },
    to: [invite.name ? { email: invite.email, name: invite.name } : { email: invite.email }],
    subject: (invite.test ? "[TEST] " : "") + personalise(invite.subject, invite.name),
    htmlContent: invitationHtml(letter),
    textContent: invitationText(letter),
    // The tag is how the dashboard finds these emails again. Tests are kept out of it.
    tags: [invite.test ? `${PROGRAM}-test` : PROGRAM],
  });
}

// Brevo allows very few calls to the events report (about 5 a minute), so results are briefly reused.
type Report = { events: BrevoEvent[]; unmatched: { total: number; tags: string[]; fields: string[] } };
let cache: ({ at: number } & Report) | undefined;
const PAGE = 2500;
const OURS = new RegExp(`${PROGRAM}(?!-test)`);

/**
 * Email activity for this program over the last 90 days (the longest window Brevo will return).
 * Matched here rather than with Brevo's tag filter, which returned nothing for tagged emails.
 */
export async function emailReport(fresh = false): Promise<Report> {
  if (!fresh && cache && Date.now() - cache.at < 60_000) return cache;
  const all: any[] = [];
  for (let page = 0; ; page++) {
    if (page === 4) throw new Error("Too much email activity to read at once.");
    const data = await brevo(`/smtp/statistics/events?days=90&limit=${PAGE}&offset=${page * PAGE}`);
    all.push(...(data.events ?? []));
    if ((data.events?.length ?? 0) < PAGE) break;
  }
  const tagOf = (e: any) => String(e.tag ?? e.tags ?? "");
  cache = {
    at: Date.now(),
    events: all.filter((e) => OURS.test(tagOf(e))),
    // Shown on the dashboard if nothing matches, to reveal what Brevo actually returns. No addresses.
    unmatched: {
      total: all.length,
      tags: [...new Set(all.map((e) => tagOf(e) || "(none)"))].slice(0, 10),
      fields: Object.keys(all[0] ?? {}),
    },
  };
  return cache;
}

export const forgetEmailEvents = () => {
  cache = undefined;
};

// Lists used only by this fundraiser, created on first use.
const UNSUBSCRIBE_LIST = "TRW fundraiser unsubscribes";
const GIFT_LIST = "TRW fundraiser gift requests";
const GIFT_FIELD = "TRWF_GIFTS";

/** Brevo does not promise list names are unique, so every list with the name counts. */
async function listsNamed(name: string): Promise<number[]> {
  const ids: number[] = [];
  for (let offset = 0; ; offset += 50) {
    const data = await brevo(`/contacts/lists?limit=50&offset=${offset}&sort=asc`);
    for (const list of data.lists ?? []) if (list.name === name) ids.push(list.id);
    if ((data.lists?.length ?? 0) < 50) break;
  }
  if (ids.length) return ids;
  // A list has to live in a folder.
  const { folders } = await brevo("/contacts/folders?limit=1&offset=0");
  const folderId = folders?.[0]?.id ?? (await brevo("/contacts/folders", { name: "TRW fundraiser" })).id;
  return [(await brevo("/contacts/lists", { name, folderId })).id];
}

async function contactsIn(listName: string): Promise<any[]> {
  const contacts: any[] = [];
  for (const id of await listsNamed(listName)) {
    for (let offset = 0; ; offset += 500) {
      const data = await brevo(`/contacts/lists/${id}/contacts?limit=500&offset=${offset}`);
      contacts.push(...(data.contacts ?? []));
      if ((data.contacts?.length ?? 0) < 500) break;
    }
  }
  return contacts.filter((c) => c.email);
}

export async function unsubscribedEmails(): Promise<Set<string>> {
  return new Set((await contactsIn(UNSUBSCRIBE_LIST)).map((c) => c.email.toLowerCase()));
}

export async function addUnsubscribe(email: string): Promise<void> {
  const [id] = await listsNamed(UNSUBSCRIBE_LIST);
  await brevo("/contacts", { email, listIds: [id], updateEnabled: true });
}

export async function listGifts(): Promise<DonorGift[]> {
  return (await contactsIn(GIFT_LIST))
    .flatMap((c) => parseGifts(c.attributes?.[GIFT_FIELD]).map((g) => ({ ...g, email: c.email.toLowerCase() })))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** Rewrites one donor's gifts. `change` receives what is stored now. */
export async function updateGifts(email: string, change: (gifts: Gift[]) => Gift[]): Promise<void> {
  let stored: unknown;
  try {
    stored = (await brevo(`/contacts/${encodeURIComponent(email)}?identifierType=email_id`)).attributes?.[GIFT_FIELD];
  } catch (err) {
    if (!(err instanceof BrevoError && err.status === 404)) throw err;
  }
  try {
    await brevo(`/contacts/attributes/normal/${GIFT_FIELD}`, { type: "text" });
  } catch (err) {
    if (!(err instanceof BrevoError && err.status === 400)) throw err; // 400: it already exists
  }
  const [id] = await listsNamed(GIFT_LIST);
  const gifts = change(parseGifts(stored)).slice(-10);
  await brevo("/contacts", { email, listIds: [id], attributes: { [GIFT_FIELD]: JSON.stringify(gifts) }, updateEnabled: true });
}

/** A plain email outside the invitation tracking, so it does not show up in the activity list. */
export async function sendNotice(mail: { to: string; subject: string; html: string; tag: "trwf-notice" | "trwf-invoice"; replyTo?: string }) {
  await brevo("/smtp/email", {
    sender: { name: "The Relevant Woman", email: process.env.FUNDRAISER_EMAIL_FROM || required("EMAIL_FROM") },
    replyTo: { email: mail.replyTo || replyAddress() },
    to: [{ email: mail.to }],
    subject: mail.subject,
    htmlContent: mail.html,
    tags: [mail.tag],
  });
}
