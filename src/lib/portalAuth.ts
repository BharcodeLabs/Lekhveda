import { cookies } from "next/headers";
import {
  signPortalToken,
  verifyPortalToken,
  PORTAL_COOKIE_NAME,
  PORTAL_SESSION_MAX_AGE_SECONDS,
  type PortalSessionPayload,
} from "@/lib/portalJwt";

export async function createPortalSession(payload: PortalSessionPayload) {
  const token = await signPortalToken(payload);
  cookies().set(PORTAL_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: PORTAL_SESSION_MAX_AGE_SECONDS,
  });
}

export async function destroyPortalSession() {
  cookies().delete(PORTAL_COOKIE_NAME);
}

export async function getPortalSession(): Promise<PortalSessionPayload | null> {
  const token = cookies().get(PORTAL_COOKIE_NAME)?.value;
  return verifyPortalToken(token);
}

export { PORTAL_COOKIE_NAME };
export type { PortalSessionPayload };
