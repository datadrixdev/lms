import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import crypto from "crypto";
import {
  AUTH_SYNC_TABLES,
  ensureMongoSynced,
  getAccountByGoogleId,
  getAccountByEmail,
  getAppSetting,
  getStudentByAccountId,
  linkGoogleAccount,
  createGoogleStudentAndAccount,
  getAccountById,
} from "@/lib/db";
import { createSession, getSession, hashWerkzeugPassword } from "@/lib/auth";
import { withBasePath } from "@/lib/basePath";
import {
  DRIVE_OAUTH_SETTING_KEY,
  saveDriveOAuthCredentials,
  StoredDriveOAuth,
} from "@/lib/googleDrive";

function resolvePublicOrigin(req: Request, storedRedirectUri?: string): string {
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  const proto =
    req.headers.get("x-forwarded-proto") ||
    (host && (host.startsWith("localhost") || host.startsWith("127.0.0.1")) ? "http" : "https");

  if (host && (host.startsWith("localhost") || host.startsWith("127.0.0.1"))) {
    return `${proto}://${host}`;
  }

  if (storedRedirectUri) {
    try {
      return new URL(storedRedirectUri).origin;
    } catch {
      // ignore invalid stored URI
    }
  }

  const envBase = process.env.APP_BASE_URL;
  if (envBase && !envBase.includes("localhost")) {
    return envBase.replace(/\/lms\/?$/, "").replace(/\/+$/, "");
  }

  return host ? `${proto}://${host}` : "http://localhost:5000";
}

export async function GET(req: Request) {
  const urlObj = new URL(req.url);
  const code = urlObj.searchParams.get("code");
  const error = urlObj.searchParams.get("error");
  const state = urlObj.searchParams.get("state");

  const cookieStore = await cookies();
  const storedRedirectUri = cookieStore.get("oauth_redirect_uri")?.value;
  const oauthDriveState = cookieStore.get("oauth_drive_state")?.value;
  const baseUrl = resolvePublicOrigin(req, storedRedirectUri);

  // Admin Instructor Google Drive connection flow (for free @gmail.com Colab cloning)
  if (state?.startsWith("drive:")) {
    cookieStore.delete("oauth_drive_state");
    const adminSession = await getSession();
    if (!adminSession || adminSession.account.role !== "admin") {
      return NextResponse.redirect(
        `${baseUrl}${withBasePath("/login?error=Admin login required to connect Google Drive.")}`
      );
    }
    if (!oauthDriveState || oauthDriveState !== state) {
      return NextResponse.redirect(
        `${baseUrl}${withBasePath("/admin/assignments?driveError=" + encodeURIComponent("Google Drive authorization state mismatch. Please try connecting again."))}`
      );
    }
    if (error || !code) {
      return NextResponse.redirect(
        `${baseUrl}${withBasePath("/admin/assignments?driveError=" + encodeURIComponent("Google Drive authorization was canceled or denied."))}`
      );
    }

    const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
    if (!clientId || !clientSecret) {
      return NextResponse.redirect(
        `${baseUrl}${withBasePath("/admin/assignments?driveError=" + encodeURIComponent("GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET missing."))}`
      );
    }

    const redirectUri = storedRedirectUri || `${baseUrl}${withBasePath("/google/callback")}`;
    try {
      const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: "authorization_code",
        }),
      });
      const tokenData = await tokenRes.json().catch(() => ({}));
      if (!tokenRes.ok || !tokenData?.access_token) {
        const msg = tokenData?.error_description || tokenData?.error || "Token exchange failed";
        return NextResponse.redirect(
          `${baseUrl}${withBasePath("/admin/assignments?driveError=" + encodeURIComponent(msg))}`
        );
      }

      const profileRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });
      const profile = await profileRes.json().catch(() => ({}));
      const connectedEmail = String(profile?.email || adminSession.account.email);

      const previous = getAppSetting<StoredDriveOAuth>(DRIVE_OAUTH_SETTING_KEY);
      const refreshToken =
        tokenData.refresh_token ||
        (previous && previous.email === connectedEmail ? previous.refreshToken : null);

      if (!refreshToken) {
        return NextResponse.redirect(
          `${baseUrl}${withBasePath("/admin/assignments?driveError=" + encodeURIComponent("Google did not return a refresh token. Revoke app access in Google Account Security and click Connect again."))}`
        );
      }

      const nowSec = Math.floor(Date.now() / 1000);
      await saveDriveOAuthCredentials({
        refreshToken,
        email: connectedEmail,
        accessToken: tokenData.access_token,
        expiresAt: nowSec + (Number(tokenData.expires_in) || 3600),
        folderId: previous && previous.email === connectedEmail ? previous.folderId || null : null,
        connectedAt: new Date().toISOString().replace("T", " ").substring(0, 19),
      });

      return NextResponse.redirect(
        `${baseUrl}${withBasePath("/admin/assignments?driveConnected=1")}`
      );
    } catch (err: any) {
      return NextResponse.redirect(
        `${baseUrl}${withBasePath("/admin/assignments?driveError=" + encodeURIComponent(err?.message || "Failed to connect Google Drive."))}`
      );
    }
  }

  if (error || !code) {
    console.error("Google OAuth error or missing code:", error);
    return NextResponse.redirect(`${baseUrl}${withBasePath("/login?error=Google authentication was canceled or failed.")}`);
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(`${baseUrl}${withBasePath("/login?error=Google OAuth credentials not configured.")}`);
  }

  const redirectUri = storedRedirectUri || `${baseUrl}${withBasePath("/google/callback")}`;

  try {
    // 1. Exchange authorization code for tokens
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      const errText = await tokenRes.text();
      console.error("Failed to exchange Google token:", errText);
      return NextResponse.redirect(`${baseUrl}${withBasePath("/login?error=Google token exchange failed.")}`);
    }

    const tokenData = await tokenRes.json();
    const accessToken = tokenData.access_token;

    // 2. Fetch user profile from Google
    const profileRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!profileRes.ok) {
      console.error("Failed to fetch Google userinfo");
      return NextResponse.redirect(`${baseUrl}${withBasePath("/login?error=Could not fetch Google profile.")}`);
    }

    const profile = await profileRes.json();
    const googleId = profile.sub;
    const email = profile.email;
    const name = profile.name || email.split("@")[0];

    // 3. Find or create account
    await ensureMongoSynced({ tables: AUTH_SYNC_TABLES, force: true });
    let account = getAccountByGoogleId(googleId);
    if (!account) {
      account = getAccountByEmail(email);
      if (account) {
        await linkGoogleAccount(account.id, googleId);
      }
    }

    let needsOnboarding = false;

    if (account) {
      if (account.role === "student") {
        const student = getStudentByAccountId(account.id);
        if (!student || !student.phone || student.phone === "Pending" || student.phone.trim() === "") {
          needsOnboarding = true;
        }
      }
    } else {
      // New Google Signup
      const randomPass = crypto.randomUUID();
      const hash = hashWerkzeugPassword(randomPass);
      const { accountId } = await createGoogleStudentAndAccount(googleId, email, name, hash);
      account = getAccountById(accountId);
      needsOnboarding = true;
    }

    if (!account) {
      return NextResponse.redirect(`${baseUrl}${withBasePath("/login?error=Failed to initialize account.")}`);
    }

    // 4. Create session
    await createSession(account, needsOnboarding);

    if (account.role !== "admin" && account.must_change_password) {
      return NextResponse.redirect(`${baseUrl}${withBasePath("/change-password?first_login=1")}`);
    }

    if (needsOnboarding) {
      return NextResponse.redirect(`${baseUrl}${withBasePath("/onboarding")}`);
    }

    const dest = account.role === "admin" ? "/admin/dashboard" : "/dashboard";
    return NextResponse.redirect(`${baseUrl}${withBasePath(dest)}`);
  } catch (err: any) {
    console.error("Google callback exception:", err);
    return NextResponse.redirect(`${baseUrl}${withBasePath("/login?error=Authentication error occurred.")}`);
  }
}
