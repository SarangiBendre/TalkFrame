import fs from 'node:fs';
import path from 'node:path';
import nodemailer from 'nodemailer';

/**
 * Email OTP dispatcher backed by Nodemailer.
 * - Uses configured SMTP credentials when SMTP_HOST & SMTP_USER & SMTP_PASS are set.
 * - Falls back to Nodemailer Ethereal (if reachable) or local dev JSON outbox in non-production
 *   so OTP verification can be tested cleanly without external mail secrets.
 */
export class EmailOtpService {
  constructor(options = {}) {
    this.outboxPath =
      options.outboxPath ||
      path.resolve(process.cwd(), 'server/data/dev-email-outbox.json');
    this.customTransporter = options.transporter || null;
  }

  hasRealSmtpConfig() {
    return Boolean(
      process.env.SMTP_HOST &&
        process.env.SMTP_USER &&
        process.env.SMTP_PASS
    );
  }

  buildHtmlTemplate({ recipientName, otp, purposeLabel, ttlMinutes }) {
    return `
      <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;background:#0b1120;color:#e2e8f0;border-radius:16px;border:1px solid #1e293b;">
        <h2 style="margin:0 0 8px;color:#38bdf8;font-size:20px;">MindLinks.ai Security Verification</h2>
        <p style="margin:0 0 16px;font-size:14px;color:#94a3b8;">Hello ${recipientName || 'there'},</p>
        <p style="margin:0 0 16px;font-size:14px;line-height:1.5;">
          Use the following one-time verification code to <strong>${purposeLabel}</strong>:
        </p>
        <div style="background:#020617;border:1px solid #334155;border-radius:12px;padding:18px;text-align:center;margin:16px 0;">
          <span style="font-family:monospace;font-size:30px;font-weight:800;letter-spacing:8px;color:#22d3ee;">${otp}</span>
        </div>
        <p style="margin:0 0 8px;font-size:12px;color:#94a3b8;">
          This code expires in <strong>${ttlMinutes} minutes</strong> and can only be used once.
        </p>
        <p style="margin:0;font-size:12px;color:#64748b;">
          If you did not request this, you can safely ignore this email.
        </p>
      </div>
    `;
  }

  async sendOtpEmail({ to, recipientName, otp, purpose, ttlMinutes = 10 }) {
    const purposeLabel =
      purpose === 'update-password'
        ? 'confirm your password update'
        : 'reset your forgotten password';
    const subject =
      purpose === 'update-password'
        ? `MindLinks.ai: Password Update Verification Code (${otp})`
        : `MindLinks.ai: Password Reset OTP (${otp})`;
    const html = this.buildHtmlTemplate({ recipientName, otp, purposeLabel, ttlMinutes });
    const text = `Your MindLinks.ai verification code to ${purposeLabel} is ${otp}. It expires in ${ttlMinutes} minutes.`;
    const from = process.env.SMTP_FROM || 'MindLinks.ai Security <no-reply@mindlinks.ai>';

    // 1. Custom injected transporter (tests) or real SMTP env config
    if (this.customTransporter || this.hasRealSmtpConfig()) {
      const transporter =
        this.customTransporter ||
        nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT || 587),
          secure: process.env.SMTP_SECURE === 'true',
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
          },
        });

      const info = await transporter.sendMail({ from, to, subject, text, html });
      return {
        deliveryMode: this.customTransporter ? 'custom-smtp' : 'smtp',
        messageId: info.messageId || `smtp-${Date.now()}`,
        previewUrl: nodemailer.getTestMessageUrl(info) || null,
      };
    }

    // 2. Non-production Ethereal test inbox (best effort, 2.5s cap) with safe local outbox fallback
    let previewUrl = null;
    let deliveryMode = 'dev-outbox';

    if (process.env.ENABLE_ETHEREAL === 'true') {
      try {
        const testAccount = await Promise.race([
          nodemailer.createTestAccount(),
          new Promise((_, rej) => setTimeout(() => rej(new Error('Ethereal timeout')), 2500)),
        ]);
        const ethTransporter = nodemailer.createTransport({
          host: 'smtp.ethereal.email',
          port: 587,
          secure: false,
          auth: { user: testAccount.user, pass: testAccount.pass },
        });
        const info = await ethTransporter.sendMail({ from, to, subject, text, html });
        previewUrl = nodemailer.getTestMessageUrl(info) || null;
        deliveryMode = 'ethereal';
      } catch {
        deliveryMode = 'dev-outbox';
      }
    }

    this.appendDevOutbox({ to, subject, otp, purpose, previewUrl, deliveryMode, sentAt: Date.now() });
    console.info(`[EmailOtpService] (${deliveryMode}) OTP for ${to}: ${otp}${previewUrl ? ` | ${previewUrl}` : ''}`);

    return {
      deliveryMode,
      messageId: `${deliveryMode}-${Date.now()}`,
      previewUrl,
    };
  }

  appendDevOutbox(entry) {
    try {
      fs.mkdirSync(path.dirname(this.outboxPath), { recursive: true });
      let list = [];
      if (fs.existsSync(this.outboxPath)) {
        const parsed = JSON.parse(fs.readFileSync(this.outboxPath, 'utf-8'));
        if (Array.isArray(parsed)) list = parsed;
      }
      list.unshift(entry);
      fs.writeFileSync(this.outboxPath, JSON.stringify(list.slice(0, 50), null, 2), 'utf-8');
    } catch {
      // Non-fatal in read-only test contexts
    }
  }
}
