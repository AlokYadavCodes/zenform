import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";
import { env } from "../env";

class EmailService {
  private transporter: Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    });
  }

  public async sendOtpEmail(to: string, otp: string): Promise<void> {
    const html = `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 480px; margin: 0 auto; padding: 40px 24px; background: #ffffff;">
        <div style="text-align: center; margin-bottom: 32px;">
          <h1 style="font-size: 22px; font-weight: 600; color: #1a1a1a; margin: 0;">Verify your email</h1>
          <p style="font-size: 14px; color: #6b7280; margin: 8px 0 0;">Enter this code to complete your signup</p>
        </div>

        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 28px; text-align: center; margin-bottom: 24px;">
          <span style="font-size: 36px; font-weight: 700; letter-spacing: 8px; color: #0078d4; font-family: 'Courier New', monospace;">${otp}</span>
        </div>

        <p style="font-size: 13px; color: #9ca3af; text-align: center; margin: 0;">
          This code expires in <strong style="color: #6b7280;">5 minutes</strong>. If you didn't request this, you can safely ignore this email.
        </p>
      </div>
    `;

    await this.transporter.sendMail({
      from: env.SMTP_FROM,
      to,
      subject: "Your verification code",
      html,
    });
  }
}

export default EmailService;
