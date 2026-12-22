"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Ratelimit } from "@upstash/ratelimit";
import { authReady, checkPassword, getSession, passwordStamp } from "@/lib/auth";
import { hasRedis, redis } from "@/lib/store";

export async function login(_: string | null, form: FormData): Promise<string | null> {
  if (!authReady) return "L’accès n’est pas configuré. Voir le fichier README.";
  if (hasRedis) {
    const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "inconnue";
    const limiter = new Ratelimit({
      redis: redis(),
      limiter: Ratelimit.slidingWindow(8, "10 m"),
      prefix: "booklist:login",
    });
    if (!(await limiter.limit(ip)).success) return "Trop d’essais. Réessayez dans dix minutes.";
  }
  if (!checkPassword(String(form.get("password") ?? ""))) return "Ce mot de passe ne correspond pas.";
  const session = await getSession();
  session.stamp = passwordStamp();
  await session.save();
  redirect("/");
}

export async function logout() {
  if (authReady) (await getSession()).destroy();
  redirect("/");
}
