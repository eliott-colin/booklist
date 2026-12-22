import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { getIronSession } from "iron-session";

const password = process.env.APP_PASSWORD ?? "";
const secret = process.env.SESSION_SECRET ?? "";

export const authReady = password.length >= 8 && secret.length >= 32;

const digest = (value: string) => createHash("sha256").update(value).digest();
export const checkPassword = (value: string) => authReady && timingSafeEqual(digest(value), digest(password));

// Lie la session au mot de passe : le changer déconnecte tous les appareils.
export const passwordStamp = () => createHmac("sha256", secret).update(password).digest("hex");

export async function getSession() {
  return getIronSession<{ stamp: string }>(await cookies(), {
    password: secret,
    cookieName: "booklist",
    ttl: 60 * 60 * 24 * 90,
    cookieOptions: { secure: process.env.NODE_ENV === "production", sameSite: "lax", httpOnly: true },
  });
}

export async function isAuthed(): Promise<boolean> {
  if (!authReady) return false;
  return (await getSession()).stamp === passwordStamp();
}
