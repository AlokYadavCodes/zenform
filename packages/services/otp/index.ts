import crypto from "crypto";
import { and, db, eq } from "@repo/database";
import { verificationChallenges, type VerificationPurpose } from "@repo/database/schema";
import { BadRequestError } from "../errors";
import { env } from "../env";

const OTP_LENGTH = 6;
const OTP_EXPIRY_MINUTES = 5;
const MAX_ATTEMPTS = 5;
const RESEND_COOLDOWN_SECONDS = 60;

type ChallengeInput = {
  target: string;
  purpose: VerificationPurpose;
};

type CreateChallengeInput = ChallengeInput & {
  resourceId: string;
};

type VerifyChallengeInput = ChallengeInput & {
  code: string;
};

class OtpService {
  private generateOtp(): string {
    const num = crypto.randomInt(0, 10 ** OTP_LENGTH);
    return num.toString().padStart(OTP_LENGTH, "0");
  }

  private hashOtp(input: VerifyChallengeInput): string {
    const { purpose, target, code } = input;
    return crypto
      .createHmac("sha256", env.OTP_SECRET)
      .update(`${purpose}:${target}:${code}`)
      .digest("hex");
  }

  private isOtpMatch(input: VerifyChallengeInput & { codeHash: string }): boolean {
    const expected = Buffer.from(input.codeHash, "hex");
    const actual = Buffer.from(this.hashOtp(input), "hex");

    if (expected.length !== actual.length) {
      return false;
    }

    return crypto.timingSafeEqual(expected, actual);
  }

  private getChallengeWhere(input: ChallengeInput) {
    return and(
      eq(verificationChallenges.target, input.target),
      eq(verificationChallenges.purpose, input.purpose)
    );
  }

  public async createChallenge(input: CreateChallengeInput): Promise<{ code: string; expiresAt: Date }> {
    const code = this.generateOtp();
    const codeHash = this.hashOtp({ ...input, code });
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

    // delete (if any)
    await db.delete(verificationChallenges).where(this.getChallengeWhere(input));

    await db.insert(verificationChallenges).values({
      target: input.target,
      purpose: input.purpose,
      resourceId: input.resourceId,
      codeHash,
      attempts: 0,
      expiresAt,
    });

    return { code, expiresAt };
  }

  public async resendChallenge(input: ChallengeInput): Promise<{ code: string; expiresAt: Date }> {
    const rows = await db
      .select()
      .from(verificationChallenges)
      .where(this.getChallengeWhere(input));

    if (rows.length === 0 || !rows[0]) {
      throw new BadRequestError(
        "No verification challenge found. Please request a new code."
      );
    }

    const record = rows[0];

    if (new Date() > record.expiresAt || record.attempts >= MAX_ATTEMPTS) {
      await db
        .delete(verificationChallenges)
        .where(eq(verificationChallenges.id, record.id));
      throw new BadRequestError("Verification challenge expired. Please restart the flow.");
    }

    const secondsSinceCreated = (Date.now() - record.createdAt.getTime()) / 1000;
    if (secondsSinceCreated < RESEND_COOLDOWN_SECONDS) {
      const waitSeconds = Math.ceil(
        RESEND_COOLDOWN_SECONDS - secondsSinceCreated
      );
      throw new BadRequestError(
        `Please wait ${waitSeconds} seconds before requesting a new code.`
      );
    }

    const code = this.generateOtp();
    const codeHash = this.hashOtp({ ...input, code });
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

    await db.delete(verificationChallenges).where(eq(verificationChallenges.id, record.id));

    await db.insert(verificationChallenges).values({
      target: record.target,
      purpose: record.purpose,
      resourceId: record.resourceId,
      codeHash,
      attempts: 0,
      expiresAt,
    });

    return { code, expiresAt };
  }

  public async verifyChallenge(input: VerifyChallengeInput): Promise<{ resourceId: string }> {
    const rows = await db
      .select()
      .from(verificationChallenges)
      .where(this.getChallengeWhere(input));

    if (rows.length === 0 || !rows[0]) {
      throw new BadRequestError(
        "No verification code found. Please request a new code."
      );
    }

    const record = rows[0];

    if (new Date() > record.expiresAt) {
      await db
        .delete(verificationChallenges)
        .where(eq(verificationChallenges.id, record.id));
      throw new BadRequestError("OTP has expired. Please request a new one.");
    }

    if (record.attempts >= MAX_ATTEMPTS) {
      await db
        .delete(verificationChallenges)
        .where(eq(verificationChallenges.id, record.id));
      throw new BadRequestError(
        "Too many failed attempts. Please restart the flow."
      );
    }

    const isValid = this.isOtpMatch({ ...input, codeHash: record.codeHash });
    if (!isValid) {
      const nextAttempts = record.attempts + 1;

      if (nextAttempts >= MAX_ATTEMPTS) {
        await db
          .delete(verificationChallenges)
          .where(eq(verificationChallenges.id, record.id));
        throw new BadRequestError(
          "Too many failed attempts. Please restart the flow."
        );
      }

      await db
        .update(verificationChallenges)
        .set({ attempts: nextAttempts })
        .where(eq(verificationChallenges.id, record.id));

      const remaining = MAX_ATTEMPTS - nextAttempts;
      throw new BadRequestError(
        `Invalid OTP. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`
      );
    }

    await db
      .delete(verificationChallenges)
      .where(eq(verificationChallenges.id, record.id));

    return { resourceId: record.resourceId };
  }
}

export default OtpService;
