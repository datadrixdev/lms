import crypto from "crypto";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import {
  getAccountById,
  getStudentByAccountId,
  getUserDevices,
  LMSAccountRecord,
  StudentRecord,
} from "./db";

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "datadrix-secret-key-production-lms-super-secure"
);
const COOKIE_NAME = "datadrix_session";
const DEVICE_COOKIE_NAME = "datadrix_device_token";

export function verifyWerkzeugPassword(password: string, storedHash: string): boolean {
  if (!storedHash) return false;
  try {
    if (storedHash.startsWith("scrypt:")) {
      const parts = storedHash.split("$");
      const [_, N, r, p] = parts[0].split(":").map(Number);
      const salt = parts[1];
      const hashHex = parts[2];
      const derived = crypto.scryptSync(
        password,
        salt,
        Buffer.from(hashHex, "hex").length,
        {
          N: N || 32768,
          r: r || 8,
          p: p || 1,
          maxmem: 128 * 1024 * 1024,
        }
      );
      return crypto.timingSafeEqual(Buffer.from(hashHex, "hex"), derived);
    }
  } catch (err) {
    console.error("Password verification error:", err);
  }
  return false;
}

export function hashWerkzeugPassword(password: string): string {
  const salt = crypto
    .randomBytes(12)
    .toString("base64")
    .replace(/[^a-zA-Z0-9]/g, "a")
    .slice(0, 16);
  const N = 32768,
    r = 8,
    p = 1,
    keyLen = 64;
  const derived = crypto.scryptSync(password, salt, keyLen, {
    N,
    r,
    p,
    maxmem: 128 * 1024 * 1024,
  });
  return `scrypt:${N}:${r}:${p}$${salt}$${derived.toString("hex")}`;
}

export async function createSession(account: LMSAccountRecord, needsOnboarding = false) {
  const cookieStore = await cookies();
  const token = await new SignJWT({
    accountId: account.id,
    email: account.email,
    role: account.role,
    studentId: account.student_id || undefined,
    mustChangePassword: Boolean(account.must_change_password),
    needsOnboarding: Boolean(needsOnboarding),
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(JWT_SECRET);

  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return token;
}

export async function getSession(): Promise<{
  account: LMSAccountRecord;
  student?: StudentRecord;
  deviceLocked?: boolean;
  needsOnboarding?: boolean;
} | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) return null;

    const { payload } = await jwtVerify(token, JWT_SECRET);
    const accountId = payload.accountId as number;
    const account = getAccountById(accountId);
    if (!account || !account.is_active_account) return null;

    const student = getStudentByAccountId(accountId);
    const needsOnboarding = Boolean(payload.needsOnboarding);

    // Read-only device policy check
    let deviceLocked = false;
    if (account.role === "student" && !needsOnboarding) {
      const devices = getUserDevices(account.id);
      const deviceToken = cookieStore.get(DEVICE_COOKIE_NAME)?.value;
      if (deviceToken) {
        const existing = devices.find((d) => d.device_token === deviceToken);
        if (!existing && devices.length >= 3) {
          deviceLocked = true;
        }
      } else if (devices.length >= 3) {
        deviceLocked = true;
      }
    }

    return { account, student, deviceLocked, needsOnboarding };
  } catch (err: any) {
    if (err?.digest === "DYNAMIC_SERVER_USAGE") {
      throw err;
    }
    return null;
  }
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}
