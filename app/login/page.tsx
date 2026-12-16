import type { Metadata } from "next";
import { WEB_AUTH_PROVIDERS, type WebAuthProvider } from "@/lib/auth/providers";
import { isSafeNextPath } from "@/lib/auth/redirect";
import { getUser } from "@/lib/auth/session";

// Minimal, unstyled sign-in test page. Not linked from anywhere, not in the
// sitemap, and not indexed. It exists to test the OAuth flow until the web
// diagnosis feature adds real UI.

export const metadata: Metadata = {
  title: "로그인",
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
  alternates: { canonical: null },
};

export const dynamic = "force-dynamic";

const ERROR_MESSAGES: Record<string, string> = {
  provider: "Unknown sign-in provider.",
  start: "Could not start sign-in.",
  oauth: "Sign-in was cancelled or failed at the provider.",
  missing_code: "Sign-in callback had no code.",
  exchange: "Could not complete sign-in.",
  anonymous: "Anonymous accounts can't sign in on the web.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[]; next?: string | string[] }>;
}) {
  const { error, next } = await searchParams;
  const errorKey = typeof error === "string" ? error : undefined;
  // Passed on to /auth/login only if it is a safe same-site path; otherwise ignored.
  const nextQuery =
    typeof next === "string" && isSafeNextPath(next) ? `&next=${encodeURIComponent(next)}` : "";
  const user = await getUser();
  const providers = Object.keys(WEB_AUTH_PROVIDERS) as WebAuthProvider[];

  return (
    <main>
      <h1>Sign in (test)</h1>

      {errorKey ? <p role="alert">{ERROR_MESSAGES[errorKey] ?? "Sign-in failed."}</p> : null}

      {user ? (
        <>
          <p>Signed in.</p>
          <p>User ID: {user.id}</p>
          <p>Provider: {user.app_metadata.provider ?? "unknown"}</p>
          <form action="/auth/signout" method="post">
            <button type="submit">Sign out</button>
          </form>
        </>
      ) : (
        <ul>
          {providers.map((provider) => (
            <li key={provider}>
              <a href={`/auth/login?provider=${provider}${nextQuery}`}>
                Continue with {WEB_AUTH_PROVIDERS[provider].label}
              </a>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
