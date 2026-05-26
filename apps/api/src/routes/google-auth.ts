import { randomBytes, timingSafeEqual } from "node:crypto";
import { Router, type Response } from "express";
import {
  createGoogleAuthorizationUrl,
  exchangeGoogleAuthorizationCode,
  verifyGoogleIdToken,
} from "@repo/services/clients/google-oauth";
import { UnauthorizedError } from "@repo/services/errors";
import { userService } from "@repo/trpc/server/services";
import {
  clearAuthCookieValue,
  getDefaultCookieOptions,
  setAuthCookieValue,
} from "@repo/trpc/server/utils/cookies";
import { env } from "../env";

const GOOGLE_OAUTH_STATE_COOKIE_NAME = "zenform_google_oauth_state";
const GOOGLE_OAUTH_NEXT_COOKIE_NAME = "zenform_google_oauth_next";
const GOOGLE_OAUTH_COOKIE_MAX_AGE_MS = 10 * 60 * 1000;
const DEFAULT_AUTHENTICATED_PATH = "/dashboard";

export const googleAuthRouter = Router();

function getSingleQueryValue(value: unknown) {
  return typeof value === "string" ? value : undefined;
}

function getSafeRedirectPath(value: string | undefined, fallback = DEFAULT_AUTHENTICATED_PATH) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return fallback;
  }

  return value;
}

function getWebRedirectUrl(path: string) {
  return new URL(path, env.WEB_APP_URL).toString();
}

function getLoginErrorUrl() {
  return getWebRedirectUrl("/login?error=google");
}

function getOAuthCookieOptions() {
  return getDefaultCookieOptions({
    maxAge: GOOGLE_OAUTH_COOKIE_MAX_AGE_MS,
  });
}

function clearOAuthCookies(res: Response) {
  const clearOptions = getDefaultCookieOptions({ maxAge: undefined });
  res.clearCookie(GOOGLE_OAUTH_STATE_COOKIE_NAME, clearOptions);
  res.clearCookie(GOOGLE_OAUTH_NEXT_COOKIE_NAME, clearOptions);
}

function timingSafeStringEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);

  return left.length === right.length && timingSafeEqual(left, right);
}

googleAuthRouter.get("/start", (req, res) => {
  try {
    const nextPath = getSafeRedirectPath(getSingleQueryValue(req.query.next));
    const state = randomBytes(32).toString("base64url");
    const authorizationUrl = createGoogleAuthorizationUrl(state);

    res.cookie(GOOGLE_OAUTH_STATE_COOKIE_NAME, state, getOAuthCookieOptions());
    res.cookie(GOOGLE_OAUTH_NEXT_COOKIE_NAME, nextPath, getOAuthCookieOptions());
    return res.redirect(authorizationUrl);
  } catch {
    clearOAuthCookies(res);
    return res.redirect(getLoginErrorUrl());
  }
});

googleAuthRouter.get("/callback", async (req, res) => {
  try {
    const code = getSingleQueryValue(req.query.code);
    const state = getSingleQueryValue(req.query.state);
    const storedState = req.cookies?.[GOOGLE_OAUTH_STATE_COOKIE_NAME];

    if (!code || !state || !storedState || !timingSafeStringEqual(state, storedState)) {
      throw new UnauthorizedError("Invalid Google OAuth state");
    }

    const tokens = await exchangeGoogleAuthorizationCode(code);
    if (!tokens.id_token) {
      throw new UnauthorizedError("Missing Google identity token");
    }

    const payload = await verifyGoogleIdToken(tokens.id_token);
    if (!payload.sub || !payload.email || payload.email_verified !== true) {
      throw new UnauthorizedError("Google account email is not verified");
    }

    const { sessionToken } = await userService.signInWithGoogle({
      providerUserId: payload.sub,
      email: payload.email,
      emailVerified: payload.email_verified,
      firstName: payload.given_name,
      lastName: payload.family_name,
      profileImageUrl: payload.picture,
    });
    const nextPath = getSafeRedirectPath(req.cookies?.[GOOGLE_OAUTH_NEXT_COOKIE_NAME]);

    setAuthCookieValue(res, sessionToken);
    clearOAuthCookies(res);

    return res.redirect(getWebRedirectUrl(nextPath));
  } catch {
    clearAuthCookieValue(res);
    clearOAuthCookies(res);
    return res.redirect(getLoginErrorUrl());
  }
});
