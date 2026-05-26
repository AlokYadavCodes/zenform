import { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import { setCookieFactory, getCookieFactory, clearCookieFactory } from "./utils/cookies";
import type { AuthenticatedUser } from "@repo/services/user";

export interface TRPCContext {
    setCookie: ReturnType<typeof setCookieFactory>;
    getCookie: ReturnType<typeof getCookieFactory>;
    clearCookie: ReturnType<typeof clearCookieFactory>;
    user?: AuthenticatedUser;
}
export async function createContext({
    req, res
}: CreateExpressContextOptions): Promise<TRPCContext> {
    const ctx: TRPCContext = {
        setCookie: setCookieFactory(res),
        getCookie: getCookieFactory(req),
        clearCookie: clearCookieFactory(res),
    }
    return ctx;
}
export type Context = Awaited<ReturnType<typeof createContext>>;
