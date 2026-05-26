import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";
import { env } from "../env";

type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  text?: string;
};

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

  public async sendEmail(input: SendEmailInput): Promise<void> {
    const { to, subject, html, text } = input;
    await this.transporter.sendMail({
      from: env.SMTP_FROM,
      to,
      subject,
      html,
      text,
    });
  }
}

export default EmailService;
