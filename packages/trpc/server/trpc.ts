import { initTRPC, TRPCError } from "@trpc/server";
import { OpenApiMeta } from "trpc-to-openapi";
import { AppError } from "@repo/services/errors";

import { createContext } from "./context";
import { ERROR_CODE_MAP } from "./utils/error-code-map";
import { env } from "../env";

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

export const router = tRPCContext.router;
export const publicProcedure = tRPCContext.procedure.use(errorHandler);
