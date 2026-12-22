export const DEFAULT_SUBJECT = "You're invited: empower women to lead, think and stand independent";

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

export function invitationHtml(opts: { name: string; message: string; donateUrl: string; unsubscribeUrl: string }) {
  const paragraphs = personalise(opts.message, opts.name)
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 18px">${escapeHtml(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:24px 12px;background:#f6f5f7;font-family:Arial,sans-serif">
  <div style="max-width:600px;margin:0 auto;background:#3a225c;border-radius:16px;overflow:hidden;color:#ffffff">
    <div style="padding:28px;text-align:center;background:#2c144c;font-size:22px;font-weight:bold;text-transform:uppercase">
      The Relevant <span style="color:#f9f871">Woman</span>
    </div>
    <div style="padding:32px 28px;font-size:16px;line-height:1.6">
      ${paragraphs}
      <p style="text-align:center;margin:28px 0 8px">
        <a href="${escapeHtml(opts.donateUrl)}" style="display:inline-block;background:#f9f871;color:#3a225c;padding:14px 30px;border-radius:8px;font-weight:bold;text-decoration:none">Join the movement</a>
      </p>
    </div>
    <div style="padding:20px;text-align:center;background:#2c144c;font-size:12px;color:#c9bfd8">
      You received this because The Relevant Woman invited you to this fundraiser.<br>
      <a href="${escapeHtml(opts.unsubscribeUrl)}" style="color:#fc98ac">Unsubscribe</a>
    </div>
  </div>
</body></html>`;
}
