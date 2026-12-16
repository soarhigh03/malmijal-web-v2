import "server-only";

import type { User } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";

// Whether a Supabase user counts as signed in on the web. Anonymous users
// (the app's "try without an account" mode) count as signed out: the web only
// accepts real provider accounts.
export function isWebSignedInUser(user: User | null | undefined): user is User {
  return Boolean(user) && user?.is_anonymous !== true;
}

// The signed-in user for Server Components and Route Handlers, or null.
//
// Uses auth.getUser(), which checks the token with the Supabase Auth server
// rather than trusting the cookie contents. Returns null when there is no
// session, when the session is anonymous, or when the check fails.
export async function getUser(): Promise<User | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error) return null;
  return isWebSignedInUser(data.user) ? data.user : null;
}
