import { publicProcedure, router } from "../../trpc";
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
} from "./model";
import { userService } from "../../services";
import { getAuthCookie, setAuthCookie } from "../../utils/cookies";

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
        const { id, token } = await userService.completeRegistration(input);
        setAuthCookie(ctx, token);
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
    .mutation(async ({ input, ctx }) => {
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
        const { id, token } =  await userService.signInWithEmailAndPassword(input);
        setAuthCookie(ctx, token);
        return { id };
    }),

    getLoggedInUserInfo: publicProcedure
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
        const authToken = getAuthCookie(ctx);
        if (!authToken) {
            throw new Error("Not authenticated");
        }
        
        const { id, firstName, lastName, email } = await userService.verifyAndDecodeAuthToken(authToken);
        return { id, firstName, lastName, email };
    })
})
