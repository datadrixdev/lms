import nodemailer from "nodemailer";
import fs from "fs";
import path from "path";

export async function sendPasswordResetEmail(
  toEmail: string,
  recipientName: string,
  resetUrl: string
): Promise<{ success: boolean; fallbackPath?: string }> {
  const host = process.env.SMTP_SERVER || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT) || 587;
  const user = process.env.SMTP_USERNAME || "datadrix@gmail.com";
  const pass = process.env.SMTP_PASSWORD;
  const sender = process.env.MAIL_DEFAULT_SENDER || `Datadrix LMS <${user}>`;

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f8fafc; margin: 0; padding: 24px; color: #1e293b; }
        .card { max-width: 540px; margin: 0 auto; background: #ffffff; border-radius: 14px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
        .header { background: linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%); padding: 28px 24px; text-align: center; color: #ffffff; }
        .header h1 { margin: 0 0 6px; font-size: 22px; font-weight: 700; letter-spacing: -0.02em; }
        .header p { margin: 0; font-size: 13px; opacity: 0.9; }
        .body { padding: 32px 28px; line-height: 1.6; font-size: 14.5px; }
        .btn-wrapper { text-align: center; margin: 28px 0; }
        .btn { display: inline-block; background: #2563eb; color: #ffffff !important; padding: 12px 28px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 15px; box-shadow: 0 4px 10px rgba(37,99,235,0.3); }
        .footer { background: #f1f5f9; padding: 18px 24px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; }
        .code-box { background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 8px; padding: 12px; word-break: break-all; font-family: monospace; font-size: 12px; margin-top: 16px; }
      </style>
    </head>
    <body>
      <div class="card">
        <div class="header">
          <h1>Datadrix Learning Portal</h1>
          <p>Password Reset Verification</p>
        </div>
        <div class="body">
          <p>Hello <strong>${recipientName}</strong>,</p>
          <p>We received a request to reset your password for your Datadrix LMS student account.</p>
          <p>Please click the secure button below to choose a new password. This link is single-use and will expire in <strong>30 minutes</strong>:</p>
          <div class="btn-wrapper">
            <a href="${resetUrl}" class="btn" target="_blank">Reset Your Password</a>
          </div>
          <p style="font-size: 13px; color: #64748b;">If the button above does not work, copy and paste this link into your web browser:</p>
          <div class="code-box">${resetUrl}</div>
          <p style="font-size: 13px; color: #64748b; margin-top: 24px;">If you did not request this password reset, please ignore this email or contact support immediately. Your account credentials remain secure.</p>
        </div>
        <div class="footer">
          &copy; ${new Date().getFullYear()} Datadrix LMS. Secure Student Verification Service.
        </div>
      </div>
    </body>
    </html>
  `;

  // Always save local fallback in data/sent_emails/
  try {
    const emailDir = path.join(process.cwd(), "data", "sent_emails");
    if (!fs.existsSync(emailDir)) fs.mkdirSync(emailDir, { recursive: true });
    const filename = `reset-${Date.now()}-${toEmail.replace(/[^a-zA-Z0-9]/g, "_")}.html`;
    const filepath = path.join(emailDir, filename);
    fs.writeFileSync(filepath, html, "utf-8");
  } catch (err) {
    console.error("Local email save failed:", err);
  }

  if (!pass) {
    console.warn("No SMTP_PASSWORD configured; saved email locally.");
    return { success: true };
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
      tls: { rejectUnauthorized: false },
      connectionTimeout: 4000,
      greetingTimeout: 4000,
      socketTimeout: 5000,
    });

    // Send in background so the user gets an instant response without waiting for SMTP network delays
    transporter.sendMail({
      from: sender,
      to: toEmail,
      subject: "Datadrix LMS — Password Reset Verification",
      html,
    }).catch((err) => {
      console.error("SMTP delivery error (email saved locally as fallback):", err?.message || err);
    });

    return { success: true };
  } catch (err) {
    console.error("SMTP transport setup error (email saved locally as fallback):", err);
    return { success: true };
  }
}
