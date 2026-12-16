"use client";

import { createBrowserClient } from "@supabase/ssr";
import { getSupabasePublicEnv, supabaseCookieOptions } from "@/lib/supabase/env";

// Supabase client for Client Components. Not used by any UI yet; it is here for
// the web diagnosis feature, which will need it for uploads and live result
// updates. It shares the cookie session set by the server routes.
export function createSupabaseBrowserClient() {
  const { url, publishableKey } = getSupabasePublicEnv();
  return createBrowserClient(url, publishableKey, {
    cookieOptions: supabaseCookieOptions,
  });
}
