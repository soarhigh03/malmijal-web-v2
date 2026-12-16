import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabasePublicEnv, supabaseCookieOptions } from "@/lib/supabase/env";

// Refreshes the Supabase session cookie on auth routes only.
//
// The matcher is limited to /login and /auth/*, so marketing pages, the blog
// and legal pages never run this and stay statically rendered and cached. Add
// future signed-in routes (e.g. the web diagnosis) to the matcher.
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
  matcher: ["/login", "/auth/:path*"],
};
