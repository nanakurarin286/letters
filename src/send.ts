// send.ts - deliver a letter: ETREAL test inbox by default (no account, no
// key: nodemailer creates one on the fly and gives a preview URL), SMTP when
// configured. Used by the CLI with --send and by the demo server.
import nodemailer from 'nodemailer';

export interface MailResult {
  ok: boolean;
  /** where to look at the sent mail (a preview inbox for the test route) */
  previewUrl?: string;
  message: string;
}

/** send one letter; env SMTP_HOST/SMTP_PORT/SMTP_USER/SMTP_PASS switch from the test inbox to real SMTP. */
export async function sendLetter(opts: {
  to: string;
  subject: string;
  html: string;
  text?: string;
}): Promise<MailResult> {
  const useSmtp = Boolean(process.env.SMTP_HOST);
  const transport = useSmtp
    ? nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT ?? 587),
        secure: process.env.SMTP_SECURE === '1',
        auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
      })
    : nodemailer.createTransport({ jsonTransport: false, streamTransport: false,
        host: 'smtp.ethereal.email', port: 587, secure: false,
        auth: { user: process.env.ETHEREAL_USER ?? '', pass: process.env.ETHEREAL_PASS ?? '' } });

  if (!useSmtp) {
    // the test route: a fresh throwaway inbox, so anyone can try it with no account
    const account = await nodemailer.createTestAccount();
    const testTransport = nodemailer.createTransport({
      host: account.smtp.host,
      port: account.smtp.port,
      secure: account.smtp.secure,
      auth: { user: account.user, pass: account.pass },
    });
    const info = await testTransport.sendMail({
      from: `"Letters" <${account.user}>`,
      to: opts.to,
      subject: opts.subject,
      html: opts.html,
      text: opts.text ?? stripHtml(opts.html),
    });
    return {
      ok: true,
      previewUrl: nodemailer.getTestMessageUrl(info) ?? undefined,
      message: 'sent to the test inbox (nothing left the machine)',
    };
  }

  const info = await transport.sendMail({
    from: process.env.SMTP_FROM ?? '"Letters" <letters@localhost>',
    to: opts.to,
    subject: opts.subject,
    html: opts.html,
    text: opts.text ?? stripHtml(opts.html),
  });
  return { ok: true, message: `sent via SMTP: ${info.messageId}` };
}

/** plain-text alternative: strip tags, collapse space. */
export function stripHtml(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|tr|h1|h2|div|table)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
