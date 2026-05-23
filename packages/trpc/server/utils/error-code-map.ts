import { TRPCError } from "@trpc/server";

export const ERROR_CODE_MAP: Record<string, TRPCError["code"]> = {
    CONFLICT: "CONFLICT",
    UNAUTHORIZED: "UNAUTHORIZED",
    NOT_FOUND: "NOT_FOUND",
    BAD_REQUEST: "BAD_REQUEST",
    FORBIDDEN: "FORBIDDEN",
};
