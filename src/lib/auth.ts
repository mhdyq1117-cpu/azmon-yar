import { getDb, upsertTeacher, type TeacherRow } from "@/lib/db";

/**
 * احراز هویت داخلی معلم روی Cloudflare D1 (ایمیل + رمز عبور).
 * جایگزین Supabase Auth شده است تا ورود به هیچ سرویس بیرونی وابسته نباشد.
 * جدول‌ها به‌صورت idempotent هنگام اجرا ساخته می‌شوند؛ اسکیما در
 * migrations/0002_auth.sql هم مستند شده است.
 */

export const SESSION_COOKIE = "azmon_session";
export const SESSION_MAX_AGE = 30 * 24 * 60 * 60; // ۳۰ روز (ثانیه)

const PBKDF2_ITERATIONS = 100_000;

let schemaReady: Promise<void> | null = null;

export function ensureAuthSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = (async () => {
      const db = await getDb();
      await db.batch([
        db.prepare(
          `CREATE TABLE IF NOT EXISTS auth_users (
             email TEXT PRIMARY KEY,
             teacher_id TEXT NOT NULL,
             password_hash TEXT NOT NULL,
             salt TEXT NOT NULL,
             created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
           )`
        ),
        db.prepare(
          `CREATE TABLE IF NOT EXISTS sessions (
             token_hash TEXT PRIMARY KEY,
             teacher_id TEXT NOT NULL,
             expires_at TEXT NOT NULL,
             created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
           )`
        ),
        db.prepare(
          `CREATE INDEX IF NOT EXISTS idx_sessions_teacher ON sessions(teacher_id)`
        ),
      ]);
    })().catch((err) => {
      schemaReady = null;
      throw err;
    });
  }
  return schemaReady;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function fromHex(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

async function hashPassword(password: string, salt: Uint8Array): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: salt as BufferSource, iterations: PBKDF2_ITERATIONS },
    key,
    256
  );
  return toHex(new Uint8Array(bits));
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return toHex(new Uint8Array(digest));
}

export type RegisterResult =
  | { ok: true; teacher: TeacherRow; token: string }
  | { ok: false; status: number; message: string };

export async function registerTeacher(emailRaw: string, password: string): Promise<RegisterResult> {
  const email = normalizeEmail(emailRaw);
  await ensureAuthSchema();
  const db = await getDb();

  const existing = await db
    .prepare(`SELECT email FROM auth_users WHERE email = ?`)
    .bind(email)
    .first<{ email: string }>();
  if (existing) {
    return {
      ok: false,
      status: 409,
      message: "این ایمیل قبلاً ثبت‌نام کرده است؛ وارد شوید یا ایمیل دیگری امتحان کنید.",
    };
  }

  const teacherId = crypto.randomUUID();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const passwordHash = await hashPassword(password, salt);

  const teacher = await upsertTeacher(teacherId, email);
  try {
    await db
      .prepare(
        `INSERT INTO auth_users (email, teacher_id, password_hash, salt) VALUES (?, ?, ?, ?)`
      )
      .bind(email, teacherId, passwordHash, toHex(salt))
      .run();
  } catch {
    // رقابت هم‌زمان روی یک ایمیل
    return {
      ok: false,
      status: 409,
      message: "این ایمیل قبلاً ثبت‌نام کرده است؛ وارد شوید یا ایمیل دیگری امتحان کنید.",
    };
  }

  const token = await createSession(teacherId);
  return { ok: true, teacher, token };
}

export type LoginResult =
  | { ok: true; teacher: TeacherRow; token: string }
  | { ok: false; status: number; message: string };

export async function loginTeacher(emailRaw: string, password: string): Promise<LoginResult> {
  const email = normalizeEmail(emailRaw);
  await ensureAuthSchema();
  const db = await getDb();

  const row = await db
    .prepare(`SELECT teacher_id, password_hash, salt FROM auth_users WHERE email = ?`)
    .bind(email)
    .first<{ teacher_id: string; password_hash: string; salt: string }>();

  // حتی وقتی کاربر نیست، هش محاسبه می‌شود تا زمان پاسخ لو ندهد ایمیل وجود دارد یا نه
  const salt = row ? fromHex(row.salt) : new Uint8Array(16);
  const candidate = await hashPassword(password, salt);
  if (!row || !constantTimeEqual(candidate, row.password_hash)) {
    return { ok: false, status: 401, message: "ایمیل یا رمز عبور اشتباه است." };
  }

  const teacher = await db
    .prepare(`SELECT * FROM teachers WHERE id = ?`)
    .bind(row.teacher_id)
    .first<TeacherRow>();
  if (!teacher) {
    return { ok: false, status: 401, message: "ایمیل یا رمز عبور اشتباه است." };
  }

  const token = await createSession(row.teacher_id);
  return { ok: true, teacher, token };
}

async function createSession(teacherId: string): Promise<string> {
  const db = await getDb();
  const token = toHex(crypto.getRandomValues(new Uint8Array(32)));
  const tokenHash = await sha256Hex(token);
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE * 1000).toISOString();
  await db
    .prepare(`INSERT INTO sessions (token_hash, teacher_id, expires_at) VALUES (?, ?, ?)`)
    .bind(tokenHash, teacherId, expiresAt)
    .run();
  return token;
}

export async function teacherFromSessionToken(token: string | undefined): Promise<TeacherRow | null> {
  if (!token) return null;
  await ensureAuthSchema();
  const db = await getDb();
  const tokenHash = await sha256Hex(token);
  const row = await db
    .prepare(
      `SELECT t.* FROM sessions s JOIN teachers t ON t.id = s.teacher_id
       WHERE s.token_hash = ? AND s.expires_at > ?`
    )
    .bind(tokenHash, new Date().toISOString())
    .first<TeacherRow>();
  return row ?? null;
}

export async function deleteSession(token: string | undefined): Promise<void> {
  if (!token) return;
  await ensureAuthSchema();
  const db = await getDb();
  const tokenHash = await sha256Hex(token);
  await db.prepare(`DELETE FROM sessions WHERE token_hash = ?`).bind(tokenHash).run();
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_MAX_AGE,
  };
}
