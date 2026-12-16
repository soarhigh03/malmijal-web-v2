import type { Provider } from "@supabase/supabase-js";

// OAuth providers the web accepts. Each one signs in to the same Supabase
// project as the mobile app, so the same provider account lands on the same
// user.
//
// To add a provider, add one entry here. Apple also needs an Apple Services ID
// set up in Supabase first (the app's native Apple sign-in uses the bundle ID).
export const WEB_AUTH_PROVIDERS = {
  // Same scope as the app (lib/services/auth_service.dart in malmijal-app),
  // so web and app ask for the same Kakao consent.
  kakao: { label: "카카오", scopes: "profile_nickname" },
  google: { label: "Google" },
} as const satisfies Partial<Record<Provider, { label: string; scopes?: string }>>;

export type WebAuthProvider = keyof typeof WEB_AUTH_PROVIDERS;

export function isWebAuthProvider(value: unknown): value is WebAuthProvider {
  return typeof value === "string" && Object.hasOwn(WEB_AUTH_PROVIDERS, value);
}

export function providerScopes(provider: WebAuthProvider): string | undefined {
  const config: { label: string; scopes?: string } = WEB_AUTH_PROVIDERS[provider];
  return config.scopes;
}
