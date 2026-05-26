import { initTRPC, TRPCError } from "@trpc/server";
import { OpenApiMeta } from "trpc-to-openapi";
import { AppError } from "@repo/services/errors";

import { createContext } from "./context";
import { ERROR_CODE_MAP } from "./utils/error-code-map";
import { env } from "../env";
import { getAuthCookie, setAuthCookie } from "./utils/cookies";
import { userService } from "./services";

export const tRPCContext = initTRPC
  .meta<OpenApiMeta>()
  .context<typeof createContext>()
  .create({
    errorFormatter: ({ shape, error }) => {
      return {
        ...shape,
        data: {
          ...shape.data,
          stack: env.NODE_ENV === "development" ? error.stack : null,
        },
      }
    },
  });

const errorHandler = tRPCContext.middleware(async ({ next }) => {
  const result = await next();
  
  if (!result.ok) {
    const error = result.error;

    if(error.cause instanceof AppError){
      const code = ERROR_CODE_MAP[error.cause.code] ?? "INTERNAL_SERVER_ERROR";
      throw new TRPCError({
        code: code,
        message: error.cause.message,
      });

    } else {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Internal server error",
      });
    }
  }

  return result;
});

const authHandler = tRPCContext.middleware(async ({ ctx, next }) => {
  const sessionToken = getAuthCookie(ctx);
  if (!sessionToken) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Not authenticated",
    });
  }

  const { user, refreshed } = await userService.validateSessionToken(sessionToken);
  if (refreshed) {
    setAuthCookie(ctx, sessionToken);
  }

  return next({
    ctx: {
      ...ctx,
      user,
    },
  });
});

export const router = tRPCContext.router;
export const publicProcedure = tRPCContext.procedure.use(errorHandler);
export const protectedProcedure = publicProcedure.use(authHandler);
