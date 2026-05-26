import { OAuth2Client, type TokenPayload } from "google-auth-library";
import { env } from "../env";
import { InternalServerError, UnauthorizedError } from "../errors";

const GOOGLE_OAUTH_SCOPES = ["openid", "email", "profile"];

export const googleOAuth2Client = new OAuth2Client({
  clientId: env.GOOGLE_OAUTH_CLIENT_ID,
  clientSecret: env.GOOGLE_OAUTH_CLIENT_SECRET,
  redirectUri: env.GOOGLE_OAUTH_REDIRECT_URI,
});

export function getGoogleOAuthConfig() {
  const clientId = env.GOOGLE_OAUTH_CLIENT_ID;
  const clientSecret = env.GOOGLE_OAUTH_CLIENT_SECRET;
  const redirectUri = env.GOOGLE_OAUTH_REDIRECT_URI;

  if (!clientId || !clientSecret || !redirectUri) {
    throw new InternalServerError("Google OAuth is not configured");
  }

  return { clientId, clientSecret, redirectUri };
}

export function createGoogleAuthorizationUrl(state: string) {
  getGoogleOAuthConfig();

  return googleOAuth2Client.generateAuthUrl({
    access_type: "online",
    include_granted_scopes: true,
    scope: GOOGLE_OAUTH_SCOPES,
    state,
  });
}

export async function exchangeGoogleAuthorizationCode(code: string) {
  getGoogleOAuthConfig();

  const { tokens } = await googleOAuth2Client.getToken({ code });
  return tokens;
}

export async function verifyGoogleIdToken(idToken: string): Promise<TokenPayload> {
  const { clientId } = getGoogleOAuthConfig();
  const ticket = await googleOAuth2Client.verifyIdToken({
    idToken,
    audience: clientId,
  });
  const payload = ticket.getPayload();

  if (!payload) {
    throw new UnauthorizedError("Invalid Google identity token");
  }

  return payload;
}
