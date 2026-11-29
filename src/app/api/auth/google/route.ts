import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import crypto from "crypto";
import { withBasePath } from "@/lib/basePath";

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

  return host ? `${proto}://${host}` : "http://localhost:5000";
}

export async function GET(req: Request) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    return NextResponse.json(
      { error: "Google Client ID is not configured." },
      { status: 500 }
    );
  }

  const baseUrl = resolvePublicOrigin(req);
  const redirectUri = `${baseUrl}${withBasePath("/google/callback")}`;

  const state = crypto.randomBytes(16).toString("hex");
  const cookieStore = await cookies();
  cookieStore.set("oauth_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 10, // 10 minutes
  });
  cookieStore.set("oauth_redirect_uri", redirectUri, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 10, // 10 minutes
  });

  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "openid email profile");
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("prompt", "select_account");
  authUrl.searchParams.set("access_type", "offline");

  return NextResponse.redirect(authUrl.toString());
}
