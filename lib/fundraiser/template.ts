export const SENDER_NAME = "Iveren Ann Lyam";

export const DEFAULT_SUBJECT = "{first_name}, a personal note from Iveren";

export const DEFAULT_MESSAGE = `Dear {first_name},

I wanted to write to you personally.

I started The Relevant Woman because I believe every young woman has within her the power to transform not just her own life, but the world around her. We help young women grow in leadership, intelligence and independence, and we are now raising funds to carry that work further.

I would love for you to be part of it. You can read what we do and where your gift goes using the link below.

If you would like to know more, or simply have a question, just reply to this email. I would be glad to hear from you.

Warmly,
Iveren Ann Lyam
Founder, The Relevant Woman`;

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

const TITLES = /^(mr|mrs|ms|miss|mx|dr|prof|rev|pastor|chief|engr|barr|hon|sir|dame|lady|alhaji|hajia)\.?$/i;

/** "Jane Doe" -> "Jane". A name that starts with a title ("Dr. Ada Obi") is kept whole. */
export function firstName(name: string): string {
  const first = name.trim().split(/\s+/)[0] ?? "";
  return TITLES.test(first) ? name.trim() : first;
}

export const personalise = (text: string, name: string) =>
  text.replaceAll("{first_name}", () => firstName(name) || "Friend").replaceAll("{name}", () => name || "Friend");

type Invitation = { name: string; message: string; donateUrl: string; unsubscribeUrl: string };

// Looks like an email typed by hand: no buttons, colours or banners, which push mail into Gmail's Promotions tab.
export function invitationHtml(opts: Invitation) {
  const paragraphs = personalise(opts.message, opts.name)
    .split(/\n{2,}/)
    .map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"></head>
<body>
  ${paragraphs}
  <p><a href="${escapeHtml(opts.donateUrl)}">Read about our work and give here</a></p>
  <p>P.S. If you would rather not hear about this again, you can <a href="${escapeHtml(opts.unsubscribeUrl)}">unsubscribe</a>.</p>
</body></html>`;
}

export const invitationText = (opts: Invitation) =>
  `${personalise(opts.message, opts.name)}

Read about our work and give here: ${opts.donateUrl}

P.S. If you would rather not hear about this again, unsubscribe here: ${opts.unsubscribeUrl}`;
