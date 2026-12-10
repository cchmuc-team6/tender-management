import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { db } from "./db";

/**
 * Accounts and sessions (DECISIONS.md D9 to D11).
 * - Passwords and one-time tokens are stored only as salted scrypt hashes (node:crypto, no extra package).
 * - The session is a signed cookie "userId.expiry.signature"; SESSION_SECRET signs it. Without the variable a
 *   random secret per server start is used, so a restart signs everybody out.
 */
export type Role = "TENDER_OWNER" | "CLIENT" | "VENDOR";
export type User = { user_id: number; org_id: number; role: Role; name: string; email: string; org_name: string };

const COOKIE = "tp_session";
const SESSION_HOURS = 12;
const MAX_FAILED = 5;
const LOCK_MINUTES = 15;

const g = globalThis as unknown as { __sessionSecret?: string };
function secret(): string {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  g.__sessionSecret ??= randomBytes(32).toString("hex");
  return g.__sessionSecret;
}

export function hashSecret(plain: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(plain, salt, 32);
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}

export function verifySecret(plain: string, stored: string | null): boolean {
  if (!stored) return false;
  const [scheme, saltHex, hashHex] = stored.split("$");
  if (scheme !== "scrypt" || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = scryptSync(plain, Buffer.from(saltHex, "hex"), expected.length);
  return timingSafeEqual(actual, expected);
}

function sign(value: string): string {
  return createHmac("sha256", secret()).update(value).digest("hex");
}

export async function startSession(userId: number) {
  const expires = Date.now() + SESSION_HOURS * 3600_000;
  const value = `${userId}.${expires}`;
  (await cookies()).set(COOKIE, `${value}.${sign(value)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(expires),
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

/** The signed-in user, or null. */
export async function currentUser(): Promise<User | null> {
  // Request-time only: sessions, database and the clock must never be prerendered.
  await connection();
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const [id, expires, signature] = raw.split(".");
  if (!id || !expires || !signature) return null;
  const expected = Buffer.from(sign(`${id}.${expires}`));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  if (Number(expires) < Date.now()) return null;
  const user = db()
    .prepare(
      `SELECT u.user_id, u.org_id, u.role, u.name, u.email, o.name AS org_name
       FROM user u JOIN organization o ON o.org_id = u.org_id WHERE u.user_id = ? AND u.is_active = 1`,
    )
    .get(Number(id)) as User | undefined;
  return user ?? null;
}

/** The signed-in user with one of the given roles; otherwise redirect to the sign-in page. */
export async function requireUser(...roles: Role[]): Promise<User> {
  const user = await currentUser();
  if (!user) redirect("/sign-in");
  if (roles.length && !roles.includes(user.role)) redirect(homeOf(user.role));
  return user;
}

export function homeOf(role: Role): string {
  return role === "VENDOR" ? "/vendor" : "/owner";
}

export type SignInResult = { ok: true; user: User } | { ok: false; error: string };

/** Checks email and password, counts failed attempts and locks the account for a while after too many. */
export function checkCredentials(email: string, password: string): SignInResult {
  const database = db();
  const row = database
    .prepare("SELECT user_id, password_hash, failed_login_count, locked_until, is_active FROM user WHERE email = ?")
    .get(email.trim().toLowerCase()) as
    | { user_id: number; password_hash: string | null; failed_login_count: number; locked_until: string | null; is_active: number }
    | undefined;
  const generic = "Email or password is wrong.";
  if (!row || !row.is_active) return { ok: false, error: generic };
  if (row.locked_until && row.locked_until > new Date().toISOString()) {
    return { ok: false, error: `Too many failed attempts. Try again after ${new Date(row.locked_until).toLocaleTimeString("en-GB")}.` };
  }
  if (!row.password_hash) return { ok: false, error: "This account has no password yet. Use the set-up link you received." };
  if (!verifySecret(password, row.password_hash)) {
    const failed = row.failed_login_count + 1;
    const lock = failed >= MAX_FAILED ? new Date(Date.now() + LOCK_MINUTES * 60_000).toISOString() : null;
    database
      .prepare("UPDATE user SET failed_login_count = ?, locked_until = ? WHERE user_id = ?")
      .run(lock ? 0 : failed, lock, row.user_id);
    return { ok: false, error: generic };
  }
  database
    .prepare("UPDATE user SET failed_login_count = 0, locked_until = NULL, last_login_at = ? WHERE user_id = ?")
    .run(new Date().toISOString(), row.user_id);
  const user = database
    .prepare(
      `SELECT u.user_id, u.org_id, u.role, u.name, u.email, o.name AS org_name
       FROM user u JOIN organization o ON o.org_id = u.org_id WHERE u.user_id = ?`,
    )
    .get(row.user_id) as User;
  return { ok: true, user };
}

/** Creates a one-time password set-up token for a user; returns the plain token (only shown once). */
export function createSetupToken(userId: number): string {
  const token = randomBytes(24).toString("base64url");
  const expires = new Date(Date.now() + 7 * 24 * 3600_000).toISOString();
  db()
    .prepare("INSERT INTO password_setup (user_id, token_hash, expires_at) VALUES (?, ?, ?)")
    .run(userId, hashSecret(token), expires);
  return token;
}

/** Finds the open set-up record for a token (tokens are hashed, so all open ones are checked). */
export function findSetup(token: string): { setup_id: number; user_id: number; email: string; name: string } | null {
  const rows = db()
    .prepare(
      `SELECT p.setup_id, p.user_id, p.token_hash, u.email, u.name FROM password_setup p JOIN user u ON u.user_id = p.user_id
       WHERE p.used_at IS NULL AND p.expires_at > ?`,
    )
    .all(new Date().toISOString()) as { setup_id: number; user_id: number; token_hash: string; email: string; name: string }[];
  const hit = rows.find((r) => verifySecret(token, r.token_hash));
  return hit ? { setup_id: hit.setup_id, user_id: hit.user_id, email: hit.email, name: hit.name } : null;
}

/** Password used for the seeded demo accounts: DEMO_PASSWORD, or a random one printed to the server log. */
export function demoPassword(): string {
  if (process.env.DEMO_PASSWORD) return process.env.DEMO_PASSWORD;
  const password = randomBytes(6).toString("base64url");
  console.log(`[seed] DEMO_PASSWORD not set; demo accounts use the password: ${password}`);
  return password;
}
