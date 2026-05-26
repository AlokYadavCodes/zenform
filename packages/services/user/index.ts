import argon2 from "argon2"
import * as jwt from "jsonwebtoken";
import { users } from "@repo/database/models/users";
import { pendingRegistrations } from "@repo/database/schema";
import { completeRegistrationInput, initiateRegistrationInput, generateAuthTokenPayload, GenerateAuthTokenPayloadType, resendRegistrationOtpInput, signInWithEmailAndPasswordInput, SignInWithEmailAndPasswordInputType, type CompleteRegistrationInputType, type initiateRegistrationInputType, type ResendRegistrationOtpInputType } from "./model";
import { and, db, eq } from "@repo/database";
import { BadRequestError, ConflictError, UnauthorizedError } from "../errors";
import { env } from "../env";
import type OtpService from "../otp";
import type EmailService from "../email";
import email from "../email";

const REGISTRATION_PURPOSE = "registration";
const PENDING_REGISTRATION_EXPIRY_MINUTES = 15;

type UserServiceDependencies = {
    otpService: OtpService;
    emailService: EmailService;
};

class UserService {
    constructor(private dependencies: UserServiceDependencies) { }

    private async getUserByEmail(email: string) {
        const result = await db.select().from(users).where(eq(users.email, email));
        if (!result || result.length === 0) return null;
        return result[0];
    }

    private async getPendingRegistrationByEmail(email: string) {
        const result = await db.select().from(pendingRegistrations).where(eq(pendingRegistrations.email, email));
        if (!result || result.length === 0) return null;
        return result[0];
    }

    private async getPendingRegistrationByIdAndEmail(id: string, email: string) {
        const result = await db
            .select()
            .from(pendingRegistrations)
            .where(and(eq(pendingRegistrations.id, id), eq(pendingRegistrations.email, email)));
        if (!result || result.length === 0) return null;
        return result[0];
    }

    private async generateAuthToken(payload: GenerateAuthTokenPayloadType) {
        const { id } = generateAuthTokenPayload.parse(payload);
        const token = jwt.sign({ id }, env.JWT_SECRET, { expiresIn: "24h" });
        return { token };
    }

    private buildRegistrationOtpEmail(otp: string) {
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

        return {
            subject: "Your verification code",
            html,
            text: `Your verification code is ${otp}. It expires in 5 minutes.`,
        };
    }

    private async verifyAuthToken(token: string) {
        try {
            const decoded = jwt.verify(token, env.JWT_SECRET) as GenerateAuthTokenPayloadType;
            return decoded;
        } catch (err) {
            throw new UnauthorizedError("Invalid or expired token");
        }
    }

    private async getUserInfoById(id: string) {
        const result = await db.select({
            id: users.id,
            firstName: users.firstName,
            lastName: users.lastName,
            email: users.email,
        }).from(users).where(eq(users.id, id));

        if (!result || result.length === 0) throw new BadRequestError("User not found");
        return result[0]!;
    }

    public async initiateRegistration(input: initiateRegistrationInputType) {
        const { email, firstName, lastName, password } = initiateRegistrationInput.parse(input);
        const existingUserWithEmail = await this.getUserByEmail(email);
        if (existingUserWithEmail) throw new ConflictError("Email already registered");

        const passwordHash = await argon2.hash(password);
        const expiresAt = new Date(Date.now() + PENDING_REGISTRATION_EXPIRY_MINUTES * 60 * 1000);

        // delete (if any)
        await db.delete(pendingRegistrations).where(eq(pendingRegistrations.email, email));

        const pendingRegistrationResult = await db.insert(pendingRegistrations).values({
            firstName,
            lastName,
            email,
            passwordHash,
            expiresAt,
        }).returning({
            id: pendingRegistrations.id,
        });

        if (!pendingRegistrationResult || pendingRegistrationResult.length === 0 || !pendingRegistrationResult[0]?.id) {
            throw new Error("Failed to create pending registration");
        }

        const { code } = await this.dependencies.otpService.createChallenge({
            target: email,
            purpose: REGISTRATION_PURPOSE,
            resourceId: pendingRegistrationResult[0].id,
        });
        const emailContent = this.buildRegistrationOtpEmail(code);

        await this.dependencies.emailService.sendEmail({
            to: email,
            ...emailContent,
        });

        return { email };
    }

    public async completeRegistration(input: CompleteRegistrationInputType) {
        const { email, otp } = completeRegistrationInput.parse(input);
        const existingUser = await this.getUserByEmail(email);
        if (existingUser) throw new ConflictError("Email already registered");

        const { resourceId } = await this.dependencies.otpService.verifyChallenge({
            target: email,
            purpose: REGISTRATION_PURPOSE,
            code: otp,
        });
        const pendingRegistration = await this.getPendingRegistrationByIdAndEmail(resourceId, email);

        if (!pendingRegistration) {
            throw new BadRequestError("No pending registration found. Please sign up again.");
        }

        if (new Date() > pendingRegistration.expiresAt) {
            await db.delete(pendingRegistrations).where(eq(pendingRegistrations.id, pendingRegistration.id));
            throw new BadRequestError("Pending registration has expired. Please sign up again.");
        }

        const userInsertResult = await db.insert(users).values({
            firstName: pendingRegistration.firstName,
            lastName: pendingRegistration.lastName,
            email: pendingRegistration.email,
            password: pendingRegistration.passwordHash,
            emailVerified: true,
        }).returning({
            id: users.id,
        });

        if (!userInsertResult || userInsertResult.length === 0 || !userInsertResult[0]?.id) {
            throw new Error("Failed to create user");
        }

        await db.delete(pendingRegistrations).where(eq(pendingRegistrations.id, pendingRegistration.id));

        const userId = userInsertResult[0].id;
        const { token } = await this.generateAuthToken({ id: userId });

        return { id: userId, token };
    }

    public async resendRegistrationOtp(input: ResendRegistrationOtpInputType) {
        const { email } = resendRegistrationOtpInput.parse(input);
        const existingUser = await this.getUserByEmail(email);
        if (existingUser) throw new ConflictError("Email already registered");

        const pendingRegistration = await this.getPendingRegistrationByEmail(email);
        if (!pendingRegistration) {
            throw new BadRequestError("No pending registration found. Please sign up again.");
        }

        if (new Date() > pendingRegistration.expiresAt) {
            await db.delete(pendingRegistrations).where(eq(pendingRegistrations.id, pendingRegistration.id));
            throw new BadRequestError("Pending registration has expired. Please sign up again.");
        }

        const { code } = await this.dependencies.otpService.resendChallenge({
            target: email,
            purpose: REGISTRATION_PURPOSE,
        });
        const emailContent = this.buildRegistrationOtpEmail(code);

        await this.dependencies.emailService.sendEmail({
            to: email,
            ...emailContent,
        });

        return { email };
    }

    public async signInWithEmailAndPassword(input: SignInWithEmailAndPasswordInputType) {
        const { email, password } = signInWithEmailAndPasswordInput.parse(input);
        const user = await this.getUserByEmail(email);
        if (!user) throw new UnauthorizedError("Invalid Credentials")
        if (!user.password) throw new BadRequestError("Email not registered with password");
        const isPasswordValid = await argon2.verify(user.password, password);
        if (!isPasswordValid) throw new UnauthorizedError("Invalid Credentials");

        const { token } = await this.generateAuthToken({id: user.id})
        return {
            id: user.id,
            token,
        }
    }

    public async verifyAndDecodeAuthToken(token: string) {
        const { id } = await this.verifyAuthToken(token);
        const userInfo = this.getUserInfoById(id);
        return {...userInfo};
    }
}

export default UserService;
