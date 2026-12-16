// Backend outcome → UI state for the web diagnosis.
//
// Backend contract (malmijal-app backend/app/routers/web_diagnosis.py):
//   errors are {"detail": {"code": "..."}} except FastAPI defaults (404 when
//   WEB_DIAGNOSIS_ENABLED is off, 401 from the JWT check, 422).
//   429 "rate_limited" is the DB daily cap (no Retry-After) or an in-memory
//   short-window limiter (with Retry-After).
//
// Pure module: unit tested with node --test.

export type DiagnosisState =
  | "logged_out"
  | "free_used"
  | "in_progress"
  | "daily_cap"
  | "short_term_limit"
  | "too_short"
  | "failed"
  | "not_found"
  | "unavailable";

export type BackendError = {
  /** HTTP status, or 0 for a network error / timeout. */
  status: number;
  /** detail.code when the body has one. */
  code: string | null;
  /** Whether the response carried a Retry-After header. */
  retryAfter: boolean;
};

export function mapBackendError({ status, code, retryAfter }: BackendError): DiagnosisState {
  switch (status) {
    case 401:
      return "logged_out";
    case 402:
      return code === "free_used" ? "free_used" : "unavailable";
    case 403:
      return code === "anonymous_not_allowed" ? "logged_out" : "unavailable";
    case 404:
      // Only the result endpoint's own "not_found" means the row is missing.
      // A bare 404 is the backend flag being off.
      return code === "not_found" ? "not_found" : "unavailable";
    case 409:
      return code === "in_progress" ? "in_progress" : "unavailable";
    case 429:
      return retryAfter ? "short_term_limit" : "daily_cap";
    case 400:
      return code === "invalid_audio" ? "failed" : "unavailable";
    case 413:
      return "failed";
    default:
      return "unavailable";
  }
}

export type EligibilityBody = {
  eligible?: unknown;
  reason?: unknown;
  result_id?: unknown;
};

export type EligibilityOutcome =
  | { kind: "eligible" }
  | { kind: "blocked"; state: DiagnosisState; resultId: string | null };

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isResultId(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

/** 200 body of GET /web/diagnosis/eligibility → outcome. */
export function mapEligibility(body: EligibilityBody | null): EligibilityOutcome {
  if (!body || typeof body !== "object") {
    return { kind: "blocked", state: "unavailable", resultId: null };
  }
  if (body.eligible === true) return { kind: "eligible" };
  const resultId = isResultId(body.result_id) ? body.result_id : null;
  switch (body.reason) {
    case "free_used":
      return { kind: "blocked", state: "free_used", resultId };
    case "in_progress":
      return { kind: "blocked", state: "in_progress", resultId };
    case "rate_limited":
      // From the DB function this is always the daily cap.
      return { kind: "blocked", state: "daily_cap", resultId: null };
    case "anonymous_not_allowed":
      return { kind: "blocked", state: "logged_out", resultId: null };
    default:
      return { kind: "blocked", state: "unavailable", resultId: null };
  }
}

// The backend's user-facing reasons for rejected audio
// (backend/app/validation.py _REJECT_MESSAGES). The app's onboarding failure
// screen shows failure_message under its own line, so the web shows the same
// text, but only when it is exactly one of these.
const APP_AUDIO_REASONS: Readonly<Record<string, string>> = {
  silence: "녹음이 거의 비어 있어요. 마이크 권한이 켜져 있는지 확인하고 다시 시도해 주세요.",
  unintelligible: "발음이 또렷하게 인식되지 않았어요. 조금 더 또렷하게 말해 주세요.",
  noise: "주변 소음이 큰 환경 같아요. 조용한 곳에서 다시 시도해 주세요.",
};

export type FailureView = { state: "too_short" | "failed"; reason: string | null };

/** A failed analysis row (GET status "failed") → what to show. */
export function mapFailure(failureType: unknown, failureMessage: unknown): FailureView {
  if (failureType === "too_short") return { state: "too_short", reason: null };
  const known =
    typeof failureType === "string" && Object.hasOwn(APP_AUDIO_REASONS, failureType)
      ? APP_AUDIO_REASONS[failureType]
      : undefined;
  const reason =
    known !== undefined && typeof failureMessage === "string" && failureMessage.trim() === known
      ? known
      : null;
  return { state: "failed", reason };
}
