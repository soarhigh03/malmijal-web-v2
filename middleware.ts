import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabasePublicEnv, supabaseCookieOptions } from "@/lib/supabase/env";

// Refreshes the Supabase session cookie on auth and signed-in routes only.
//
// The matcher is limited to /login, /auth/* and the web diagnosis (page and
// API), so marketing pages, the blog and legal pages never run this and stay
// statically rendered and cached. It only refreshes the session; access and
// the WEB_DIAGNOSIS_PAGE_ENABLED flag are checked by the routes themselves.
export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  const { url, publishableKey } = getSupabasePublicEnv();
  const supabase = createServerClient(url, publishableKey, {
    cookieOptions: supabaseCookieOptions,
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        // Cache-control headers from @supabase/ssr keep a response that sets
        // auth cookies out of shared caches (Vercel, Cloudflare).
        for (const [key, value] of Object.entries(headers)) {
          response.headers.set(key, value);
        }
      },
    },
  });

  // Do not put code between client creation and getUser(): getUser() is what
  // triggers the token refresh and cookie write.
  await supabase.auth.getUser();

  return response;
}

export const config = {
  matcher: [
    "/login",
    "/auth/:path*",
    "/diagnosis",
    "/diagnosis/:path*",
    "/api/diagnosis/:path*",
  ],
};
