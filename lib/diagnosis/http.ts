import "server-only";

// Response helpers for the /api/diagnosis route handlers.

const HEADERS = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
} as const;

export function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: HEADERS });
}

/** Plain 404, the same whether the flag is off or the route doesn't exist. */
export function notFound(): Response {
  return new Response(null, { status: 404, headers: HEADERS });
}

/**
 * The end user's IP for the backend's per-IP limit. Vercel sets x-real-ip and
 * puts the client first in x-forwarded-for. Only `next dev` falls back to
 * loopback; in production a missing IP means "unavailable".
 */
export function clientIp(headers: Headers): string | null {
  const real = headers.get("x-real-ip")?.trim();
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = real || forwarded;
  if (ip && ip.length <= 64) return ip;
  return process.env.NODE_ENV === "production" ? null : "127.0.0.1";
}
