import { CookieOptions, Response, Request } from "express";
import { AUTH_COOKIE_NAME } from "../../client/auth";
import { env } from "../../env";
import { AUTH_SESSION_MAX_AGE_MS } from "@repo/services/user";
import type { TRPCContext } from "../context";

export const AUTH_COOKIE_MAX_AGE_MS = AUTH_SESSION_MAX_AGE_MS;

const defaultCookieOption: CookieOptions = {
    path: "/",
    httpOnly: true,
    secure: env.NODE_ENV === "development" ? false : true,
    sameSite: "lax",
    maxAge: AUTH_COOKIE_MAX_AGE_MS,
}

export function getDefaultCookieOptions(options?: CookieOptions): CookieOptions {
    return {
        ...defaultCookieOption,
        ...options,
    };
}

export function setCookieFactory(res: Response){
    return function setCookie(
        name: string,
        value: string,
        options: CookieOptions = defaultCookieOption
    ){
        res.cookie(name, value, options);
    }
}

export function getCookieFactory(req: Request){
    return function getCookie(name: string) {
        return req.cookies?.[name];
    }
}

export function clearCookieFactory(res: Response){
    return function clearCookie(name: string) {
        res.clearCookie(name, getDefaultCookieOptions({ maxAge: undefined }));
    }
}

export function setAuthCookieValue(res: Response, sessionToken: string) {
    res.cookie(AUTH_COOKIE_NAME, sessionToken, defaultCookieOption);
}

export function clearAuthCookieValue(res: Response) {
    res.clearCookie(AUTH_COOKIE_NAME, getDefaultCookieOptions({ maxAge: undefined }));
}

export function setAuthCookie(ctx: TRPCContext, sessionToken: string) {
    ctx.setCookie(AUTH_COOKIE_NAME, sessionToken);
}

export function getAuthCookie(ctx: TRPCContext): string | undefined {
    return ctx.getCookie(AUTH_COOKIE_NAME);
}

export function clearAuthCookie(ctx: TRPCContext) {
    ctx.clearCookie(AUTH_COOKIE_NAME);
}
