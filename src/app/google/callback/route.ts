import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import crypto from "crypto";
import {
  getAccountByGoogleId,
  getAccountByEmail,
  getStudentByAccountId,
  linkGoogleAccount,
  createGoogleStudentAndAccount,
  getAccountById,
} from "@/lib/db";
import { createSession, hashWerkzeugPassword } from "@/lib/auth";

export async function GET(req: Request) {
  const urlObj = new URL(req.url);
  const code = urlObj.searchParams.get("code");
  const error = urlObj.searchParams.get("error");

  const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || "localhost:5000";
  const proto = req.headers.get("x-forwarded-proto") || (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");

  let baseUrl = process.env.APP_BASE_URL || "http://localhost:5000";
  if (baseUrl.includes("localhost") || baseUrl.includes("127.0.0.1")) {
    baseUrl = `${proto}://${host}`;
  }

  if (error || !code) {
    console.error("Google OAuth error or missing code:", error);
    return NextResponse.redirect(`${baseUrl}/login?error=Google authentication was canceled or failed.`);
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(`${baseUrl}/login?error=Google OAuth credentials not configured.`);
  }

  const cookieStore = await cookies();
  const storedRedirectUri = cookieStore.get("oauth_redirect_uri")?.value;
  const redirectUri = storedRedirectUri || `${baseUrl}/google/callback`;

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
      return NextResponse.redirect(`${baseUrl}/login?error=Google token exchange failed.`);
    }

    const tokenData = await tokenRes.json();
    const accessToken = tokenData.access_token;

    // 2. Fetch user profile from Google
    const profileRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!profileRes.ok) {
      console.error("Failed to fetch Google userinfo");
      return NextResponse.redirect(`${baseUrl}/login?error=Could not fetch Google profile.`);
    }

    const profile = await profileRes.json();
    const googleId = profile.sub;
    const email = profile.email;
    const name = profile.name || email.split("@")[0];

    // 3. Find or create account
    let account = getAccountByGoogleId(googleId);
    if (!account) {
      account = getAccountByEmail(email);
      if (account) {
        linkGoogleAccount(account.id, googleId);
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
      const { accountId } = createGoogleStudentAndAccount(googleId, email, name, hash);
      account = getAccountById(accountId);
      needsOnboarding = true;
    }

    if (!account) {
      return NextResponse.redirect(`${baseUrl}/login?error=Failed to initialize account.`);
    }

    // 4. Create session
    await createSession(account, needsOnboarding);

    if (needsOnboarding) {
      return NextResponse.redirect(`${baseUrl}/onboarding`);
    }

    const dest = account.role === "admin" ? "/admin/dashboard" : "/dashboard";
    return NextResponse.redirect(`${baseUrl}${dest}`);
  } catch (err: any) {
    console.error("Google callback exception:", err);
    return NextResponse.redirect(`${baseUrl}/login?error=Authentication error occurred.`);
  }
}
