import nodemailer from "nodemailer";
import fs from "fs";
import path from "path";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getSmtpConfig() {
  const host = process.env.SMTP_SERVER || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT) || 465;
  const user = process.env.SMTP_USERNAME || "datadrix@gmail.com";
  const pass = (process.env.SMTP_PASSWORD || "kdqovulsztqgooek").replace(/\s+/g, "");
  const sender = process.env.MAIL_DEFAULT_SENDER || `Datadrix LMS <${user}>`;
  return { host, port, user, pass, sender };
}

function saveEmailBackup(prefix: string, identifier: string, html: string) {
  try {
    const emailDir = path.join(process.cwd(), "data", "sent_emails");
    if (!fs.existsSync(emailDir)) fs.mkdirSync(emailDir, { recursive: true });
    const filename = `${prefix}-${Date.now()}-${identifier.replace(/[^a-zA-Z0-9]/g, "_")}.html`;
    fs.writeFileSync(path.join(emailDir, filename), html, "utf-8");
  } catch (err) {
    console.error("Local email save failed:", err);
  }
}

export async function sendPasswordResetEmail(
  toEmail: string,
  recipientName: string,
  resetUrl: string
): Promise<{ success: boolean; fallbackPath?: string }> {
  const { host, port, user, pass, sender } = getSmtpConfig();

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
          <p>Hello <strong>${escapeHtml(recipientName)}</strong>,</p>
          <p>We received a request to reset your password for your Datadrix LMS student account.</p>
          <p>Please click the secure button below to choose a new password. This link is single-use and will expire in <strong>30 minutes</strong>:</p>
          <div class="btn-wrapper">
            <a href="${resetUrl}" class="btn" target="_blank">Reset Your Password</a>
          </div>
          <p style="font-size: 13px; color: #64748b;">If the button above does not work, copy and paste this link into your web browser:</p>
          <div class="code-box">${escapeHtml(resetUrl)}</div>
          <p style="font-size: 13px; color: #64748b; margin-top: 24px;">If you did not request this password reset, please ignore this email or contact support immediately. Your account credentials remain secure.</p>
        </div>
        <div class="footer">
          &copy; ${new Date().getFullYear()} Datadrix LMS. Secure Student Verification Service.
        </div>
      </div>
    </body>
    </html>
  `;

  saveEmailBackup("reset", toEmail, html);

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
    });

    await transporter.sendMail({
      from: sender,
      to: toEmail,
      subject: "Datadrix LMS — Password Reset Verification",
      html,
    });

    return { success: true };
  } catch (err) {
    console.error("SMTP delivery error (email saved locally as fallback):", err);
    return { success: true };
  }
}

export interface UpgradeInquiryEmailPayload {
  name: string;
  email: string;
  phone: string;
  course?: string;
  studentId?: string;
  contactWhen: string;
  feedback: string;
  message: string;
}

export async function sendUpgradeInquiryEmail(
  payload: UpgradeInquiryEmailPayload
): Promise<{ success: boolean; error?: string }> {
  const { host, port, user, pass, sender } = getSmtpConfig();
  const recipient = "datadrix@gmail.com";

  const safeName = escapeHtml(payload.name);
  const safeEmail = escapeHtml(payload.email);
  const safePhone = escapeHtml(payload.phone || "Not provided");
  const safeCourse = escapeHtml(payload.course || "Not specified");
  const safeStudentId = escapeHtml(payload.studentId || "N/A");
  const safeContactWhen = escapeHtml(payload.contactWhen);
  const safeFeedback = payload.feedback.trim()
    ? escapeHtml(payload.feedback.trim()).replace(/\r?\n/g, "<br />")
    : "<em>Not provided</em>";
  const safeMessage = escapeHtml(payload.message.trim()).replace(/\r?\n/g, "<br />");

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f8fafc; margin: 0; padding: 24px; color: #1e293b; }
        .card { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 14px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
        .header { background: linear-gradient(135deg, #17191f 0%, #1e3a8a 100%); padding: 24px 28px; color: #ffffff; }
        .header h1 { margin: 0 0 4px; font-size: 20px; font-weight: 700; }
        .header p { margin: 0; font-size: 13px; color: #cbd5e1; }
        .body { padding: 26px 28px; line-height: 1.6; font-size: 14px; }
        .meta-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
        .meta-table td { padding: 8px 10px; border-bottom: 1px solid #f1f5f9; vertical-align: top; }
        .meta-label { width: 175px; font-weight: 600; color: #475569; }
        .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 16px; margin-bottom: 16px; }
        .box-title { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: #475569; margin-bottom: 6px; }
        .footer { background: #f1f5f9; padding: 14px 24px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; }
      </style>
    </head>
    <body>
      <div class="card">
        <div class="header">
          <h1>Professional Plan Upgrade Request</h1>
          <p>Submitted via Datadrix LMS Student Portal</p>
        </div>
        <div class="body">
          <table class="meta-table">
            <tr><td class="meta-label">Student Name</td><td><strong>${safeName}</strong></td></tr>
            <tr><td class="meta-label">Email Address</td><td>${safeEmail}</td></tr>
            <tr><td class="meta-label">Phone Number</td><td>${safePhone}</td></tr>
            <tr><td class="meta-label">Enrolled Course</td><td>${safeCourse}</td></tr>
            <tr><td class="meta-label">Student ID</td><td>${safeStudentId}</td></tr>
            <tr><td class="meta-label">Preferred Contact Time</td><td><strong>${safeContactWhen}</strong></td></tr>
          </table>

          <div class="box">
            <div class="box-title">Feedback</div>
            <div>${safeFeedback}</div>
          </div>

          <div class="box">
            <div class="box-title">Message for Enrollment Team</div>
            <div>${safeMessage}</div>
          </div>
        </div>
        <div class="footer">
          &copy; ${new Date().getFullYear()} Datadrix LMS &bull; Reply directly to reach ${safeEmail}
        </div>
      </div>
    </body>
    </html>
  `;

  saveEmailBackup("upgrade-inquiry", payload.email, html);

  if (!pass) {
    return { success: false, error: "SMTP credentials are not configured on this server." };
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
      tls: { rejectUnauthorized: false },
    });

    await transporter.sendMail({
      from: sender,
      to: recipient,
      replyTo: payload.email,
      subject: `Professional Plan Upgrade Request — ${payload.name} (${payload.course || "LMS"})`,
      html,
    });

    return { success: true };
  } catch (err: any) {
    console.error("Upgrade inquiry email delivery error:", err);
    return { success: false, error: err?.message || "Failed to send upgrade request email." };
  }
}
