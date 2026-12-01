import crypto from "crypto";
import type { Permissions } from "@/lib/permissions";

export type MobileRole = "OWNER" | "ADMIN" | "STAFF";

export interface MobileTokenPayload {
  sub: string;
  role: MobileRole;
  storeId: string | null;
  staffId: string | null;
  staffPermissions: Permissions | null;
  impersonatingStoreId?: string | null;
  tokenType: "access" | "refresh";
  iat: number;
  exp: number;
}

const ACCESS_TTL_SECONDS = 60 * 60; // 1 hour
const REFRESH_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

function getSecret(): string {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) {
    throw new Error("NEXTAUTH_SECRET environment variable is required");
  }
  return secret;
}

function base64UrlEncode(input: Buffer | string): string {
  const buf = typeof input === "string" ? Buffer.from(input, "utf8") : input;
  return buf.toString("base64url");
}

function base64UrlDecode(input: string): string {
  return Buffer.from(input, "base64url").toString("utf8");
}

function signHmac(data: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(data).digest("base64url");
}

export function signMobileToken(
  claims: Omit<MobileTokenPayload, "iat" | "exp" | "tokenType">,
  tokenType: "access" | "refresh"
): string {
  const now = Math.floor(Date.now() / 1000);
  const ttl = tokenType === "access" ? ACCESS_TTL_SECONDS : REFRESH_TTL_SECONDS;

  const header = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload: MobileTokenPayload = {
    ...claims,
    tokenType,
    iat: now,
    exp: now + ttl,
  };
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const signingInput = `${header}.${encodedPayload}`;
  const signature = signHmac(signingInput, getSecret());

  return `${signingInput}.${signature}`;
}

export function issueMobileTokenPair(
  claims: Omit<MobileTokenPayload, "iat" | "exp" | "tokenType">
) {
  return {
    accessToken: signMobileToken(claims, "access"),
    refreshToken: signMobileToken(claims, "refresh"),
    expiresIn: ACCESS_TTL_SECONDS,
  };
}

export function verifyMobileToken(
  token: string,
  expectedType: "access" | "refresh" = "access"
): MobileTokenPayload | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;

    const [encodedHeader, encodedPayload, providedSig] = parts;
    const signingInput = `${encodedHeader}.${encodedPayload}`;
    const expectedSig = signHmac(signingInput, getSecret());

    const providedBuf = Buffer.from(providedSig, "utf8");
    const expectedBuf = Buffer.from(expectedSig, "utf8");
    if (
      providedBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(providedBuf, expectedBuf)
    ) {
      return null;
    }

    const payload = JSON.parse(base64UrlDecode(encodedPayload)) as MobileTokenPayload;
    if (payload.tokenType !== expectedType) return null;

    const now = Math.floor(Date.now() / 1000);
    if (typeof payload.exp !== "number" || payload.exp <= now) return null;

    return payload;
  } catch {
    return null;
  }
}
