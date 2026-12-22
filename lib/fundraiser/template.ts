export const DEFAULT_SUBJECT = "{name}, an invitation from The Relevant Woman";

export const DEFAULT_MESSAGE = `Dear {name},

You are invited to join a movement that empowers women in leadership, intelligence and independence.

The Relevant Woman is raising funds to help young women find their voice, sharpen their minds and build lives on their own terms. We believe you are someone who would want to be part of that.

Every gift counts. Thank you for considering it.

With gratitude,
The Relevant Woman Team`;

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export const personalise = (text: string, name: string) => text.replaceAll("{name}", () => name || "Friend");

type Invitation = { name: string; message: string; donateUrl: string; unsubscribeUrl: string };

// Deliberately plain, like a letter: banners and heavy styling push mail into Gmail's Promotions tab.
export function invitationHtml(opts: Invitation) {
  const paragraphs = personalise(opts.message, opts.name)
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 16px">${escapeHtml(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:16px;font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#222222">
  <div style="max-width:580px">
    ${paragraphs}
    <p style="margin:24px 0"><a href="${escapeHtml(opts.donateUrl)}" style="display:inline-block;background:#3a225c;color:#ffffff;padding:10px 20px;border-radius:6px;text-decoration:none">Join the movement</a></p>
    <p style="margin:32px 0 0;font-size:12px;color:#777777">You received this because The Relevant Woman invited you to this fundraiser. <a href="${escapeHtml(opts.unsubscribeUrl)}" style="color:#777777">Unsubscribe</a></p>
  </div>
</body></html>`;
}

export const invitationText = (opts: Invitation) =>
  `${personalise(opts.message, opts.name)}

Join the movement: ${opts.donateUrl}

You received this because The Relevant Woman invited you to this fundraiser.
Unsubscribe: ${opts.unsubscribeUrl}`;
