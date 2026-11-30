import crypto from "crypto";
import { cache } from "react";
import { SignJWT, jwtVerify } from "jose";
import { cookies, headers } from "next/headers";
import {
  AUTH_SYNC_TABLES,
  db,
  getAccountById,
  getStudentByAccountId,
  getUserDevices,
  getDeviceByToken,
  registerUserDevice,
  updateLastActiveDevice,
  ensureMongoSynced,
  LMSAccountRecord,
  StudentRecord,
} from "./db";
import { getMongoDb } from "./mongodb";

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "datadrix-secret-key-production-lms-super-secure"
);
const COOKIE_NAME = "datadrix_session";
export const DEVICE_COOKIE_NAME = "datadrix_device_token";

export function parseDeviceInfo(userAgent: string, ip: string) {
  let browser = "Web Browser";
  let os = "Unknown OS";
  let deviceType = "desktop";

  const ua = userAgent || "";

  if (/mobile/i.test(ua)) {
    deviceType = "mobile";
  } else if (/tablet|ipad/i.test(ua)) {
    deviceType = "tablet";
  }

  if (/windows/i.test(ua)) {
    os = "Windows";
  } else if (/android/i.test(ua)) {
    os = "Android";
    deviceType = "mobile";
  } else if (/iphone|ipod/i.test(ua)) {
    os = "iOS";
    deviceType = "mobile";
  } else if (/ipad/i.test(ua)) {
    os = "iPadOS";
    deviceType = "tablet";
  } else if (/macintosh|mac os x/i.test(ua)) {
    os = "macOS";
  } else if (/linux/i.test(ua)) {
    os = "Linux";
  }

  if (/edg/i.test(ua)) {
    browser = "Microsoft Edge";
  } else if (/opr|opera/i.test(ua)) {
    browser = "Opera";
  } else if (/chrome|crios/i.test(ua)) {
    browser = "Google Chrome";
  } else if (/firefox|fxios/i.test(ua)) {
    browser = "Mozilla Firefox";
  } else if (/safari/i.test(ua) && !/chrome|crios|android/i.test(ua)) {
    browser = "Apple Safari";
  }

  const deviceName = `${browser} on ${os}`;
  return { browser, os, deviceType, deviceName, ip, ua };
}

export async function syncUserDevice(
  accountId: number,
  headersList: Headers,
  cookieStore: any
) {
  const ua = headersList.get("user-agent") || "";
  const ip =
    headersList.get("x-forwarded-for")?.split(",")[0].trim() ||
    headersList.get("x-real-ip") ||
    "127.0.0.1";
  const existingToken = cookieStore.get(DEVICE_COOKIE_NAME)?.value;

  if (existingToken) {
    const existing = getDeviceByToken(accountId, existingToken);
    if (existing) {
      await updateLastActiveDevice(existing.id);
      return {
        registered: true,
        deviceId: existing.id,
        token: existingToken,
        locked: false,
      };
    }
  }

  const devices = getUserDevices(accountId);
  if (devices.length >= 3) {
    return { registered: false, locked: true };
  }

  const newToken = crypto.randomBytes(32).toString("base64url");
  const info = parseDeviceInfo(ua, ip);

  await registerUserDevice(
    accountId,
    newToken,
    info.deviceName,
    info.deviceType,
    info.browser,
    info.os,
    info.ip,
    info.ua
  );

  cookieStore.set(DEVICE_COOKIE_NAME, newToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365, // 1 year
  });

  return { registered: true, token: newToken, locked: false };
}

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

  if (account.role === "student") {
    try {
      const headersList = await headers();
      await syncUserDevice(account.id, headersList, cookieStore);
    } catch (err) {
      console.error("Device registration error in createSession:", err);
    }
  }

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
    .setExpirationTime("12h")
    .sign(JWT_SECRET);

  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    // Omit maxAge to create a true browser session cookie that automatically clears on browser close
  });

  return token;
}

export const getSession = cache(async (): Promise<{
  account: LMSAccountRecord;
  student?: StudentRecord;
  deviceLocked?: boolean;
  needsOnboarding?: boolean;
} | null> => {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) return null;

    const { payload } = await jwtVerify(token, JWT_SECRET);
    const accountId = payload.accountId as number;
    let account = getAccountById(accountId);
    if (!account) {
      // Fast path: Only query MongoDB if account is missing from local SQLite cache
      await ensureMongoSynced({ tables: AUTH_SYNC_TABLES, force: true });
      account = getAccountById(accountId);
    }
    if (!account || !account.is_active_account) return null;

    // Synchronize must_change_password flag if cleared in JWT session or updated in MongoDB
    if (payload.mustChangePassword === false) {
      account.must_change_password = 0;
    } else if (account.must_change_password) {
      try {
        const mdb = await getMongoDb();
        const fresh = await mdb.collection("lms_accounts").findOne({ id: accountId });
        if (fresh && !fresh.must_change_password) {
          account.must_change_password = 0;
          db.prepare("UPDATE lms_accounts SET must_change_password = 0 WHERE id = ?").run(accountId);
        }
      } catch {}
    }

    const student = getStudentByAccountId(accountId);
    const needsOnboarding = Boolean(payload.needsOnboarding);

    // Read-only device policy check
    let deviceLocked = false;
    if (account.role === "student" && !needsOnboarding) {
      const devices = getUserDevices(account.id);
      if (devices.length < 3) {
        deviceLocked = false;
      } else {
        const deviceToken = cookieStore.get(DEVICE_COOKIE_NAME)?.value;
        if (deviceToken) {
          const existing = devices.find((d) => d.device_token === deviceToken);
          deviceLocked = !existing;
        } else {
          deviceLocked = true;
        }
      }
    }

    return { account, student, deviceLocked, needsOnboarding };
  } catch (err: any) {
    if (err?.digest === "DYNAMIC_SERVER_USAGE") {
      throw err;
    }
    return null;
  }
});

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}
