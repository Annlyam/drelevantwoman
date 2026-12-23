import { sentSince, summarise, type Person } from "@/lib/fundraiser/activity";
import { emailReport, unsubscribedEmails } from "@/lib/fundraiser/brevo";
import { LIVE_SINCE } from "@/lib/fundraiser/config";
import { listDonations, type Donation } from "@/lib/fundraiser/donations";

/** Donations come from Stripe, email activity from Brevo. Either can fail without hiding the other. */
export async function dashboardData() {
  const [donationResult, emailResult] = await Promise.allSettled([
    listDonations(),
    Promise.all([emailReport(), unsubscribedEmails()]),
  ]);
  const errors: string[] = [];
  let donations: Donation[] = [];
  let people: Person[] = [];

  if (donationResult.status === "fulfilled") donations = donationResult.value;
  else errors.push(`Donations could not be loaded from Stripe. ${donationResult.reason.message}`);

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

  const donated = new Set(donations.filter((d) => d.status === "paid" && d.invitee).map((d) => d.invitee));
  return { donations, people, donated, errors };
}
