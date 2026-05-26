import { protectedProcedure, publicProcedure, router } from "../../trpc";
import { generatePath } from "../../utils/path-generator";
import {
    initiateSignupInput,
    initiateSignupOutput,
    verifyOtpInput,
    verifyOtpOutput,
    resendOtpInput,
    resendOtpOutput,
    signInInput,
    signInOutput,
    getLoggedInUserInfoInput,
    getLoggedInUserInfoOutput,
    logoutInput,
    logoutOutput,
} from "./model";
import { userService } from "../../services";
import { clearAuthCookie, getAuthCookie, setAuthCookie } from "../../utils/cookies";

const TAGS = ["Authentication"];
const getPath = generatePath("/auth");

export const authRouter = router({
    initiateSignup: publicProcedure
    .meta({ openapi: {
        method: "POST",
        path: getPath("initiateSignup"),
        tags: TAGS,
    }})
    .input(initiateSignupInput)
    .output(initiateSignupOutput)
    .mutation(async ({ input }) => {
        const { email } = await userService.initiateRegistration(input);
        return { email };
    }),

    verifyOtp: publicProcedure
    .meta({ openapi: {
        method: "POST",
        path: getPath("verifyOtp"),
        tags: TAGS,
    }})
    .input(verifyOtpInput)
    .output(verifyOtpOutput)
    .mutation(async ({ input, ctx }) => {
        const { id, sessionToken } = await userService.completeRegistration(input);
        setAuthCookie(ctx, sessionToken);
        return { id };
    }),

    resendOtp: publicProcedure
    .meta({ openapi: {
        method: "POST",
        path: getPath("resendOtp"),
        tags: TAGS,
    }})
    .input(resendOtpInput)
    .output(resendOtpOutput)
    .mutation(async ({ input }) => {
        const { email } = await userService.resendRegistrationOtp(input);
        return { email };
    }),

    signInWithEmailAndPassword: publicProcedure
    .meta({ openapi: {
        method: "POST",
        path: getPath("signInWithEmailAndPassword"),
        tags: TAGS,
    }})
    .input(signInInput)
    .output(signInOutput)
    .mutation(async ({input, ctx}) => {
        const { id, sessionToken } =  await userService.signInWithEmailAndPassword(input);
        setAuthCookie(ctx, sessionToken);
        return { id };
    }),

    getLoggedInUserInfo: protectedProcedure
    .meta({
        openapi: {
            method: "GET",
            path: getPath("getLoggedInUserInfo"),
            tags: TAGS,
        }
    })
    .input(getLoggedInUserInfoInput)
    .output(getLoggedInUserInfoOutput)
    .query(async ({ ctx }) => {
        const { id, firstName, lastName, email } = ctx.user;
        return { id, firstName, lastName, email };
    }),

    logout: publicProcedure
    .meta({ openapi: {
        method: "POST",
        path: getPath("logout"),
        tags: TAGS,
    }})
    .input(logoutInput)
    .output(logoutOutput)
    .mutation(async ({ ctx }) => {
        const sessionToken = getAuthCookie(ctx);
        if (sessionToken) {
            await userService.revokeSessionToken(sessionToken);
        }
        clearAuthCookie(ctx);
        return { success: true as const };
    }),
})
