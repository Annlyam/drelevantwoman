/** One row of Brevo's transactional events report. */
export type BrevoEvent = { email: string; event: string; date: string; messageId?: string; reason?: string; link?: string };

export type Person = {
  email: string;
  sentAt?: string;
  deliveredAt?: string;
  openedAt?: string;
  clickedAt?: string;
  /** Opens and clicks that look like a person rather than a mail scanner or privacy proxy. */
  personOpenedAt?: string;
  personClickedAt?: string;
  bouncedAt?: string;
  spamAt?: string;
  unsubscribedAt?: string;
  reason?: string;
};

const FIELD: Record<string, keyof Omit<Person, "email" | "reason">> = {
  requests: "sentAt",
  delivered: "deliveredAt",
  opened: "openedAt",
  loadedByProxy: "openedAt",
  clicks: "clickedAt",
  hardBounces: "bouncedAt",
  bounces: "bouncedAt",
  blocked: "bouncedAt",
  invalid: "bouncedAt",
  error: "bouncedAt",
  spam: "spamAt",
  unsubscribed: "unsubscribedAt",
};

/** Anything sooner than this after sending is taken to be a machine checking the message. */
export const AUTOMATIC_SECONDS = 60;

/** Folds the event log into one row per person, keeping the first time each thing happened. */
export function summarise(events: BrevoEvent[]): Person[] {
  const people = new Map<string, Person>();
  const sorted = [...events].sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
  // When each message arrived, or was sent if no delivery was reported.
  const arrived = new Map<string, number>();
  for (const event of ["requests", "delivered"]) {
    for (const e of sorted) if (e.event === event) arrived.set(e.messageId || e.email.toLowerCase(), Date.parse(e.date));
  }
  for (const e of sorted) {
    const email = e.email.toLowerCase();
    const person = people.get(email) ?? { email };
    people.set(email, person);
    const field = FIELD[e.event];
    if (field) person[field] ??= e.date;

    const start = arrived.get(e.messageId || email);
    const quick = start !== undefined && Date.parse(e.date) - start < AUTOMATIC_SECONDS * 1000;
    if (!quick && e.event === "opened") person.personOpenedAt ??= e.date;
    if (!quick && e.event === "clicks") {
      person.personClickedAt ??= e.date;
      person.personOpenedAt ??= e.date; // a click means it was opened, even with images blocked
    }
    if (field === "bouncedAt" && e.reason) person.reason = e.reason;
  }
  return [...people.values()].reverse();
}

export function stage(p: Person): string {
  if (p.spamAt) return "Marked as spam";
  if (p.unsubscribedAt) return "Unsubscribed";
  if (p.bouncedAt) return "Bounced";
  if (p.personClickedAt) return "Clicked";
  if (p.personOpenedAt) return "Opened";
  if (p.clickedAt || p.openedAt) return "Automatic check only";
  if (p.deliveredAt) return "Delivered";
  return "Sent";
}

/** Drops every message sent before `since`, including opens and clicks that happened afterwards. */
export function sentSince(events: BrevoEvent[], since: string): BrevoEvent[] {
  const before = (e: BrevoEvent) => Date.parse(e.date) < Date.parse(since);
  const old = new Set(events.filter(before).map((e) => e.messageId).filter(Boolean));
  return events.filter((e) => !before(e) && !old.has(e.messageId));
}
