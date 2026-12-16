import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/auth/redirect";
import { isWebSignedInUser } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

// GET /auth/callback?code=…&next=/some/path
//
// Supabase redirects here after the provider. Exchanges the PKCE code for a
// session cookie. An anonymous session is never accepted on the web: it is
// signed out locally and treated as a failed sign-in.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;

  // The provider or Supabase reports a failure (e.g. the user cancelled).
  if (searchParams.get("error")) {
    return redirectToLogin(origin, "oauth");
  }

  const code = searchParams.get("code");
  if (!code) {
    return redirectToLogin(origin, "missing_code");
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return redirectToLogin(origin, "exchange");
  }

  if (!isWebSignedInUser(data.user)) {
    // Local scope: drop only this browser's session, never the user's app sessions.
    await supabase.auth.signOut({ scope: "local" });
    return redirectToLogin(origin, "anonymous");
  }

  const next = safeNextPath(searchParams.get("next"));
  return noStore(NextResponse.redirect(new URL(next, origin), 303));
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
