// Where to send the user after sign-in. Only same-site relative paths are
// allowed, so a crafted ?next= can't send someone to another site.
export const DEFAULT_AFTER_SIGN_IN = "/login";

// A next path is accepted only if it starts with "/" but not "//", and has no
// backslash, control character or scheme (a ":" before the query or hash).
// Anything else is ignored. Every place that reads ?next= uses this check.
export function isSafeNextPath(value: string | null | undefined): value is string {
  if (!value || !value.startsWith("/")) return false;
  // "//evil.com" is protocol-relative in browsers.
  if (value.startsWith("//")) return false;
  // Browsers treat "\" like "/", so "/\evil.com" is protocol-relative too.
  if (value.includes("\\")) return false;
  if (/[\u0000-\u001f\u007f]/.test(value)) return false;
  const path = value.split(/[?#]/, 1)[0];
  if (path.includes(":")) return false;
  return true;
}

export function safeNextPath(value: string | null | undefined): string {
  return isSafeNextPath(value) ? value : DEFAULT_AFTER_SIGN_IN;
}
