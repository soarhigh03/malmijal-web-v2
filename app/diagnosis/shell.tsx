import type { ReactNode } from "react";
import { headers } from "next/headers";
import { COPY } from "@/lib/diagnosis/copy";
import { detectInAppBrowser } from "@/lib/diagnosis/in-app";
import { InAppBanner } from "./in-app-banner";

// Page frame for /diagnosis and /diagnosis/[id]: in-app browser banner,
// title, optional description, content.
export async function DiagnosisShell({
  children,
  showDescription = false,
}: {
  children: ReactNode;
  showDescription?: boolean;
}) {
  const inApp = detectInAppBrowser((await headers()).get("user-agent"));

  return (
    <main className="min-h-screen bg-gradient-to-b from-[#EEF3FF] to-[#F8F8FA] px-5 py-10">
      <div className="mx-auto w-full max-w-md">
        {inApp ? <InAppBanner browser={inApp} /> : null}
        <h1 className="text-2xl font-extrabold text-[#171719]">{COPY.page.title}</h1>
        {showDescription ? (
          <p className="mt-3 text-[15px] leading-relaxed text-[#545454]">{COPY.page.description}</p>
        ) : null}
        <div className="mt-8">{children}</div>
      </div>
    </main>
  );
}
