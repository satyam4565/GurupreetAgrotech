import nodemailer, { type Transporter } from "nodemailer";

export type OutgoingEmail = { to: string; subject: string; text: string };

let transport: Transporter | null | undefined;

function getTransport() {
  if (transport !== undefined) return transport;
  const host = process.env.SMTP_HOST?.trim();
  if (!host) {
    transport = null; // e-mail disabled — in-app notifications still work.
    return transport;
  }
  const port = Number(process.env.SMTP_PORT ?? "587");
  transport = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD ?? "" }
      : undefined,
  });
  return transport;
}

export function emailEnabled(): boolean {
  return !!process.env.SMTP_HOST?.trim();
}

/**
 * Sends e-mails without ever failing the caller. Call this AFTER the database
 * transaction has committed so that a rolled-back change never sends a mail.
 */
export function sendEmails(list: OutgoingEmail[]): void {
  const t = getTransport();
  if (!t || list.length === 0) return;
  const from = process.env.SMTP_FROM || "no-reply@localhost";
  for (const mail of list) {
    t.sendMail({ from, ...mail }).catch((err: unknown) => {
      console.error("[email] failed to send:", err instanceof Error ? err.message : err);
    });
  }
}
