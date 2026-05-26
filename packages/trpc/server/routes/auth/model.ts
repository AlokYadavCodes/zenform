import { z } from "zod";

// --- Signup (OTP flow) ---

export const initiateSignupInput = z.object({
    firstName: z.string().min(1, "First name is required").max(50).describe("First name of the user"),
    lastName: z.string().min(1, "Last name is required").max(50).describe("Last name of the user"),
    email: z.email("Please enter a valid email").describe("Email of the user"),
    password: z.string().min(8, "Password must be at least 8 characters").max(128).describe("Password of the user"),
});

export const initiateSignupOutput = z.object({
    email: z.string().describe("Email the OTP was sent to"),
});

export const verifyOtpInput = z.object({
    email: z.email("Please enter a valid email").describe("Email to verify"),
    otp: z.string().length(6, "OTP must be 6 digits").describe("6-digit OTP code"),
});

export const verifyOtpOutput = z.object({
    id: z.string().describe("ID of the created user"),
});

export const resendOtpInput = z.object({
    email: z.email("Please enter a valid email").describe("Email to resend OTP to"),
});

export const resendOtpOutput = z.object({
    email: z.string().describe("Email the new OTP was sent to"),
});

// --- Sign In ---

export const signInInput = z.object({
    email: z.email("Please enter a valid email").describe("Email of the user"),
    password: z.string().min(1, "Password is required").describe("Password of the user"),
});

export const signInOutput = z.object({
    id: z.string().describe("ID of the authenticated user"),
});

export const getLoggedInUserInfoInput = z.undefined();

export const getLoggedInUserInfoOutput = z.object({
    id: z.string().describe("ID of the authenticated user"),
    firstName: z.string().describe("First name of the authenticated user"),
    lastName: z.string().describe("Last name of the authenticated user").nullable(),
    email: z.string().describe("Email of the authenticated user"),
})

export const logoutInput = z.object({});

export const logoutOutput = z.object({
    success: z.literal(true),
});
