import crypto from "crypto";
import argon2 from "argon2";
import { db, eq } from "@repo/database";
import { otpVerificationsTable } from "@repo/database/schema";
import { usersTable } from "@repo/database/models/user";
import { BadRequestError, ConflictError } from "../errors";
import type EmailService from "../email";

const OTP_LENGTH = 6;
const OTP_EXPIRY_MINUTES = 5;
const MAX_ATTEMPTS = 5;
const RESEND_COOLDOWN_SECONDS = 60;

export interface SignupPayload {
  firstName: string;
  lastName: string;
  email: string;
  hashedPassword: string;
}

class OtpService {
  constructor(private emailService: EmailService) {}

  /**
   * Generate a cryptographically secure 6-digit OTP.
   */
  private generateOtp(): string {
    const num = crypto.randomInt(0, 10 ** OTP_LENGTH);
    return num.toString().padStart(OTP_LENGTH, "0");
  }

  /**
   * Initiate signup: validate email uniqueness, store OTP + payload, send email.
   */
  public async initiateSignup(input: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
  }): Promise<{ email: string }> {
    const { firstName, lastName, email, password } = input;

    // Check if email is already registered
    const existingUser = await db
      .select({ id: usersTable.id })
      .from(usersTable)
      .where(eq(usersTable.email, email));
    if (existingUser.length > 0) {
      throw new ConflictError("Email already registered");
    }

    // Delete any existing OTP for this email (cleanup + invalidation)
    await db
      .delete(otpVerificationsTable)
      .where(eq(otpVerificationsTable.email, email));

    // Generate OTP and hash both OTP and password
    const rawOtp = this.generateOtp();
    const [hashedOtp, hashedPassword] = await Promise.all([
      argon2.hash(rawOtp),
      argon2.hash(password),
    ]);

    const payload: SignupPayload = {
      firstName,
      lastName,
      email,
      hashedPassword,
    };

    const expiresAt = new Date(
      Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000
    );

    // Store OTP verification row
    await db.insert(otpVerificationsTable).values({
      email,
      otp: hashedOtp,
      payload: payload as unknown as Record<string, unknown>,
      attempts: 0,
      expiresAt,
    });

    // Send OTP email
    await this.emailService.sendOtpEmail(email, rawOtp);

    return { email };
  }

  /**
   * Verify OTP: check expiry, attempts, and hash match.
   * Returns the stored signup payload on success.
   */
  public async verifyOtp(
    email: string,
    otp: string
  ): Promise<SignupPayload> {
    const rows = await db
      .select()
      .from(otpVerificationsTable)
      .where(eq(otpVerificationsTable.email, email));

    if (rows.length === 0 || !rows[0]) {
      throw new BadRequestError(
        "No verification pending for this email. Please sign up again."
      );
    }

    const record = rows[0];

    // Check expiry
    if (new Date() > record.expiresAt) {
      await db
        .delete(otpVerificationsTable)
        .where(eq(otpVerificationsTable.id, record.id));
      throw new BadRequestError("OTP has expired. Please request a new one.");
    }

    // Check max attempts
    if (record.attempts >= MAX_ATTEMPTS) {
      await db
        .delete(otpVerificationsTable)
        .where(eq(otpVerificationsTable.id, record.id));
      throw new BadRequestError(
        "Too many failed attempts. Please sign up again."
      );
    }

    // Verify OTP hash
    const isValid = await argon2.verify(record.otp, otp);
    if (!isValid) {
      // Increment attempts
      await db
        .update(otpVerificationsTable)
        .set({ attempts: record.attempts + 1 })
        .where(eq(otpVerificationsTable.id, record.id));

      const remaining = MAX_ATTEMPTS - record.attempts - 1;
      throw new BadRequestError(
        `Invalid OTP. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`
      );
    }

    // Success — delete the OTP row and return payload
    await db
      .delete(otpVerificationsTable)
      .where(eq(otpVerificationsTable.id, record.id));

    return record.payload as unknown as SignupPayload;
  }

  /**
   * Resend OTP: enforce cooldown, invalidate old OTP, generate and send new one.
   */
  public async resendOtp(email: string): Promise<{ email: string }> {
    const rows = await db
      .select()
      .from(otpVerificationsTable)
      .where(eq(otpVerificationsTable.email, email));

    if (rows.length === 0 || !rows[0]) {
      throw new BadRequestError(
        "No verification pending for this email. Please sign up again."
      );
    }

    const record = rows[0];

    // Enforce cooldown
    const secondsSinceCreated =
      (Date.now() - record.createdAt.getTime()) / 1000;
    if (secondsSinceCreated < RESEND_COOLDOWN_SECONDS) {
      const waitSeconds = Math.ceil(
        RESEND_COOLDOWN_SECONDS - secondsSinceCreated
      );
      throw new BadRequestError(
        `Please wait ${waitSeconds} seconds before requesting a new code.`
      );
    }

    // Delete old OTP
    await db
      .delete(otpVerificationsTable)
      .where(eq(otpVerificationsTable.id, record.id));

    // Generate new OTP
    const rawOtp = this.generateOtp();
    const hashedOtp = await argon2.hash(rawOtp);

    const expiresAt = new Date(
      Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000
    );

    // Insert new OTP row (preserve original payload)
    await db.insert(otpVerificationsTable).values({
      email,
      otp: hashedOtp,
      payload: record.payload as Record<string, unknown>,
      attempts: 0,
      expiresAt,
    });

    // Send new OTP email
    await this.emailService.sendOtpEmail(email, rawOtp);

    return { email };
  }
}

export default OtpService;
