import argon2 from "argon2"
import { usersTable } from "@repo/database/models/user";
import { createUserWithEmailAndPasswordInput, signInWithEmailAndPasswordInput, SignInWithEmailAndPasswordInputType, type CreateUserWithEmailAndPasswordInputType } from "./model";
import { db, eq } from "@repo/database";
import { BadRequestError, ConflictError, UnauthorizedError } from "../errors";
import type { SignupPayload } from "../otp";

class UserService {
    private async getUserByEmail(email: string){
        const result = await db.select().from(usersTable).where(eq(usersTable.email, email));
        if (!result || result.length === 0) return null;
        return result[0];
    }

    public async createUserWithEmailAndPassword(input: CreateUserWithEmailAndPasswordInputType){
        const {email, firstName, lastName, password} = createUserWithEmailAndPasswordInput.parse(input);
        const existingUserWithEmail = await this.getUserByEmail(email);
        if (existingUserWithEmail) throw new ConflictError("Email already registered");

        const hashedPassword = await argon2.hash(password);
        const userInsertResult = await db.insert(usersTable).values({
            firstName,
            lastName,
            email,
            password: hashedPassword,
        }).returning({
            id: usersTable.id,
        })
        if(!userInsertResult || userInsertResult.length === 0 || !userInsertResult[0]?.id) throw new Error("Failed to create user");
        return {
            id: userInsertResult[0].id,
        }
    }

    public async createVerifiedUser(payload: SignupPayload) {
        const { firstName, lastName, email, hashedPassword } = payload;

        const existingUser = await this.getUserByEmail(email);
        if (existingUser) throw new ConflictError("Email already registered");

        const userInsertResult = await db.insert(usersTable).values({
            firstName,
            lastName,
            email,
            password: hashedPassword,
            emailVerified: true,
        }).returning({
            id: usersTable.id,
        });

        if (!userInsertResult || userInsertResult.length === 0 || !userInsertResult[0]?.id) {
            throw new Error("Failed to create user");
        }

        return { id: userInsertResult[0].id };
    }

    public async signInWithEmailAndPassword(input: SignInWithEmailAndPasswordInputType){
        const {email, password} = signInWithEmailAndPasswordInput.parse(input);
        const user = await this.getUserByEmail(email);
        if(!user) throw new UnauthorizedError("Invalid Credentials")
        if(!user.password) throw new BadRequestError("Email not registered with password");
        const isPasswordValid = await argon2.verify(user.password, password);
        if(!isPasswordValid) throw new UnauthorizedError("Invalid Credentials");
        return {
            id: user.id,
        }
    }
}

export default UserService;