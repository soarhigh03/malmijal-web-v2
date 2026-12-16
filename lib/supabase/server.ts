import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabasePublicEnv, supabaseCookieOptions } from "@/lib/supabase/env";

// Supabase client for Server Components, Server Actions and Route Handlers.
//
// It reads and writes the auth cookies through next/headers. A Server
// Component cannot set cookies, so writes are ignored there. The middleware
// (middleware.ts) refreshes the session on /login and /auth/* instead.
export async function createSupabaseServerClient() {
  const { url, publishableKey } = getSupabasePublicEnv();
  const cookieStore = await cookies();

  return createServerClient(url, publishableKey, {
    cookieOptions: supabaseCookieOptions,
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Called from a Server Component: cookies are read-only there.
        }
      },
    },
  });
}
