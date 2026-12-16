import { notFound, redirect } from "next/navigation";
import { fetchResult } from "@/lib/diagnosis/backend";
import { buildResultView } from "@/lib/diagnosis/result-view";
import { isDiagnosisPageEnabled } from "@/lib/diagnosis/server-env";
import { getDiagnosisSession } from "@/lib/diagnosis/session";
import { isResultId, mapFailure } from "@/lib/diagnosis/states";
import { AppCta } from "../app-cta";
import { StateMessage } from "../diagnosis-flow";
import { diagnosisMetadata } from "../metadata";
import { ResultView } from "../result-view";
import { DiagnosisShell } from "../shell";
import { ResultPoller } from "./result-poller";

// /diagnosis/<id> — one web diagnosis result, owner only (the backend returns
// only the caller's own web rows; anything else is "not found"). While the
// analysis runs, the page polls; reopening this URL resumes.

export const metadata = diagnosisMetadata;
export const dynamic = "force-dynamic";

export default async function DiagnosisResultPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string | string[] }>;
}) {
  if (!isDiagnosisPageEnabled()) notFound();

  const { id } = await params;
  const { from } = await searchParams;

  if (!isResultId(id)) {
    return (
      <DiagnosisShell>
        <StateMessage state="not_found" resultId={null} />
      </DiagnosisShell>
    );
  }

  const loginHref = `/login?next=${encodeURIComponent(`/diagnosis/${id}`)}`;
  const session = await getDiagnosisSession();
  if (!session) redirect(loginHref);

  const outcome = await fetchResult(session.accessToken, id);
  if (outcome.kind === "error") {
    if (outcome.state === "logged_out") redirect(loginHref);
    return (
      <DiagnosisShell>
        <StateMessage state={outcome.state} resultId={null} retryHref="/diagnosis" />
      </DiagnosisShell>
    );
  }

  const { row } = outcome;

  if (row.status === "failed") {
    const failure = mapFailure(row.failureType, row.failureMessage);
    return (
      <DiagnosisShell>
        <StateMessage
          state={failure.state}
          resultId={null}
          reason={failure.reason}
          retryHref="/diagnosis"
        />
      </DiagnosisShell>
    );
  }

  if (row.status !== "done") {
    return (
      <DiagnosisShell>
        <ResultPoller resultId={id} resumed={from === "in_progress"} />
      </DiagnosisShell>
    );
  }

  const view = buildResultView(row.result);
  return (
    <DiagnosisShell>
      {view ? (
        <div className="space-y-8">
          <ResultView view={view} />
          <AppCta />
        </div>
      ) : (
        <StateMessage state="unavailable" resultId={null} />
      )}
    </DiagnosisShell>
  );
}
