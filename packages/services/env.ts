import { z } from "zod";

const envSchema = z.object({
  SMTP_HOST: z.string().describe("SMTP server host"),
  SMTP_PORT: z.coerce.number().describe("SMTP server port"),
  SMTP_USER: z.string().describe("SMTP auth username"),
  SMTP_PASS: z.string().describe("SMTP auth password"),
  SMTP_FROM: z.string().describe("Default from email address"),

  JWT_SECRET: z.string().describe("JWT secret key"),
  OTP_SECRET: z.string().min(32).describe("Secret key used to hash OTP codes"),
  GOOGLE_OAUTH_CLIENT_ID: z.string().optional().describe("Google OAuth client id"),
  GOOGLE_OAUTH_CLIENT_SECRET: z.string().optional().describe("Google OAuth client secret"),
  GOOGLE_OAUTH_REDIRECT_URI: z.string().optional().describe("Google OAuth redirect URI"),

});

function createEnv(env: NodeJS.ProcessEnv) {
  const safeParseResult = envSchema.safeParse(env);
  if (!safeParseResult.success) throw new Error(safeParseResult.error.message);
  return safeParseResult.data;
}

export const env = createEnv(process.env);
