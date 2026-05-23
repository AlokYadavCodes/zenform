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
} from "./model";
import { userService, otpService } from "../../services";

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
        const { email } = await otpService.initiateSignup(input);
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
    .mutation(async ({ input }) => {
        const payload = await otpService.verifyOtp(input.email, input.otp);
        const { id } = await userService.createVerifiedUser(payload);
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
        const { email } = await otpService.resendOtp(input.email);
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
    .mutation(async ({input}) => {
        const { id } =  await userService.signInWithEmailAndPassword(input);
        return { id };
    })
})
