import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildResultView, scoreColor } from "../lib/diagnosis/result-view.ts";

// Shape of a production onboarding result_json (keys verified in Step 0).
function sample(overrides: Record<string, unknown> = {}) {
  return {
    transcript: "…",
    duration_sec: 58.2,
    speech_duration_sec: 50.1,
    soft_warn: false,
    feedback_text: "전체 피드백",
    dimensions: {
      pace: { score: 80, sps: 5.234, rate_sd_10s: 0.4567, feedback: "속도 피드백" },
      fluency: {
        score: 70,
        filler_count: 3,
        filler_per_minute: 3.59,
        mid_clause_pause_count: 2,
        feedback: "",
      },
      confidence: {
        score: 60,
        rms_db_mean: -21.26,
        jitter_pct: 1.234,
        shimmer_pct: 3,
        hnr_db: 15.05,
        endline_drop_ratio: 0.255,
        feedback: "자신감 피드백",
      },
      delivery: {
        score: 90,
        pitch_sd_semitone: 2.46,
        loudness_sd_db: 4.44,
        emphasis_distribution_score: 0.555,
        feedback: "전달력 피드백",
      },
      structure: {
        score: 100,
        sub_scores: { opening: 100, body: 50, closing: 0 },
        raw_checks: {},
        feedback: "구조 피드백",
      },
    },
    ...overrides,
  };
}

describe("buildResultView", () => {
  it("computes the app's 0–100 weighted total", () => {
    // (80×100 + (70+60+90+100)×200) / 900 = 80
    const view = buildResultView(sample());
    assert.ok(view);
    assert.equal(view.total.score, 80);
  });

  it("prefers total_score when the server sends one", () => {
    const view = buildResultView(sample({ total_score: 77.6 }));
    assert.equal(view?.total.score, 78);
  });

  it("lists areas in the app order with the app labels and rounded scores", () => {
    const view = buildResultView(sample());
    assert.deepEqual(
      view?.dimensions.map((d) => [d.label, d.score]),
      [
        ["속도", 80],
        ["유창성", 70],
        ["자신감", 60],
        ["전달력", 90],
        ["구조", 100],
      ],
    );
  });

  it("formats metrics like the app", () => {
    const view = buildResultView(sample());
    assert.ok(view);
    const badges = Object.fromEntries(
      view.dimensions.map((d) => [d.key, d.metrics.map((m) => `${m.label} ${m.value}`)]),
    );
    assert.deepEqual(badges.pace, ["음절/초 5.2", "일관성 SD 0.46"]);
    assert.deepEqual(badges.fluency, ["군말 3개", "분당 군말 3.6", "어구중간 끊김 2회"]);
    assert.deepEqual(badges.confidence, ["성량 -21.3 dB", "떨림 1.23%", "음성 선명도 15.1 dB", "말끝 흐림 26%"]);
    assert.deepEqual(badges.delivery, ["높낮이 변화 2.5 ST", "성량 변화 4.4 dB", "강조 분포 0.56"]);
    assert.deepEqual(badges.structure, ["도입 100", "본론 50", "마무리 0"]);
  });

  it("falls back to the app's feedback text when feedback is empty", () => {
    const view = buildResultView(sample());
    assert.equal(view?.dimensions[1].feedback, "간혹 끊김이나 군말이 있지만 흐름은 자연스러워요.");
  });

  it("orders the radar from 12 o'clock and emphasises the two strongest axes", () => {
    const view = buildResultView(sample());
    assert.deepEqual(
      view?.radar.map((p) => [p.key, p.emphasized]),
      [
        ["structure", true],
        ["pace", false],
        ["fluency", false],
        ["confidence", false],
        ["delivery", true],
      ],
    );
  });

  it("returns null when required fields are missing", () => {
    assert.equal(buildResultView(null), null);
    assert.equal(buildResultView({}), null);
    const broken = sample();
    delete (broken.dimensions.pace as Record<string, unknown>).sps;
    assert.equal(buildResultView(broken), null);
  });

  it("never adds a denominator", () => {
    const view = buildResultView(sample());
    const text = JSON.stringify(view);
    assert.ok(!/\/\s*100|100점 만점|\/\s*90/.test(text));
  });
});

describe("scoreColor", () => {
  it("bands on the rounded score like the app", () => {
    assert.equal(scoreColor(59.4), "#EF4532");
    assert.equal(scoreColor(59.5), "#FA766F");
    assert.equal(scoreColor(100), "#10D0B0");
    assert.equal(scoreColor(-5), "#EF4532");
  });
});
