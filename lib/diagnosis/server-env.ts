import "server-only";

// Server-only settings for the web diagnosis. None of these may ever be a
// NEXT_PUBLIC_ variable: the shared secret authenticates this web server to
// the backend, and the API URL is only called server-side.
//
// Each variable is read here and nowhere else.

/** Every /diagnosis page and /api/diagnosis route returns 404 unless this is "true". */
export function isDiagnosisPageEnabled(): boolean {
  return process.env.WEB_DIAGNOSIS_PAGE_ENABLED === "true";
}

export type BackendConfig = { apiUrl: string; sharedSecret: string };

/** Null when unset, so callers show "unavailable" rather than crash. */
export function getBackendConfig(): BackendConfig | null {
  const apiUrl = process.env.MALMIJAL_API_URL?.trim();
  const sharedSecret = process.env.WEB_DIAGNOSIS_SHARED_SECRET;
  if (!apiUrl || !sharedSecret) return null;
  return { apiUrl: apiUrl.replace(/\/+$/, ""), sharedSecret };
}
