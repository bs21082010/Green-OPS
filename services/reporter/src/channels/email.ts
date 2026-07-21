import nodemailer from 'nodemailer';

interface EmailPayload {
  to: string[];
  cc?: string[];
  subject: string;
  html: string;
  attachments?: Array<{
    filename: string;
    content: Buffer | string;
    contentType?: string;
  }>;
}

/**
 * Email channel for sending sustainability reports.
 * Uses nodemailer with configurable SMTP.
 */
export class EmailChannel {
  private transporter: nodemailer.Transporter | null = null;

  private getTransporter(): nodemailer.Transporter {
    if (this.transporter) return this.transporter;

    const host = process.env.SMTP_HOST;
    const port = parseInt(process.env.SMTP_PORT ?? '587');
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;

    if (!host) {
      throw new Error('SMTP_HOST not configured — cannot send email');
    }

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: user && pass ? { user, pass } : undefined,
    });

    return this.transporter;
  }

  async send(payload: EmailPayload): Promise<void> {
    const transporter = this.getTransporter();

    await transporter.sendMail({
      from: process.env.SMTP_USER ?? 'green-ops@company.com',
      to: payload.to.join(', '),
      cc: payload.cc?.join(', '),
      subject: payload.subject,
      html: payload.html,
      attachments: payload.attachments,
    });

    console.log(`[EmailChannel] Sent to ${payload.to.join(', ')}`);
  }
}
