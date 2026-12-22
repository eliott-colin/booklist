import { NextResponse, type NextRequest } from "next/server";

// Pose une CSP avec nonce. L'authentification est vérifiée dans la page et dans chaque route.
export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const dev = process.env.NODE_ENV === "development";
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    // Les tranches de livres utilisent des attributs style (couleur, épaisseur).
    "style-src 'self' 'unsafe-inline'",
    // Open Library redirige ses couvertures vers archive.org.
    "img-src 'self' data: https://covers.openlibrary.org https://archive.org https://*.archive.org",
    `connect-src 'self' https://openlibrary.org${dev ? " ws:" : ""}`,
    "font-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");

  const headers = new Headers(request.headers);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", csp);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|icon|apple-icon|manifest.webmanifest).*)"],
};
