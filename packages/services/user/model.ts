import { z } from "zod";

export const initiateRegistrationInput = z.object({
    firstName: z.string().describe("First name of the user"),
    lastName: z.string().describe("Last name of the user"),
    email: z.email().describe("Email of the user"),
    password: z.string().describe("Password of the user")
})

export type initiateRegistrationInputType = z.infer<typeof initiateRegistrationInput>

export const signInWithEmailAndPasswordInput = z.object({
    email: z.email().describe("Email of the user"),
    password: z.string().describe("Password of the user")
})

export type SignInWithEmailAndPasswordInputType = z.infer<typeof signInWithEmailAndPasswordInput>

export const generateAuthTokenPayload = z.object({
    id: z.string().describe("uuid of the user"),
})

export type GenerateAuthTokenPayloadType = z.infer<typeof generateAuthTokenPayload>

export const completeRegistrationInput = z.object({
    email: z.email().describe("Email of the pending registration"),
    otp: z.string().length(6).describe("6-digit OTP code"),
})

export type CompleteRegistrationInputType = z.infer<typeof completeRegistrationInput>

export const resendRegistrationOtpInput = z.object({
    email: z.email().describe("Email of the pending registration"),
})

export type ResendRegistrationOtpInputType = z.infer<typeof resendRegistrationOtpInput>
