import { fetchResult } from "@/lib/diagnosis/backend";
import { json, notFound } from "@/lib/diagnosis/http";
import { isDiagnosisPageEnabled } from "@/lib/diagnosis/server-env";
import { getDiagnosisSession } from "@/lib/diagnosis/session";
import { isResultId, mapFailure } from "@/lib/diagnosis/states";

// GET /api/diagnosis/:id — status for the result page's polling.
//
// The backend only returns the caller's own web rows. This returns the status
// only; when it is "done" the page re-renders on the server to show the result.
//
// Response: { kind: "status", status: "pending" | "analyzing" | "done" }
//         | { kind: "failed", state: "too_short" | "failed", reason }
//         | { kind: "error", state }

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  if (!isDiagnosisPageEnabled()) return notFound();

  const { id } = await params;
  if (!isResultId(id)) return json({ kind: "error", state: "not_found" }, 404);

  const session = await getDiagnosisSession();
  if (!session) return json({ kind: "error", state: "logged_out" }, 401);

  const outcome = await fetchResult(session.accessToken, id);
  if (outcome.kind === "error") return json({ kind: "error", state: outcome.state });

  const { row } = outcome;
  if (row.status === "failed") {
    return json({ kind: "failed", ...mapFailure(row.failureType, row.failureMessage) });
  }
  return json({ kind: "status", status: row.status });
}
