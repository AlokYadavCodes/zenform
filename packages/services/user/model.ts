import { z } from "zod";

export const createUserWithEmailAndPasswordInput = z.object({
    firstName: z.string().describe("First name of the user"),
    lastName: z.string().describe("Last name of the user"),
    email: z.email().describe("Email of the user"),
    password: z.string().describe("Password of the user")
})

export type CreateUserWithEmailAndPasswordInputType = z.infer<typeof createUserWithEmailAndPasswordInput>

export const signInWithEmailAndPasswordInput = z.object({
    email: z.email().describe("Email of the user"),
    password: z.string().describe("Password of the user")
})

export type SignInWithEmailAndPasswordInputType = z.infer<typeof signInWithEmailAndPasswordInput>   