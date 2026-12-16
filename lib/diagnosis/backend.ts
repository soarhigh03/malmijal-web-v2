import "server-only";

import { getBackendConfig } from "@/lib/diagnosis/server-env";
import {
  isResultId,
  mapBackendError,
  mapEligibility,
  type DiagnosisState,
  type EligibilityBody,
  type EligibilityOutcome,
} from "@/lib/diagnosis/states";

// Server-side client for the backend's /web/diagnosis endpoints.
//
// Headers (backend/app/routers/web_diagnosis.py):
//   Authorization: Bearer <Supabase access token>
//   X-Malmijal-Web-Secret: <WEB_DIAGNOSIS_SHARED_SECRET>
//   X-Malmijal-Client-IP: <end-user IP>   (POST only)
//
// Never log request or response bodies, headers, tokens or audio. Errors are
// reduced to (status, code, Retry-After present) before anything else sees them.

const READ_TIMEOUT_MS = 10_000;
const UPLOAD_TIMEOUT_MS = 25_000;

type RawResponse =
  | { ok: true; status: number; json: unknown }
  | { ok: false; status: number; code: string | null; retryAfter: boolean };

async function call(
  path: string,
  init: {
    method: "GET" | "POST";
    accessToken: string;
    clientIp?: string;
    body?: FormData;
    timeoutMs: number;
  },
): Promise<RawResponse> {
  const config = getBackendConfig();
  if (!config) return { ok: false, status: 0, code: null, retryAfter: false };

  const headers: Record<string, string> = {
    Authorization: `Bearer ${init.accessToken}`,
    "X-Malmijal-Web-Secret": config.sharedSecret,
    Accept: "application/json",
  };
  if (init.clientIp) headers["X-Malmijal-Client-IP"] = init.clientIp;

  let response: Response;
  try {
    response = await fetch(`${config.apiUrl}${path}`, {
      method: init.method,
      headers,
      body: init.body,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(init.timeoutMs),
    });
  } catch {
    return { ok: false, status: 0, code: null, retryAfter: false };
  }

  let json: unknown = null;
  try {
    json = await response.json();
  } catch {
    json = null;
  }

  if (response.ok) return { ok: true, status: response.status, json };

  const detail =
    json && typeof json === "object" ? (json as { detail?: unknown }).detail : undefined;
  const code =
    detail && typeof detail === "object" && typeof (detail as { code?: unknown }).code === "string"
      ? (detail as { code: string }).code
      : null;
  return {
    ok: false,
    status: response.status,
    code,
    retryAfter: response.headers.has("retry-after"),
  };
}

function toState(raw: Extract<RawResponse, { ok: false }>): DiagnosisState {
  return mapBackendError({ status: raw.status, code: raw.code, retryAfter: raw.retryAfter });
}

export async function fetchEligibility(accessToken: string): Promise<EligibilityOutcome> {
  const raw = await call("/web/diagnosis/eligibility", {
    method: "GET",
    accessToken,
    timeoutMs: READ_TIMEOUT_MS,
  });
  if (!raw.ok) return { kind: "blocked", state: toState(raw), resultId: null };
  return mapEligibility(raw.json as EligibilityBody | null);
}

export type StartOutcome =
  | { kind: "started"; resultId: string }
  | { kind: "error"; state: DiagnosisState; resultId: string | null };

export async function startDiagnosis(
  accessToken: string,
  clientIp: string,
  wav: Blob,
): Promise<StartOutcome> {
  const form = new FormData();
  form.append("audio", wav, "answer.wav");
  const raw = await call("/web/diagnosis", {
    method: "POST",
    accessToken,
    clientIp,
    body: form,
    timeoutMs: UPLOAD_TIMEOUT_MS,
  });

  if (raw.ok) {
    const id = (raw.json as { result_id?: unknown } | null)?.result_id;
    return isResultId(id)
      ? { kind: "started", resultId: id }
      : { kind: "error", state: "unavailable", resultId: null };
  }

  const state = toState(raw);
  // 409 and 402 carry no id. Eligibility has it: the pending row to resume,
  // or the previous result to link to.
  if (state === "in_progress" || state === "free_used") {
    const eligibility = await fetchEligibility(accessToken);
    const resultId =
      eligibility.kind === "blocked" && eligibility.state === state ? eligibility.resultId : null;
    return { kind: "error", state, resultId };
  }
  return { kind: "error", state, resultId: null };
}

export type ResultRow = {
  status: "pending" | "analyzing" | "done" | "failed";
  result: unknown;
  failureType: string | null;
  failureMessage: string | null;
};

export type ResultOutcome = { kind: "row"; row: ResultRow } | { kind: "error"; state: DiagnosisState };

const STATUSES = new Set(["pending", "analyzing", "done", "failed"]);

export async function fetchResult(accessToken: string, resultId: string): Promise<ResultOutcome> {
  if (!isResultId(resultId)) return { kind: "error", state: "not_found" };
  const raw = await call(`/web/diagnosis/${resultId}`, {
    method: "GET",
    accessToken,
    timeoutMs: READ_TIMEOUT_MS,
  });
  if (!raw.ok) return { kind: "error", state: toState(raw) };

  const body = raw.json as {
    status?: unknown;
    result?: unknown;
    failure_type?: unknown;
    failure_message?: unknown;
  } | null;
  if (!body || typeof body.status !== "string" || !STATUSES.has(body.status)) {
    return { kind: "error", state: "unavailable" };
  }
  return {
    kind: "row",
    row: {
      status: body.status as ResultRow["status"],
      result: body.result ?? null,
      failureType: typeof body.failure_type === "string" ? body.failure_type : null,
      failureMessage: typeof body.failure_message === "string" ? body.failure_message : null,
    },
  };
}
