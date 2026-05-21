import { z } from "zod";

export const createUserWithEmailAndPasswordInput = z.object({
    firstName: z.string().describe("First name of the user"),
    lastName: z.string().describe("Last name of the user"),
    email: z.email(),
})

export type CreateUserWithEmailAndPasswordInputType = z.infer<typeof createUserWithEmailAndPasswordInput>