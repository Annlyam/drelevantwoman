export const SENDER_NAME = "Iveren Ann Lyam";

export const DEFAULT_SUBJECT = "{first_name}, a personal note from Iveren";

export const DEFAULT_MESSAGE = `Dear {first_name},

I wanted to write to you personally.

I started The Relevant Woman because I believe every young woman has within her the power to transform not just her own life, but the world around her. We help young women grow in leadership, intelligence and independence, and we are now raising funds to pay the facilitators who teach in The Relevant Woman Academy.

I would love for you to be part of it. You can read what we do and where your gift goes using the button below.

If you would like to know more, or simply have a question, tap "Ask a question" below or simply reply to this email. I would be glad to hear from you.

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

type Invitation = {
  name: string;
  message: string;
  donateUrl: string;
  unsubscribeUrl: string;
  askUrl: string;
  logoUrl: string;
};

const button = (url: string, label: string, style: string) =>
  `<a href="${escapeHtml(url)}" style="display:inline-block;margin:6px;padding:13px 26px;border-radius:8px;font-weight:bold;text-decoration:none;${style}">${label}</a>`;

export function invitationHtml(opts: Invitation) {
  const paragraphs = personalise(opts.message, opts.name)
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 18px">${escapeHtml(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:24px 12px;background:#f6f5f7;font-family:Arial,sans-serif">
  <div style="max-width:600px;margin:0 auto;background:#3a225c;border-radius:16px;overflow:hidden;color:#ffffff">
    <div style="padding:24px;text-align:center;background:#2c144c">
      <img src="${escapeHtml(opts.logoUrl)}" alt="The Relevant Woman" width="150" style="display:inline-block;width:150px;max-width:60%;height:auto;border:0;color:#ffffff;font-size:20px;font-weight:bold">
    </div>
    <div style="padding:32px 28px;font-size:16px;line-height:1.6">
      ${paragraphs}
      <p style="text-align:center;margin:28px 0 8px">
        ${button(opts.donateUrl, "Join the movement", "background:#f9f871;color:#3a225c;border:2px solid #f9f871")}
        ${button(opts.askUrl, "Ask a question", "color:#ffffff;border:2px solid #fc98ac")}
      </p>
    </div>
    <div style="padding:20px;text-align:center;background:#2c144c;font-size:12px;color:#c9bfd8">
      You received this because The Relevant Woman invited you to this fundraiser.<br>
      <a href="${escapeHtml(opts.unsubscribeUrl)}" style="color:#fc98ac">Unsubscribe</a>
    </div>
  </div>
</body></html>`;
}

export const invitationText = (opts: Invitation) =>
  `${personalise(opts.message, opts.name)}

Join the movement: ${opts.donateUrl}

Ask a question: just reply to this email.

If you would rather not hear about this again, unsubscribe here: ${opts.unsubscribeUrl}`;
