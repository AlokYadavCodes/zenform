import argon2 from "argon2";
import { createHash, randomBytes } from "node:crypto";
import { authSessions, pendingRegistrations, users } from "@repo/database/schema";
import {
    completeRegistrationInput,
    initiateRegistrationInput,
    resendRegistrationOtpInput,
    signInWithEmailAndPasswordInput,
    signInWithGoogleInput,
    SignInWithEmailAndPasswordInputType,
    type CompleteRegistrationInputType,
    type initiateRegistrationInputType,
    type ResendRegistrationOtpInputType,
    type SignInWithGoogleInputType,
} from "./model";
import { and, db, eq } from "@repo/database";
import { BadRequestError, ConflictError, UnauthorizedError } from "../errors";
import type OtpService from "../otp";
import type EmailService from "../email";

const REGISTRATION_PURPOSE = "registration";
const PENDING_REGISTRATION_EXPIRY_MINUTES = 15;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export const AUTH_SESSION_MAX_AGE_MS = 30 * ONE_DAY_MS;
const AUTH_SESSION_REFRESH_THRESHOLD_MS = 7 * ONE_DAY_MS;
const AUTH_SESSION_TOKEN_BYTES = 32;

export type AuthenticatedUser = {
    id: string;
    firstName: string;
    lastName: string | null;
    email: string;
};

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

    private async getUserByGoogleProviderUserId(providerUserId: string) {
        const result = await db
            .select()
            .from(users)
            .where(and(eq(users.provider, "google"), eq(users.providerUserId, providerUserId)));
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

    private hashSessionToken(token: string) {
        return createHash("sha256").update(token).digest("hex");
    }

    private getSessionExpiresAt() {
        return new Date(Date.now() + AUTH_SESSION_MAX_AGE_MS);
    }

    private async createAuthSession(userId: string) {
        const sessionToken = randomBytes(AUTH_SESSION_TOKEN_BYTES).toString("base64url");
        const tokenHash = this.hashSessionToken(sessionToken);
        const expiresAt = this.getSessionExpiresAt();

        await db.insert(authSessions).values({
            userId,
            tokenHash,
            expiresAt,
        });

        return { sessionToken, expiresAt };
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

    private async getUserInfoById(id: string): Promise<AuthenticatedUser> {
        const result = await db.select({
            id: users.id,
            firstName: users.firstName,
            lastName: users.lastName,
            email: users.email,
        }).from(users).where(eq(users.id, id));

        if (!result || result.length === 0) throw new BadRequestError("User not found");
        return result[0]!;
    }

    private getGoogleFallbackFirstName(email: string) {
        return email.split("@")[0] || "Google";
    }

    public async initiateRegistration(input: initiateRegistrationInputType) {
        const { email, firstName, lastName, password } = initiateRegistrationInput.parse(input);
        const existingUserWithEmail = await this.getUserByEmail(email);
        if (existingUserWithEmail) throw new ConflictError("Email already registered");

        const passwordHash = await argon2.hash(password);
        const expiresAt = new Date(Date.now() + PENDING_REGISTRATION_EXPIRY_MINUTES * 60 * 1000);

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
        const { sessionToken } = await this.createAuthSession(userId);

        return { id: userId, sessionToken };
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
        if (!user) throw new UnauthorizedError("Invalid Credentials");
        if (!user.password) throw new BadRequestError("Email not registered with password");

        const isPasswordValid = await argon2.verify(user.password, password);
        if (!isPasswordValid) throw new UnauthorizedError("Invalid Credentials");

        const { sessionToken } = await this.createAuthSession(user.id);
        return {
            id: user.id,
            sessionToken,
        };
    }

    public async signInWithGoogle(input: SignInWithGoogleInputType) {
        const profile = signInWithGoogleInput.parse(input);
        if (!profile.emailVerified) throw new UnauthorizedError("Google email is not verified");

        const profileImageUrl = profile.profileImageUrl || null;
        const firstName = profile.firstName || this.getGoogleFallbackFirstName(profile.email);
        const lastName = profile.lastName || null;

        const existingProviderUser = await this.getUserByGoogleProviderUserId(profile.providerUserId);
        if (existingProviderUser) {
            await db.update(users).set({
                emailVerified: true,
                profileImageUrl: profileImageUrl ?? existingProviderUser.profileImageUrl,
            }).where(eq(users.id, existingProviderUser.id));

            const { sessionToken } = await this.createAuthSession(existingProviderUser.id);
            return { id: existingProviderUser.id, sessionToken };
        }

        const existingEmailUser = await this.getUserByEmail(profile.email);
        if (existingEmailUser) {
            if (existingEmailUser.providerUserId && existingEmailUser.providerUserId !== profile.providerUserId) {
                throw new ConflictError("Email is already linked to another Google account");
            }

            await db.update(users).set({
                provider: "google",
                providerUserId: profile.providerUserId,
                emailVerified: true,
                profileImageUrl: profileImageUrl ?? existingEmailUser.profileImageUrl,
            }).where(eq(users.id, existingEmailUser.id));

            const { sessionToken } = await this.createAuthSession(existingEmailUser.id);
            return { id: existingEmailUser.id, sessionToken };
        }

        const userInsertResult = await db.insert(users).values({
            firstName,
            lastName,
            email: profile.email,
            emailVerified: true,
            profileImageUrl,
            provider: "google",
            providerUserId: profile.providerUserId,
        }).returning({
            id: users.id,
        });

        if (!userInsertResult || userInsertResult.length === 0 || !userInsertResult[0]?.id) {
            throw new Error("Failed to create user");
        }

        const userId = userInsertResult[0].id;
        const { sessionToken } = await this.createAuthSession(userId);
        return { id: userId, sessionToken };
    }

    public async validateSessionToken(sessionToken: string) {
        const tokenHash = this.hashSessionToken(sessionToken);
        const result = await db.select({
            sessionId: authSessions.id,
            expiresAt: authSessions.expiresAt,
            userId: users.id,
            firstName: users.firstName,
            lastName: users.lastName,
            email: users.email,
        })
            .from(authSessions)
            .innerJoin(users, eq(authSessions.userId, users.id))
            .where(eq(authSessions.tokenHash, tokenHash))
            .limit(1);

        if (!result || result.length === 0) {
            throw new UnauthorizedError("Not authenticated");
        }

        const session = result[0]!;
        const now = new Date();
        if (session.expiresAt <= now) {
            await db.delete(authSessions).where(eq(authSessions.id, session.sessionId));
            throw new UnauthorizedError("Session expired");
        }

        let refreshed = false;
        let expiresAt = session.expiresAt;
        if (session.expiresAt.getTime() - now.getTime() < AUTH_SESSION_REFRESH_THRESHOLD_MS) {
            expiresAt = this.getSessionExpiresAt();
            await db.update(authSessions).set({ expiresAt }).where(eq(authSessions.id, session.sessionId));
            refreshed = true;
        }

        const user: AuthenticatedUser = {
            id: session.userId,
            firstName: session.firstName,
            lastName: session.lastName,
            email: session.email,
        };

        return { user, refreshed, expiresAt };
    }

    public async revokeSessionToken(sessionToken: string) {
        const tokenHash = this.hashSessionToken(sessionToken);
        await db.delete(authSessions).where(eq(authSessions.tokenHash, tokenHash));
    }

    public async getLoggedInUserInfoFromSession(sessionToken: string) {
        const { user } = await this.validateSessionToken(sessionToken);
        return this.getUserInfoById(user.id);
    }
}

export default UserService;
