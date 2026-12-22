import { NextRequest, NextResponse } from "next/server";
import { stage } from "@/lib/fundraiser/activity";
import { isAdmin } from "@/lib/fundraiser/auth";
import { toCsv } from "@/lib/fundraiser/csv";
import { dashboardData } from "../data";

export async function GET(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const type = req.nextUrl.searchParams.get("type") === "emails" ? "emails" : "donations";
  const { donations, people, donated, errors } = await dashboardData();
  // Never hand out a file that silently lacks records.
  if (errors.some((e) => e.includes("could not be loaded"))) return NextResponse.json({ error: errors.join(" ") }, { status: 502 });

  const rows =
    type === "donations"
      ? donations.map((d) => ({ ...d, amount: d.amount / 100, refunded: d.refunded / 100 }))
      : people.map((p) => ({
          email: p.email,
          latest: stage(p),
          sent: p.sentAt,
          delivered: p.deliveredAt,
          opened: p.openedAt,
          clicked: p.clickedAt,
          bounced: p.bouncedAt,
          donated: donated.has(p.email) ? "yes" : "no",
        }));

  return new NextResponse(toCsv(rows), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${type}.csv"`,
      "cache-control": "no-store",
    },
  });
}
