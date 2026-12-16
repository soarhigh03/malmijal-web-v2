"use client";

import { COPY } from "@/lib/diagnosis/copy";
import { kakaoOpenExternalUrl, type InAppBrowser } from "@/lib/diagnosis/in-app";

// Non-blocking notice for Instagram / KakaoTalk in-app browsers (detected
// from the user agent on the server). KakaoTalk gets a button that reopens the
// current URL in the system browser; Instagram has no such scheme.
export function InAppBanner({ browser }: { browser: InAppBrowser }) {
  return (
    <div role="note" className="mb-6 rounded-2xl bg-[#FFF4E5] px-4 py-3 text-sm text-[#5A3B00]">
      <p>{COPY.inApp.banner}</p>
      {browser === "kakaotalk" ? (
        <button
          type="button"
          onClick={() => {
            window.location.href = kakaoOpenExternalUrl(window.location.href);
          }}
          className="mt-2 rounded-full bg-[#5A3B00] px-4 py-2 text-sm font-semibold text-white"
        >
          {COPY.inApp.kakaoButton}
        </button>
      ) : null}
    </div>
  );
}
