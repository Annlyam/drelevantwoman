export function toCsv(rows: Record<string, unknown>[]): string {
  if (!rows.length) return "";
  const cell = (value: unknown) => {
    let s = value instanceof Date ? value.toISOString() : String(value ?? "");
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // stop spreadsheets running donor-supplied text as formulas
    return `"${s.replaceAll('"', '""')}"`;
  };
  const keys = [...new Set(rows.flatMap(Object.keys))];
  return [keys.join(","), ...rows.map((r) => keys.map((k) => cell(r[k])).join(","))].join("\r\n");
}
