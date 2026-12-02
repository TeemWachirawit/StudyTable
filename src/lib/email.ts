import nodemailer from "nodemailer";

export interface EmailSendResult {
  sent: boolean;
  provider: "gmail" | "resend" | "none";
}

function getGmailConfig() {
  const user = process.env.GMAIL_USER?.trim();
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, "").trim();
  if (!user || !pass) return null;
  return { user, pass };
}

async function sendEmailMessage(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
  context: string;
}): Promise<EmailSendResult> {
  const gmail = getGmailConfig();
  if (gmail) {
    try {
      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: gmail.user,
          pass: gmail.pass,
        },
      });
      await transporter.sendMail({
        from: `StudyTable <${gmail.user}>`,
        to: params.to,
        subject: params.subject,
        html: params.html,
        text: params.text,
      });
      return { sent: true, provider: "gmail" };
    } catch (err) {
      console.error(`[${params.context}] Gmail SMTP error:`, err);
      return { sent: false, provider: "gmail" };
    }
  }

  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim() || "StudyTable <onboarding@resend.dev>";

  if (!apiKey) {
    return { sent: false, provider: "none" };
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [params.to],
      subject: params.subject,
      html: params.html,
      text: params.text,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    console.error(`[${params.context}] Resend error:`, res.status, errText);
    return { sent: false, provider: "resend" };
  }

  return { sent: true, provider: "resend" };
}

export async function sendPasswordResetEmail(
  to: string,
  resetUrl: string
): Promise<EmailSendResult> {
  const hasProvider = Boolean(getGmailConfig() || process.env.RESEND_API_KEY?.trim());
  if (!hasProvider) {
    if (process.env.NODE_ENV !== "production") {
      console.info(`[StudyTable] Password reset link for ${to}: ${resetUrl}`);
    } else {
      console.warn(
        "[StudyTable] Neither GMAIL_USER/GMAIL_APP_PASSWORD nor RESEND_API_KEY is configured; password reset email was not sent."
      );
    }
    return { sent: false, provider: "none" };
  }

  const safeTo = escapeHtml(to);
  const safeUrl = escapeHtml(resetUrl);

  return sendEmailMessage({
    to,
    subject: "ตั้งรหัสผ่านใหม่ — StudyTable",
    text: [
      "ตั้งรหัสผ่านใหม่สำหรับ StudyTable",
      "",
      `เราได้รับคำขอรีเซ็ตรหัสผ่านสำหรับบัญชี ${to}`,
      "เปิดลิงก์ด้านล่างเพื่อตั้งรหัสผ่านใหม่ (ลิงก์จะหมดอายุภายใน 30 นาที):",
      resetUrl,
      "",
      "หากคุณไม่ได้ส่งคำขอนี้ สามารถละเว้นอีเมลฉบับนี้ได้ รหัสผ่านเดิมของคุณจะยังคงปลอดภัย",
    ].join("\n"),
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; color: #0f172a;">
        <h2 style="margin: 0 0 12px; font-size: 20px;">ตั้งรหัสผ่านใหม่สำหรับ StudyTable</h2>
        <p style="margin: 0 0 20px; font-size: 14px; line-height: 1.6; color: #475569;">
          เราได้รับคำขอรีเซ็ตรหัสผ่านสำหรับบัญชี <strong>${safeTo}</strong> กดปุ่มด้านล่างเพื่อตั้งรหัสผ่านใหม่ (ลิงก์จะหมดอายุภายใน 30 นาที)
        </p>
        <a href="${safeUrl}" style="display: inline-block; background: #2563eb; color: #ffffff; text-decoration: none; font-weight: 600; font-size: 14px; padding: 12px 20px; border-radius: 10px;">
          ตั้งรหัสผ่านใหม่
        </a>
        <p style="margin: 16px 0 0; font-size: 12px; color: #64748b; line-height: 1.5; word-break: break-all;">
          หรือคัดลอกลิงก์นี้ไปวางในเบราว์เซอร์:<br />
          <a href="${safeUrl}" style="color: #2563eb;">${safeUrl}</a>
        </p>
        <p style="margin: 16px 0 0; font-size: 12px; color: #64748b; line-height: 1.5;">
          หากคุณไม่ได้ส่งคำขอนี้ สามารถละเว้นอีเมลฉบับนี้ได้ รหัสผ่านเดิมของคุณจะยังคงปลอดภัย
        </p>
      </div>
    `,
    context: "sendPasswordResetEmail",
  });
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export interface FeedbackNotificationPayload {
  id: string;
  type: "bug" | "feature" | "general";
  title: string;
  description: string;
  pagePath?: string;
  contactEmail?: string;
  userId?: string | null;
}

const TYPE_LABELS: Record<FeedbackNotificationPayload["type"], string> = {
  bug: "แจ้งบั๊ก",
  feature: "เสนอฟีเจอร์",
  general: "ความคิดเห็นทั่วไป",
};

export async function sendFeedbackNotificationEmail(
  payload: FeedbackNotificationPayload
): Promise<EmailSendResult> {
  const notifyTo = process.env.FEEDBACK_NOTIFY_EMAIL?.trim();
  const hasProvider = Boolean(getGmailConfig() || process.env.RESEND_API_KEY?.trim());

  if (!hasProvider || !notifyTo) {
    return { sent: false, provider: "none" };
  }

  const typeLabel = TYPE_LABELS[payload.type];
  const safeTitle = escapeHtml(payload.title);
  const safeDescription = escapeHtml(payload.description).replaceAll("\n", "<br />");
  const safePage = escapeHtml(payload.pagePath || "-");
  const safeEmail = escapeHtml(payload.contactEmail || "-");

  return sendEmailMessage({
    to: notifyTo,
    subject: `[StudyTable ${typeLabel}] ${payload.title}`,
    text: [
      `[${typeLabel}] #${payload.id.slice(0, 8)} — ${payload.title}`,
      "",
      payload.description,
      "",
      `หน้าที่เกี่ยวข้อง: ${payload.pagePath || "-"}`,
      `อีเมลติดต่อกลับ: ${payload.contactEmail || "-"}`,
    ].join("\n"),
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #0f172a;">
        <p style="margin: 0 0 8px; font-size: 12px; font-weight: 600; color: #2563eb; text-transform: uppercase;">${typeLabel} • #${payload.id.slice(0, 8)}</p>
        <h2 style="margin: 0 0 16px; font-size: 20px;">${safeTitle}</h2>
        <div style="padding: 14px 16px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; font-size: 14px; line-height: 1.6; color: #334155;">
          ${safeDescription}
        </div>
        <p style="margin: 16px 0 0; font-size: 12px; color: #64748b; line-height: 1.6;">
          หน้าที่เกี่ยวข้อง: <strong>${safePage}</strong><br />
          อีเมลติดต่อกลับ: <strong>${safeEmail}</strong>
        </p>
      </div>
    `,
    context: "sendFeedbackNotificationEmail",
  });
}
