// Public Supabase settings shared with the mobile app's project.
//
// Only the project URL and the publishable (sb_publishable_…) key belong here.
// Both are safe to ship to the browser. The service role key must never be read
// by auth code or exposed through a NEXT_PUBLIC_* variable.
//
// The variables are referenced literally so Next.js can inline them into the
// browser bundle.

export type SupabasePublicEnv = {
  url: string;
  publishableKey: string;
};

export function getSupabasePublicEnv(): SupabasePublicEnv {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !publishableKey) {
    throw new Error(
      "Supabase auth is not configured: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    );
  }
  return { url, publishableKey };
}

// Auth cookies are Secure in production builds (Vercel and Cloudflare serve
// HTTPS only). @supabase/ssr merges this with its defaults (path "/",
// SameSite=Lax). `next dev` over plain http keeps them non-Secure.
export const supabaseCookieOptions = {
  secure: process.env.NODE_ENV === "production",
};
