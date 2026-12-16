import Link from "next/link";
import type { ReactNode } from "react";
import { COPY } from "@/lib/diagnosis/copy";

// Small shared pieces for the diagnosis pages. No hooks, so they work in
// both server and client components.

export const LOGIN_HREF = "/login?next=/diagnosis";

export function Message({ children }: { children: ReactNode }) {
  return (
    <div role="status" className="rounded-2xl bg-white/80 px-5 py-4 text-[15px] leading-relaxed text-[#171719]">
      {children}
    </div>
  );
}

export function PrimaryButton({
  children,
  onClick,
  href,
}: {
  children: ReactNode;
  onClick?: () => void;
  href?: string;
}) {
  const className =
    "block w-full rounded-full bg-[#171719] px-5 py-3.5 text-center text-base font-bold text-white transition-opacity hover:opacity-90";
  if (href) {
    return (
      <Link href={href} className={className} prefetch={false}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} className={className}>
      {children}
    </button>
  );
}

export function Notes({ withMic = true }: { withMic?: boolean }) {
  return (
    <div className="space-y-2 text-[13px] leading-relaxed text-[#676A77]">
      {withMic ? <p>{COPY.page.micNote}</p> : null}
      <p>
        {COPY.page.audioNoteBefore}
        <Link href="/privacy" className="underline">
          {COPY.page.audioNoteLink}
        </Link>
        {COPY.page.audioNoteAfter}
      </p>
    </div>
  );
}

export function FreeNote() {
  return (
    <p className="inline-block rounded-full bg-white/80 px-3 py-1 text-[13px] font-semibold text-[#171719]">
      {COPY.page.freeNote}
    </p>
  );
}

export function LoggedOutIntro() {
  return (
    <div className="space-y-6">
      <FreeNote />
      <PrimaryButton href={LOGIN_HREF}>{COPY.page.loggedOutButton}</PrimaryButton>
      <p className="text-[13px] leading-relaxed text-[#676A77]">{COPY.page.appleNote}</p>
      <Notes />
    </div>
  );
}
