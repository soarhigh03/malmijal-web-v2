import { notFound, redirect } from "next/navigation";
import { fetchEligibility } from "@/lib/diagnosis/backend";
import { isDiagnosisPageEnabled } from "@/lib/diagnosis/server-env";
import { getDiagnosisSession } from "@/lib/diagnosis/session";
import { DiagnosisFlow, type FlowInitial } from "./diagnosis-flow";
import { diagnosisMetadata } from "./metadata";
import { DiagnosisShell } from "./shell";
import { LoggedOutIntro } from "./ui";

// /diagnosis — web interview diagnosis. 404 unless WEB_DIAGNOSIS_PAGE_ENABLED
// is "true". Signed out (or anonymous): intro with a sign-in button. Signed in:
// the backend's eligibility decides the first screen.

export const metadata = diagnosisMetadata;
export const dynamic = "force-dynamic";

export default async function DiagnosisPage() {
  if (!isDiagnosisPageEnabled()) notFound();

  const session = await getDiagnosisSession();
  if (!session) {
    return (
      <DiagnosisShell showDescription>
        <LoggedOutIntro />
      </DiagnosisShell>
    );
  }

  const eligibility = await fetchEligibility(session.accessToken);

  // An analysis is already running: resume it on its own URL.
  if (eligibility.kind === "blocked" && eligibility.state === "in_progress" && eligibility.resultId) {
    redirect(`/diagnosis/${eligibility.resultId}?from=in_progress`);
  }

  if (eligibility.kind === "blocked" && eligibility.state === "logged_out") {
    return (
      <DiagnosisShell showDescription>
        <LoggedOutIntro />
      </DiagnosisShell>
    );
  }

  const initial: FlowInitial =
    eligibility.kind === "eligible"
      ? { kind: "intro" }
      : { kind: "message", state: eligibility.state, resultId: eligibility.resultId };

  return (
    <DiagnosisShell showDescription>
      <DiagnosisFlow initial={initial} />
    </DiagnosisShell>
  );
}
