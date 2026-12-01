import crypto from "crypto";
import { deleteAppSetting, ensureMongoSynced, getAppSetting, setAppSetting } from "./db";

const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const DRIVE_API_BASE = "https://www.googleapis.com/drive/v3";
const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive";
export const DRIVE_OAUTH_SETTING_KEY = "google_drive_oauth";

interface ServiceAccountCredentials {
  clientEmail: string;
  privateKey: string;
}

export interface StoredDriveOAuth {
  refreshToken: string;
  email: string;
  accessToken?: string;
  expiresAt?: number;
  folderId?: string | null;
  connectedAt?: string;
}

interface CachedToken {
  accessToken: string;
  expiresAt: number;
  cacheKey: string;
}

let cachedToken: CachedToken | null = null;
let cachedDefaultFolderId: string | null = null;

function parseServiceAccountCredentials(): ServiceAccountCredentials | null {
  const rawJson = process.env.GOOGLE_SERVICE_ACCOUNT_JSON?.trim();
  if (rawJson) {
    try {
      const decoded = rawJson.startsWith("{")
        ? rawJson
        : Buffer.from(rawJson, "base64").toString("utf8");
      const parsed = JSON.parse(decoded);
      if (parsed?.client_email && parsed?.private_key) {
        return {
          clientEmail: String(parsed.client_email).trim(),
          privateKey: String(parsed.private_key).replace(/\\n/g, "\n"),
        };
      }
    } catch (err) {
      console.warn("Invalid GOOGLE_SERVICE_ACCOUNT_JSON format:", err);
    }
  }

  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim();
  const key = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?.trim();
  if (email && key) {
    return {
      clientEmail: email,
      privateKey: key.replace(/\\n/g, "\n"),
    };
  }

  return null;
}

function getOAuthCredentials(): StoredDriveOAuth | null {
  const saved = getAppSetting<StoredDriveOAuth>(DRIVE_OAUTH_SETTING_KEY);
  if (saved?.refreshToken) {
    return saved;
  }

  const envRefresh = process.env.GOOGLE_DRIVE_OAUTH_REFRESH_TOKEN?.trim();
  if (envRefresh) {
    return {
      refreshToken: envRefresh,
      email: process.env.GOOGLE_DRIVE_ADMIN_EMAIL?.trim() || "Connected Google Account",
    };
  }

  return null;
}

export function clearDriveTokenCache() {
  cachedToken = null;
  cachedDefaultFolderId = null;
}

export async function saveDriveOAuthCredentials(data: StoredDriveOAuth) {
  await setAppSetting(DRIVE_OAUTH_SETTING_KEY, data);
  clearDriveTokenCache();
}

export async function disconnectDriveOAuth() {
  await deleteAppSetting(DRIVE_OAUTH_SETTING_KEY);
  clearDriveTokenCache();
}

export async function getGoogleDriveStatusAsync(forceSync = false) {
  if (forceSync || (!getAppSetting(DRIVE_OAUTH_SETTING_KEY) && (process.env.MONGODB_URI || process.env.VERCEL))) {
    await ensureMongoSynced({ tables: ["app_settings"], force: forceSync, maxAgeMs: 2000 });
  }
  return getGoogleDriveStatus();
}

export function getGoogleDriveStatus(): {
  configured: boolean;
  mode: "oauth" | "service_account" | "none";
  connectedEmail: string | null;
  serviceAccountEmail: string | null;
  oauthClientReady: boolean;
} {
  const oauthClientReady = Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim()
  );
  const oauth = getOAuthCredentials();
  const sa = parseServiceAccountCredentials();

  if (oauth && oauthClientReady) {
    return {
      configured: true,
      mode: "oauth",
      connectedEmail: oauth.email || null,
      serviceAccountEmail: sa?.clientEmail || null,
      oauthClientReady,
    };
  }

  if (sa) {
    return {
      configured: true,
      mode: "service_account",
      connectedEmail: null,
      serviceAccountEmail: sa.clientEmail,
      oauthClientReady,
    };
  }

  return {
    configured: false,
    mode: "none",
    connectedEmail: null,
    serviceAccountEmail: null,
    oauthClientReady,
  };
}

export function isGoogleDriveConfigured(): boolean {
  return getGoogleDriveStatus().configured;
}

export function getGoogleServiceAccountEmail(): string | null {
  return parseServiceAccountCredentials()?.clientEmail || null;
}

/**
 * Extracts a Google Drive / Google Colab file ID from common URL formats or raw IDs.
 */
export function extractGoogleFileId(input?: string | null): string | null {
  if (!input) return null;
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Match /drive/<id> (Colab) or /d/<id> (Google Drive)
  const pathMatch = trimmed.match(/\/(?:drive|d)\/([a-zA-Z0-9_-]{10,})/);
  if (pathMatch?.[1]) {
    return pathMatch[1];
  }

  // Match ?id=<id> or &id=<id>
  try {
    const parsedUrl = new URL(trimmed);
    const idParam = parsedUrl.searchParams.get("id");
    if (idParam && /^[a-zA-Z0-9_-]{10,}$/.test(idParam)) {
      return idParam;
    }
  } catch {
    // Not a full URL; check raw ID below
  }

  if (/^[a-zA-Z0-9_-]{15,}$/.test(trimmed)) {
    return trimmed;
  }

  return null;
}

export function toColabUrl(fileId: string): string {
  return `https://colab.research.google.com/drive/${fileId}`;
}

export function toDriveViewUrl(fileId: string): string {
  return `https://drive.google.com/file/d/${fileId}/view`;
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

async function getOAuthAccessToken(oauth: StoredDriveOAuth): Promise<string> {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    throw new Error("GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET missing for Google Drive OAuth.");
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const cacheKey = `oauth:${oauth.email}`;
  if (cachedToken && cachedToken.cacheKey === cacheKey && cachedToken.expiresAt > nowSec + 60) {
    return cachedToken.accessToken;
  }
  if (oauth.accessToken && oauth.expiresAt && oauth.expiresAt > nowSec + 60) {
    cachedToken = {
      accessToken: oauth.accessToken,
      expiresAt: oauth.expiresAt,
      cacheKey,
    };
    return oauth.accessToken;
  }

  const tokenRes = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: oauth.refreshToken,
      grant_type: "refresh_token",
    }).toString(),
  });

  const tokenData = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || !tokenData?.access_token) {
    const reason = tokenData?.error_description || tokenData?.error || tokenRes.statusText;
    throw new Error(
      `Instructor Google Drive authorization expired or failed (${reason}). Please reconnect Google Drive in Admin Assignments.`
    );
  }

  const expiresIn = Number(tokenData.expires_in) || 3600;
  cachedToken = {
    accessToken: tokenData.access_token,
    expiresAt: nowSec + expiresIn,
    cacheKey,
  };

  return cachedToken.accessToken;
}

async function getServiceAccountAccessToken(creds: ServiceAccountCredentials): Promise<string> {
  const nowSec = Math.floor(Date.now() / 1000);
  const cacheKey = `sa:${creds.clientEmail}`;
  if (cachedToken && cachedToken.cacheKey === cacheKey && cachedToken.expiresAt > nowSec + 60) {
    return cachedToken.accessToken;
  }

  const header = base64UrlEncode(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claimSet = base64UrlEncode(
    JSON.stringify({
      iss: creds.clientEmail,
      scope: DRIVE_SCOPE,
      aud: GOOGLE_TOKEN_URL,
      iat: nowSec,
      exp: nowSec + 3600,
    })
  );

  const signingInput = `${header}.${claimSet}`;
  const signature = crypto
    .sign("RSA-SHA256", Buffer.from(signingInput), creds.privateKey)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");

  const assertion = `${signingInput}.${signature}`;

  const tokenRes = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }).toString(),
  });

  const tokenData = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || !tokenData?.access_token) {
    const reason = tokenData?.error_description || tokenData?.error || tokenRes.statusText;
    throw new Error(`Google Drive authentication failed: ${reason}`);
  }

  const expiresIn = Number(tokenData.expires_in) || 3600;
  cachedToken = {
    accessToken: tokenData.access_token,
    expiresAt: nowSec + expiresIn,
    cacheKey,
  };

  return cachedToken.accessToken;
}

async function getGoogleDriveAuth(): Promise<{
  accessToken: string;
  mode: "oauth" | "service_account";
  ownerEmail?: string;
}> {
  const oauthClientReady = Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim()
  );
  if (!getAppSetting(DRIVE_OAUTH_SETTING_KEY) && (process.env.MONGODB_URI || process.env.VERCEL)) {
    await ensureMongoSynced({ tables: ["app_settings"], maxAgeMs: 5000 });
  }
  const oauth = getOAuthCredentials();

  if (oauth && oauthClientReady) {
    const accessToken = await getOAuthAccessToken(oauth);
    return { accessToken, mode: "oauth", ownerEmail: oauth.email };
  }

  const sa = parseServiceAccountCredentials();
  if (sa) {
    const accessToken = await getServiceAccountAccessToken(sa);
    return { accessToken, mode: "service_account" };
  }

  throw new Error(
    "Google Drive is not connected yet. Connect your free @gmail.com Google Drive from Admin Assignments or add Service Account credentials."
  );
}

async function ensureOAuthSubmissionsFolder(accessToken: string): Promise<string | null> {
  const saved = getAppSetting<StoredDriveOAuth>(DRIVE_OAUTH_SETTING_KEY);
  const cachedId = cachedDefaultFolderId || saved?.folderId;
  if (cachedId) {
    return cachedId;
  }

  try {
    const folderName = "Datadrix LMS Student Colab Copies";
    const query = encodeURIComponent(
      `name = '${folderName}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`
    );
    const searchRes = await fetch(
      `${DRIVE_API_BASE}/files?q=${query}&fields=files(id,name)&pageSize=1`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    const searchData = await searchRes.json().catch(() => ({}));
    let folderId: string | null = searchData?.files?.[0]?.id || null;

    if (!folderId) {
      const createRes = await fetch(`${DRIVE_API_BASE}/files?fields=id`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: folderName,
          mimeType: "application/vnd.google-apps.folder",
        }),
      });
      const createData = await createRes.json().catch(() => ({}));
      folderId = createData?.id || null;
    }

    if (folderId) {
      cachedDefaultFolderId = folderId;
      if (saved) {
        await setAppSetting(DRIVE_OAUTH_SETTING_KEY, { ...saved, folderId });
      }
    }
    return folderId;
  } catch {
    return null;
  }
}

async function grantNotebookPermission(
  accessToken: string,
  fileId: string,
  body: Record<string, string>
): Promise<{ ok: boolean; error?: string }> {
  const qs =
    body.type === "user"
      ? "?sendNotificationEmail=false&supportsAllDrives=true"
      : "?supportsAllDrives=true";
  const res = await fetch(`${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}/permissions${qs}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    return { ok: false, error: errBody?.error?.message || res.statusText };
  }
  return { ok: true };
}

export async function cloneMasterNotebookForStudent(params: {
  masterUrl: string;
  assignmentId: number;
  assignmentTitle: string;
  studentName: string;
  studentEmail: string;
  accountId: number;
}): Promise<{ fileId: string; colabUrl: string; driveUrl: string }> {
  const masterFileId = extractGoogleFileId(params.masterUrl);
  if (!masterFileId) {
    throw new Error("Assignment does not have a valid Google Colab / Google Drive master template link.");
  }

  const { accessToken, mode, ownerEmail } = await getGoogleDriveAuth();
  const cleanTitle =
    params.assignmentTitle.replace(/[^\w\s-]/g, "").trim().slice(0, 60) ||
    `Assignment_${params.assignmentId}`;
  const cleanStudent =
    params.studentName.replace(/[^\w\s-]/g, "").trim().slice(0, 40) ||
    `Student_${params.accountId}`;
  const copyName = `${cleanTitle} - ${cleanStudent} (#${params.accountId}).ipynb`;

  let folderId = process.env.GOOGLE_DRIVE_SUBMISSIONS_FOLDER_ID?.trim() || null;
  if (!folderId && mode === "oauth") {
    folderId = await ensureOAuthSubmissionsFolder(accessToken);
  }

  const copyPayload: Record<string, unknown> = {
    name: copyName,
  };
  if (folderId) {
    copyPayload.parents = [folderId];
  }

  const copyRes = await fetch(
    `${DRIVE_API_BASE}/files/${encodeURIComponent(masterFileId)}/copy?supportsAllDrives=true&fields=id,name`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(copyPayload),
    }
  );

  const copyData = await copyRes.json().catch(() => ({}));
  if (!copyRes.ok || !copyData?.id) {
    const msg = copyData?.error?.message || copyRes.statusText;
    if (/storageQuotaExceeded|Service Accounts do not have storage quota/i.test(msg)) {
      throw new Error(
        "Google blocked cloning because the Service Account has 0 GB storage quota. Ask your admin to click 'Connect Google Drive (@gmail.com)' on Admin Assignments so student copies use their free 15 GB Drive instead."
      );
    }
    const actorHint =
      mode === "oauth"
        ? `the connected Google account (${ownerEmail})`
        : getGoogleServiceAccountEmail();
    throw new Error(
      `Could not clone Google Colab template (${msg}). Ensure the master notebook is shared with ${actorHint}.`
    );
  }

  const newFileId = String(copyData.id);

  // Grant writer permission to the student's Google account when possible, plus link-writer access for seamless Colab editing
  const sharedToUser = params.studentEmail
    ? await grantNotebookPermission(accessToken, newFileId, {
        type: "user",
        role: "writer",
        emailAddress: params.studentEmail,
      })
    : { ok: false };

  if (!sharedToUser.ok || process.env.GOOGLE_DRIVE_ANYONE_WRITER !== "false") {
    await grantNotebookPermission(accessToken, newFileId, {
      type: "anyone",
      role: "writer",
    });
  }

  if (mode === "service_account") {
    const adminEmail = process.env.GOOGLE_DRIVE_ADMIN_EMAIL?.trim();
    if (adminEmail && adminEmail.toLowerCase() !== params.studentEmail?.toLowerCase()) {
      await grantNotebookPermission(accessToken, newFileId, {
        type: "user",
        role: "writer",
        emailAddress: adminEmail,
      });
    }
  }

  return {
    fileId: newFileId,
    colabUrl: toColabUrl(newFileId),
    driveUrl: toDriveViewUrl(newFileId),
  };
}
