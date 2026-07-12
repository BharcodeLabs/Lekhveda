import { SignJWT, jwtVerify } from "jose";

// Edge-safe (no next/headers) so this is importable from middleware.ts.
// Deliberately separate from src/lib/jwt.ts (the admin session) - the
// admin console and the tenant portal are two different login systems
// with two different cookies, so an admin session can never be mistaken
// for a business-user session or vice versa.

export const PORTAL_COOKIE_NAME = "lekhveda_portal_session";
export const PORTAL_SESSION_DURATION = "12h";
export const PORTAL_SESSION_MAX_AGE_SECONDS = 60 * 60 * 12;

export type PortalSessionPayload = {
  userId: string;
  businessId: string;
  name: string;
  role: "owner" | "field_employee" | "store_employee";
};

function getSecretKey() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not set.");
  }
  // Distinct sub-purpose salt so a leaked admin token can't be replayed
  // as a portal token even though they share the same base secret.
  return new TextEncoder().encode(`${secret}:portal`);
}

export async function signPortalToken(payload: PortalSessionPayload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(PORTAL_SESSION_DURATION)
    .sign(getSecretKey());
}

export async function verifyPortalToken(
  token: string | undefined
): Promise<PortalSessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    return payload as unknown as PortalSessionPayload;
  } catch {
    return null;
  }
}
