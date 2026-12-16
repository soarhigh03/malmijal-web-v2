import { COPY } from "@/lib/diagnosis/copy";

// "Continue in the app". /app picks the store by device (App Store, Play, or
// /download on desktop) and tags the campaign: src=web_diagnosis, medium=web.
export const APP_CTA_HREF = "/app?src=web_diagnosis&medium=web";

export function AppCta() {
  return (
    <a
      href={APP_CTA_HREF}
      className="block rounded-2xl bg-black px-5 py-4 text-white transition-opacity hover:opacity-90"
    >
      <span className="block text-base font-bold">{COPY.result.ctaTitle}</span>
      <span className="mt-1 block text-sm text-white/75">{COPY.result.ctaSub}</span>
    </a>
  );
}
