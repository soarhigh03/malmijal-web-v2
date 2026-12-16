import { startDiagnosis } from "@/lib/diagnosis/backend";
import { clientIp, json, notFound } from "@/lib/diagnosis/http";
import { isDiagnosisPageEnabled } from "@/lib/diagnosis/server-env";
import { getDiagnosisSession } from "@/lib/diagnosis/session";
import type { DiagnosisState } from "@/lib/diagnosis/states";
import {
  BACKEND_MAX_SEC,
  MAX_UPLOAD_BYTES,
  MIN_ANSWER_SEC,
  isBackendWavFormat,
  parseWavHeader,
} from "@/lib/diagnosis/wav";

// POST /api/diagnosis  (multipart, field "audio" = 16 kHz mono 16-bit WAV)
//
// Checks the session and the WAV, then forwards it to the backend's
// POST /web/diagnosis with the user's access token and the shared secret.
// The backend answers 202 with a result id; the analysis runs there, so this
// handler only waits for the upload. Audio is held in memory for the request
// and never stored or logged here.
//
// Response: { kind: "started", resultId } or { kind: "error", state, resultId }.

export const dynamic = "force-dynamic";
export const maxDuration = 30;

// Multipart framing on top of the file.
const MAX_BODY_BYTES = MAX_UPLOAD_BYTES + 64 * 1024;

function error(state: DiagnosisState, status: number, resultId: string | null = null) {
  return json({ kind: "error", state, resultId }, status);
}

export async function POST(request: Request): Promise<Response> {
  if (!isDiagnosisPageEnabled()) return notFound();

  const session = await getDiagnosisSession();
  if (!session) return error("logged_out", 401);

  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > MAX_BODY_BYTES) return error("failed", 413);

  let audio: FormDataEntryValue | null;
  try {
    audio = (await request.formData()).get("audio");
  } catch {
    return error("failed", 400);
  }
  if (!(audio instanceof Blob) || audio.size === 0 || audio.size > MAX_UPLOAD_BYTES) {
    return error("failed", audio instanceof Blob && audio.size > MAX_UPLOAD_BYTES ? 413 : 400);
  }

  const bytes = new Uint8Array(await audio.arrayBuffer());
  const info = parseWavHeader(bytes);
  if (!info || !isBackendWavFormat(info) || info.durationSec > BACKEND_MAX_SEC) {
    return error("failed", 400);
  }
  if (info.durationSec < MIN_ANSWER_SEC) return error("too_short", 400);

  const ip = clientIp(request.headers);
  if (!ip) return error("unavailable", 503);

  const outcome = await startDiagnosis(
    session.accessToken,
    ip,
    new Blob([bytes], { type: "audio/wav" }),
  );
  if (outcome.kind === "started") {
    return json({ kind: "started", resultId: outcome.resultId }, 202);
  }
  return error(outcome.state, 200, outcome.resultId);
}
