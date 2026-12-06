import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { PlatformError } from "@/lib/platform";
import {
  DEFAULT_PENCILY_GMAIL,
  buildSessionReminderMessage,
  type SessionReminderEmailParams,
} from "@/lib/sessionReminderTemplate";

export { DEFAULT_PENCILY_GMAIL, buildSessionReminderMessage };
export type { SessionReminderEmailParams };

export interface GmailSenderConfig {
  senderEmail: string;
  appPassword: string;
  configured: boolean;
}

export function getGmailSenderConfig(): GmailSenderConfig {
  const senderEmail =
    process.env.GMAIL_USER?.trim() || DEFAULT_PENCILY_GMAIL;
  const appPassword = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, "").trim() || "";
  return {
    senderEmail,
    appPassword,
    configured: Boolean(senderEmail && appPassword),
  };
}

let cachedTransporter: Transporter | null = null;
let cachedKey = "";

export async function sendSessionReminderViaGmail(
  params: SessionReminderEmailParams
): Promise<{ messageId: string; senderEmail: string }> {
  const cfg = getGmailSenderConfig();
  if (!cfg.configured) {
    throw new PlatformError(
      `Chưa cấu hình GMAIL_APP_PASSWORD trên máy chủ cho ${cfg.senderEmail}.`,
      503
    );
  }

  const cacheKey = `${cfg.senderEmail}:${cfg.appPassword.length}`;
  if (!cachedTransporter || cachedKey !== cacheKey) {
    cachedTransporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: {
        user: cfg.senderEmail,
        pass: cfg.appPassword,
      },
    });
    cachedKey = cacheKey;
  }

  const msg = buildSessionReminderMessage({
    ...params,
    senderEmail: cfg.senderEmail,
    appOrigin: process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000",
  });
  const info = await cachedTransporter.sendMail({
    from: `"The Pencily" <${cfg.senderEmail}>`,
    replyTo: cfg.senderEmail,
    to: params.to,
    subject: msg.subject,
    text: msg.text,
    html: msg.html,
  });

  return {
    messageId: info.messageId || "",
    senderEmail: cfg.senderEmail,
  };
}
