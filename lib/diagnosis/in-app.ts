// In-app browser detection for the web diagnosis banner.
//
// User-agent patterns (case-insensitive):
//   KakaoTalk: "KAKAOTALK"   (e.g. "... KAKAOTALK 10.8.5")
//   Instagram: "Instagram"   (e.g. "... Instagram 350.0.0.0.0 ...")
// Google sign-in is blocked in embedded webviews, and microphone access is
// unreliable there, so these users are told to switch browsers.
//
// Pure module: unit tested with node --test.

export type InAppBrowser = "kakaotalk" | "instagram";

export function detectInAppBrowser(userAgent: string | null | undefined): InAppBrowser | null {
  if (!userAgent) return null;
  if (/KAKAOTALK/i.test(userAgent)) return "kakaotalk";
  if (/Instagram/i.test(userAgent)) return "instagram";
  return null;
}

/** KakaoTalk's scheme for opening a URL in the system browser. */
export function kakaoOpenExternalUrl(currentUrl: string): string {
  return `kakaotalk://web/openExternal?url=${encodeURIComponent(currentUrl)}`;
}
