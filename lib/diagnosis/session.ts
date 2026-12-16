import "server-only";

import type { User } from "@supabase/supabase-js";
import { isWebSignedInUser } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type DiagnosisSession = { user: User; accessToken: string };

// The signed-in (non-anonymous) user and the access token to forward to the
// backend, or null.
//
// auth.getUser() checks the token with Supabase Auth first; only then is the
// cookie session's access token read. The token is passed to the backend as
// a Bearer header and is never logged or sent to the browser.
export async function getDiagnosisSession(): Promise<DiagnosisSession | null> {
  const supabase = await createSupabaseServerClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !isWebSignedInUser(userData.user)) return null;

  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  const accessToken = sessionData.session?.access_token;
  if (sessionError || !accessToken) return null;
  if (sessionData.session?.user.id !== userData.user.id) return null;

  return { user: userData.user, accessToken };
}
