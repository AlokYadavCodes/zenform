import { z } from "zod";

export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production"]).default("development"),
});

const createEnv = (env: NodeJS.ProcessEnv) => {
    const safeParseResult = envSchema.safeParse(env);

    if (!safeParseResult.success) {
        throw new Error("Invalid environment variables");
    }
    return safeParseResult.data;
}

export const env = createEnv(process.env);
