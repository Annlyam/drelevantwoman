import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

const COOKIE = "trwf_admin";
const HOURS = 12;

// Without a database this counts per server instance, so it slows guessing rather than capping it.
// The real protection is a long, random FUNDRAISER_ADMIN_PASSWORD.
const attempts = new Map<string, number[]>();

export function safeEqual(a: string, b: string): boolean {
  const hash = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(hash(a), hash(b));
}

/** Returns null unless the admin is fully configured, so a half-set-up deploy stays locked. */
function adminConfig() {
  const email = process.env.FUNDRAISER_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.FUNDRAISER_ADMIN_PASSWORD ?? "";
  const secret = process.env.FUNDRAISER_SESSION_SECRET ?? "";
  if (!email || password.length < 12 || secret.length < 32) return null;
  return { email, password, secret };
}

// The password is part of the signature, so changing it signs out existing sessions.
const sign = (c: NonNullable<ReturnType<typeof adminConfig>>, expires: string) =>
  createHmac("sha256", c.secret).update(`${expires}\n${c.email}\n${c.password}`).digest("base64url");

export async function isAdmin(): Promise<boolean> {
  const config = adminConfig();
  const value = (await cookies()).get(COOKIE)?.value;
  if (!config || !value) return false;
  const [expires, signature] = value.split(".");
  return Boolean(signature) && Number(expires) > Date.now() && safeEqual(signature, sign(config, expires));
}

export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/fundraiser/admin");
}

export async function login(email: string, password: string): Promise<string | null> {
  const config = adminConfig();
  if (!config) return "Admin is not configured. Set FUNDRAISER_ADMIN_EMAIL, FUNDRAISER_ADMIN_PASSWORD (12+ chars) and FUNDRAISER_SESSION_SECRET (32+ chars).";

  const h = await headers();
  const ip = h.get("x-real-ip") || h.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const recent = (attempts.get(ip) ?? []).filter((at) => at > Date.now() - 15 * 60_000);
  if (recent.length >= 10) return "Too many attempts. Try again in 15 minutes.";
  attempts.set(ip, [...recent, Date.now()]);

  const emailOk = safeEqual(email.trim().toLowerCase(), config.email);
  const passwordOk = safeEqual(password, config.password);
  if (!emailOk || !passwordOk) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return "Wrong email or password.";
  }

  attempts.delete(ip);
  const expires = String(Date.now() + HOURS * 3600_000);
  (await cookies()).set(COOKIE, `${expires}.${sign(config, expires)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/fundraiser",
    maxAge: HOURS * 3600,
  });
  return null;
}

export async function logout() {
  (await cookies()).delete({ name: COOKIE, path: "/fundraiser" });
}
