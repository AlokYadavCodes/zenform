import { CookieOptions, Response, Request } from "express";
import { env } from "../../env";
import { TRPCContext } from "../context";

const ONE_MINUTE = 60 * 1000; // milliseconds
const ONE_HOUR = 60 * ONE_MINUTE;
const ONE_DAY = 24 * ONE_HOUR;
const ONE_WEEK = 7 * ONE_DAY;
const ONE_MONTH = 30 * ONE_DAY;
const ONE_YEAR = 365 * ONE_DAY;


const defaultCookieOption: CookieOptions = {
    path: "/",
    httpOnly: true,
    secure: env.NODE_ENV === "development" ? false : true,
    sameSite: "lax",
    maxAge: ONE_YEAR,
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
        res.clearCookie(name);
    }
}

// Authentication cookies
const AUTH_COOKIE_NAME = "zenform_auth_token";

export function setAuthCookie(ctx: TRPCContext, accessToken: string) {
    ctx.setCookie(AUTH_COOKIE_NAME, accessToken);
}

export function getAuthCookie(ctx: TRPCContext): string | undefined {
    return ctx.getCookie(AUTH_COOKIE_NAME);
}

export function clearAuthCookie(ctx: TRPCContext) {
    ctx.clearCookie(AUTH_COOKIE_NAME);
}
