// Where to send the user after sign-in. Only same-site relative paths are
// allowed, so a crafted ?next= can't send someone to another site.
export const DEFAULT_AFTER_SIGN_IN = "/login";

export function safeNextPath(value: string | null | undefined): string {
  if (!value || !value.startsWith("/")) return DEFAULT_AFTER_SIGN_IN;
  // "//evil.com" and "/\evil.com" are protocol-relative in browsers.
  if (value.startsWith("//") || value.startsWith("/\\")) return DEFAULT_AFTER_SIGN_IN;
  if (/[\u0000-\u001f]/.test(value)) return DEFAULT_AFTER_SIGN_IN;
  return value;
}
