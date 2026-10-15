import { decode, encode, type JWT } from "next-auth/jwt";

const MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

/**
 * Misma sal que la cookie `authjs.session-token`: el cifrado depende de
 * AUTH_SECRET y de ese nombre. En https lleva el prefijo __Secure-.
 */
export function accessTokenSalt() {
  const raw = process.env.AUTH_URL ?? process.env.NEXTAUTH_URL ?? "";
  let secure = false;
  try {
    secure = new URL(raw).protocol === "https:";
  } catch {
    secure = false;
  }
  return secure ? "__Secure-authjs.session-token" : "authjs.session-token";
}

function authSecret() {
  const value = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET;
  if (!value) {
    throw new Error("AUTH_SECRET missing");
  }
  return value;
}

export function readBearerToken(header: string | null) {
  if (!header) return null;
  const space = header.indexOf(" ");
  if (space <= 0) return null;
  const scheme = header.slice(0, space);
  const value = header.slice(space + 1).trim();
  if (scheme !== "Bearer" || !value) return null;
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}

export async function encodeAccessToken(token: JWT, maxAge = MAX_AGE_SECONDS) {
  return encode({
    token,
    secret: authSecret(),
    salt: accessTokenSalt(),
    maxAge,
  });
}

export async function decodeAccessToken(token: string) {
  try {
    return await decode({
      token,
      secret: authSecret(),
      salt: accessTokenSalt(),
    });
  } catch {
    return null;
  }
}
