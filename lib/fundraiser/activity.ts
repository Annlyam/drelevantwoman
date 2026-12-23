/** One row of Brevo's transactional events report. */
export type BrevoEvent = { email: string; event: string; date: string; messageId?: string; reason?: string; link?: string };

export type Person = {
  email: string;
  sentAt?: string;
  deliveredAt?: string;
  openedAt?: string;
  clickedAt?: string;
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

/** Folds the event log into one row per person, keeping the first time each thing happened. */
export function summarise(events: BrevoEvent[]): Person[] {
  const people = new Map<string, Person>();
  for (const e of [...events].sort((a, b) => Date.parse(a.date) - Date.parse(b.date))) {
    const email = e.email.toLowerCase();
    const person = people.get(email) ?? { email };
    people.set(email, person);
    const field = FIELD[e.event];
    if (field) person[field] ??= e.date;
    if (field === "bouncedAt" && e.reason) person.reason = e.reason;
  }
  return [...people.values()].reverse();
}

export function stage(p: Person): string {
  if (p.spamAt) return "Marked as spam";
  if (p.unsubscribedAt) return "Unsubscribed";
  if (p.bouncedAt) return "Bounced";
  if (p.clickedAt) return "Clicked";
  if (p.openedAt) return "Opened";
  if (p.deliveredAt) return "Delivered";
  return "Sent";
}

/** Drops every message sent before `since`, including opens and clicks that happened afterwards. */
export function sentSince(events: BrevoEvent[], since: string): BrevoEvent[] {
  const before = (e: BrevoEvent) => Date.parse(e.date) < Date.parse(since);
  const old = new Set(events.filter(before).map((e) => e.messageId).filter(Boolean));
  return events.filter((e) => !before(e) && !old.has(e.messageId));
}
