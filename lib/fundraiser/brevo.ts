import { PROGRAM, required, siteUrl } from "./config";
import { invitationHtml, invitationText, personalise, SENDER_NAME } from "./template";
import { inviteToken } from "./token";
import type { BrevoEvent } from "./activity";

export class BrevoError extends Error {
  /** "limit": stop sending. "uncertain": it may have gone out. */
  kind: "rejected" | "limit" | "uncertain";
  constructor(message: string, kind: BrevoError["kind"]) {
    super(message);
    this.kind = kind;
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
    );
  }
  return data;
}

export async function sendInvitation(invite: {
  email: string;
  name: string;
  subject: string;
  message: string;
  test?: boolean;
}): Promise<void> {
  const base = siteUrl();
  const token = inviteToken(invite.email);
  const replyTo = process.env.FUNDRAISER_REPLY_TO_EMAIL || "drelevantwoman@gmail.com";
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

// Unsubscribes are kept in a Brevo contact list used only by this fundraiser, created on first use.
const UNSUBSCRIBE_LIST = "TRW fundraiser unsubscribes";

async function findUnsubscribeLists(): Promise<number[]> {
  const ids: number[] = [];
  for (let offset = 0; ; offset += 50) {
    const data = await brevo(`/contacts/lists?limit=50&offset=${offset}&sort=asc`);
    for (const list of data.lists ?? []) if (list.name === UNSUBSCRIBE_LIST) ids.push(list.id);
    if ((data.lists?.length ?? 0) < 50) return ids;
  }
}

/** Brevo does not promise list names are unique, so every list with our name counts. */
async function unsubscribeLists(): Promise<number[]> {
  const existing = await findUnsubscribeLists();
  if (existing.length) return existing;
  // A list has to live in a folder.
  const { folders } = await brevo("/contacts/folders?limit=1&offset=0");
  const folderId = folders?.[0]?.id ?? (await brevo("/contacts/folders", { name: "TRW fundraiser" })).id;
  return [(await brevo("/contacts/lists", { name: UNSUBSCRIBE_LIST, folderId })).id];
}

export async function unsubscribedEmails(): Promise<Set<string>> {
  const found = new Set<string>();
  for (const id of await unsubscribeLists()) {
    for (let offset = 0; ; offset += 500) {
      const data = await brevo(`/contacts/lists/${id}/contacts?limit=500&offset=${offset}`);
      for (const c of data.contacts ?? []) if (c.email) found.add(c.email.toLowerCase());
      if ((data.contacts?.length ?? 0) < 500) break;
    }
  }
  return found;
}

export async function addUnsubscribe(email: string): Promise<void> {
  const [id] = await unsubscribeLists();
  await brevo("/contacts", { email, listIds: [id], updateEnabled: true });
}
