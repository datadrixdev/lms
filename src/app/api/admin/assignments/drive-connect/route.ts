import crypto from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { withBasePath } from "@/lib/basePath";
import { disconnectDriveOAuth, getGoogleDriveStatus } from "@/lib/googleDrive";

function resolvePublicOrigin(req: Request): string {
  const fwdHost = req.headers.get("x-forwarded-host");
  const host = fwdHost || req.headers.get("host");
  const proto =
    req.headers.get("x-forwarded-proto") ||
    (host && (host.startsWith("localhost") || host.startsWith("127.0.0.1")) ? "http" : "https");

  if (host && (host.startsWith("localhost") || host.startsWith("127.0.0.1"))) {
    return `${proto}://${host}`;
  }

  const referer = req.headers.get("referer");
  if (referer) {
    try {
      const refUrl = new URL(referer);
      if (refUrl.hostname.endsWith("datadrix.com")) {
        return refUrl.origin;
      }
    } catch {
      // ignore invalid referer
    }
  }

  if (fwdHost && fwdHost.endsWith("datadrix.com")) {
    return `${proto}://${fwdHost}`;
  }

  const envBase = process.env.APP_BASE_URL;
  if (envBase && !envBase.includes("localhost")) {
    return envBase.replace(/\/lms\/?$/, "").replace(/\/+$/, "");
  }

  return host ? `${proto}://${host}` : "http://localhost:3000";
}

export async function GET(req: Request) {
  const session = await getSession();
  if (!session || session.account.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    const baseUrl = resolvePublicOrigin(req);
    return NextResponse.redirect(
      `${baseUrl}${withBasePath("/admin/assignments?driveError=" + encodeURIComponent("GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must be set in .env to connect Google Drive."))}`
    );
  }

  const baseUrl = resolvePublicOrigin(req);
  const redirectUri = `${baseUrl}${withBasePath("/google/callback")}`;
  const state = `drive:${crypto.randomBytes(16).toString("hex")}`;

  const cookieStore = await cookies();
  cookieStore.set("oauth_drive_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 10,
  });
  cookieStore.set("oauth_redirect_uri", redirectUri, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 10,
  });

  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "openid email profile https://www.googleapis.com/auth/drive");
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("access_type", "offline");
  authUrl.searchParams.set("prompt", "consent select_account");
  authUrl.searchParams.set("include_granted_scopes", "true");

  return NextResponse.redirect(authUrl.toString());
}

export async function DELETE() {
  const session = await getSession();
  if (!session || session.account.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await disconnectDriveOAuth();
  return NextResponse.json({
    success: true,
    driveStatus: getGoogleDriveStatus(),
  });
}
