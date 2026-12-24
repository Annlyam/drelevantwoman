import { sentSince, summarise, type Person } from "@/lib/fundraiser/activity";
import { emailReport, listGifts, unsubscribedEmails } from "@/lib/fundraiser/brevo";
import { LIVE_SINCE } from "@/lib/fundraiser/config";
import type { DonorGift } from "@/lib/fundraiser/gifts";

/** Both come from Brevo. Either can fail without hiding the other. */
export async function dashboardData() {
  const [giftResult, emailResult] = await Promise.allSettled([
    listGifts(),
    Promise.all([emailReport(), unsubscribedEmails()]),
  ]);
  const errors: string[] = [];
  let gifts: DonorGift[] = [];
  let people: Person[] = [];

  if (giftResult.status === "fulfilled") gifts = giftResult.value;
  else errors.push(`Gift requests could not be loaded from Brevo. ${giftResult.reason.message}`);

  if (emailResult.status === "fulfilled") {
    const [{ events, unmatched }, unsubscribed] = emailResult.value;
    people = summarise(sentSince(events, LIVE_SINCE));
    if (!events.length && unmatched.total) {
      errors.push(
        `Brevo returned ${unmatched.total} email events, none marked as this fundraiser. ` +
          `Tags seen: ${unmatched.tags.join(", ")}. Fields: ${unmatched.fields.join(", ")}.`,
      );
    } else if (!events.length) errors.push("Brevo returned no email events at all for the last 90 days.");
    for (const p of people) if (unsubscribed.has(p.email)) p.unsubscribedAt ??= "yes";
  } else errors.push(`Email activity could not be loaded from Brevo. ${emailResult.reason.message}`);

  const asked = new Set(gifts.flatMap((g) => [g.email, g.invitee]).filter(Boolean));
  return { gifts, people, asked, errors };
}
