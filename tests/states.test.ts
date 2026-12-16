import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mapBackendError, mapEligibility, mapFailure } from "../lib/diagnosis/states.ts";

describe("mapBackendError", () => {
  const cases: [number, string | null, boolean, string][] = [
    [401, null, false, "logged_out"],
    [403, "anonymous_not_allowed", false, "logged_out"],
    [403, "forbidden", false, "unavailable"],
    [402, "free_used", false, "free_used"],
    [409, "in_progress", false, "in_progress"],
    [429, "rate_limited", false, "daily_cap"],
    [429, "rate_limited", true, "short_term_limit"],
    [400, "invalid_audio", false, "failed"],
    [413, "audio_too_large", false, "failed"],
    [400, "missing_client_ip", false, "unavailable"],
    [404, "not_found", false, "not_found"],
    [404, null, false, "unavailable"], // backend flag off
    [503, "unavailable", false, "unavailable"],
    [503, "upload_failed", false, "unavailable"],
    [500, null, false, "unavailable"],
    [422, null, false, "unavailable"],
    [0, null, false, "unavailable"], // network error
  ];
  for (const [status, code, retryAfter, expected] of cases) {
    it(`${status} ${code ?? "-"}${retryAfter ? " +Retry-After" : ""} → ${expected}`, () => {
      assert.equal(mapBackendError({ status, code, retryAfter }), expected);
    });
  }
});

describe("mapEligibility", () => {
  const id = "0b7c5f0e-8d0a-4c55-9a3e-1f2d3c4b5a69";

  it("eligible", () => {
    assert.deepEqual(mapEligibility({ eligible: true, reason: null, result_id: null }), {
      kind: "eligible",
    });
  });

  it("keeps the previous result id for free_used and in_progress", () => {
    assert.deepEqual(mapEligibility({ eligible: false, reason: "free_used", result_id: id }), {
      kind: "blocked",
      state: "free_used",
      resultId: id,
    });
    assert.deepEqual(mapEligibility({ eligible: false, reason: "in_progress", result_id: id }), {
      kind: "blocked",
      state: "in_progress",
      resultId: id,
    });
  });

  it("drops ids that are not UUIDs", () => {
    const out = mapEligibility({ eligible: false, reason: "free_used", result_id: "../x" });
    assert.deepEqual(out, { kind: "blocked", state: "free_used", resultId: null });
  });

  it("maps the other reasons", () => {
    assert.equal(
      (mapEligibility({ eligible: false, reason: "rate_limited" }) as { state: string }).state,
      "daily_cap",
    );
    assert.equal(
      (mapEligibility({ eligible: false, reason: "anonymous_not_allowed" }) as { state: string }).state,
      "logged_out",
    );
    assert.equal((mapEligibility({ eligible: false, reason: "??" }) as { state: string }).state, "unavailable");
    assert.equal((mapEligibility(null) as { state: string }).state, "unavailable");
  });
});

describe("mapFailure", () => {
  it("too_short gets the too-short screen", () => {
    assert.deepEqual(mapFailure("too_short", "녹음이 너무 짧아요. 한 문장 이상 말해 주세요."), {
      state: "too_short",
      reason: null,
    });
  });

  it("shows the backend reason only when it is the app's exact message", () => {
    const noise = "주변 소음이 큰 환경 같아요. 조용한 곳에서 다시 시도해 주세요.";
    assert.deepEqual(mapFailure("noise", noise), { state: "failed", reason: noise });
    assert.deepEqual(mapFailure("noise", "something else"), { state: "failed", reason: null });
    assert.deepEqual(mapFailure("silence", noise), { state: "failed", reason: null });
  });

  it("shows nothing extra for server errors and unknown types", () => {
    assert.deepEqual(mapFailure("server_error", "분석 중 오류가 발생했어요. 잠시 후 다시 시도해 주세요."), {
      state: "failed",
      reason: null,
    });
    assert.deepEqual(mapFailure("constructor", "x"), { state: "failed", reason: null });
    assert.deepEqual(mapFailure(null, null), { state: "failed", reason: null });
  });
});
