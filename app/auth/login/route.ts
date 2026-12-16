import { NextResponse, type NextRequest } from "next/server";
import { isWebAuthProvider, providerScopes } from "@/lib/auth/providers";
import { safeNextPath } from "@/lib/auth/redirect";
import { createSupabaseServerClient } from "@/lib/supabase/server";

// GET /auth/login?provider=kakao|google&next=/some/path
//
// Starts the OAuth flow (PKCE). Supabase sends the user to the provider, back
// to Supabase's own callback, and then to our /auth/callback. That URL must be
// in Supabase Auth → URL Configuration → Redirect URLs for each origin
// (production, Vercel previews, localhost).
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const provider = searchParams.get("provider");

  if (!isWebAuthProvider(provider)) {
    return redirectToLogin(origin, "provider");
  }

  const next = safeNextPath(searchParams.get("next"));
  const callback = new URL("/auth/callback", origin);
  callback.searchParams.set("next", next);

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: callback.toString(),
      scopes: providerScopes(provider),
      // We redirect ourselves so the PKCE verifier cookie is set first.
      skipBrowserRedirect: true,
    },
  });

  if (error || !data.url) {
    return redirectToLogin(origin, "start");
  }

  return noStore(NextResponse.redirect(data.url, 303));
}

function redirectToLogin(origin: string, error: string) {
  const url = new URL("/login", origin);
  url.searchParams.set("error", error);
  return noStore(NextResponse.redirect(url, 303));
}

function noStore(response: NextResponse) {
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
