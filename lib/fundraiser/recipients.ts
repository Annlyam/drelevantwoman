export type Recipient = { email: string; name: string };

const EMAIL = /[A-Za-z0-9._%+'-]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9-]+)+/g;

/**
 * One person per line, in any of the usual shapes:
 *   Jane Doe <jane@x.com>   |  Jane Doe, jane@x.com  |  jane@x.com  Jane Doe  |  jane@x.com
 * Columns pasted from a spreadsheet (tab separated) work too.
 * A line with several addresses and no names (a pasted "a@x.com, b@y.com" list) yields each.
 */
export function parseRecipients(text: string) {
  const found = new Map<string, Recipient>();
  const invalid: string[] = [];
  let duplicates = 0;

  const add = (email: string, name: string) => {
    const key = email.toLowerCase();
    if (found.has(key)) duplicates++;
    else found.set(key, { email: key, name });
  };

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const emails = line.match(EMAIL) ?? [];
    if (emails.length === 0) {
      invalid.push(line);
      continue;
    }
    const rest = emails
      .reduce((s, e) => s.replace(e, " "), line)
      .replace(/mailto:/gi, " ")
      .replace(/[<>()[\]",;|\t]+/g, " ")
      .replace(/(^|\s)\.+(?=\s|$)/g, " ")
      .replace(/\s+/g, " ")
      .replace(/^[\s\-–—:]+|[\s\-–—:]+$/g, "");

    if (emails.length === 1) add(emails[0], rest.slice(0, 100));
    else if (!rest) emails.forEach((e) => add(e, ""));
    else invalid.push(line); // several addresses plus names: cannot tell whose name is whose
  }

  return { recipients: [...found.values()], invalid, duplicates };
}
