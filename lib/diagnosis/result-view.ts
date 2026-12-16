// result_json → what the result page shows. Mirrors the app's onboarding
// result (ONB-A02 overview, ONB-A03 detail):
//   malmijal-app lib/features/onboarding/steps/analysis_screen.dart
//   lib/features/drills/results/result_dimensions.dart   (metrics, formats)
//   lib/config/result_metric_config.dart                  (labels, descriptions)
//   lib/config/scoring_config.dart                        (axis names)
//   lib/config/score_colors.dart                          (colours)
//   lib/models/evaluation_result.dart                     (total, fallbacks)
// Numbers are the app's: 0–100 total and per-area values, no denominator.
//
// Import this only from server code (pages, route handlers). Client
// components get the finished view model, so the colour bands and the
// fallback cut-offs never reach the browser bundle. Pure otherwise, and unit
// tested with node --test.

export type AxisKey = "pace" | "fluency" | "confidence" | "delivery" | "structure";

export type MetricView = {
  label: string;
  value: string;
  description: string;
  /** Text colour; null for metrics without their own score. */
  color: string | null;
};

export type DimensionView = {
  key: AxisKey;
  label: string;
  /** Rounded 0–100, as the app shows it. */
  score: number;
  color: string;
  feedback: string;
  metrics: MetricView[];
};

export type RadarPoint = {
  key: AxisKey;
  label: string;
  /** Unrounded 0–100, for the polygon. */
  score: number;
  color: string;
  emphasized: boolean;
};

export type ResultView = {
  total: { score: number; color: string };
  feedbackText: string;
  /** App radar order: structure at 12 o'clock, then clockwise. */
  radar: RadarPoint[];
  /** App list order: 속도, 유창성, 자신감, 전달력, 구조. */
  dimensions: DimensionView[];
};

const AXIS_LABELS: Record<AxisKey, string> = {
  pace: "속도",
  fluency: "유창성",
  confidence: "자신감",
  delivery: "전달력",
  structure: "구조",
};

const LIST_ORDER: AxisKey[] = ["pace", "fluency", "confidence", "delivery", "structure"];
const RADAR_ORDER: AxisKey[] = ["structure", "pace", "fluency", "confidence", "delivery"];

// app: lib/models/evaluation_result.dart _FeedbackBucket (high ≥ 75, mid ≥ 50, low)
const FEEDBACK_FALLBACK: Record<AxisKey, [string, string, string]> = {
  pace: [
    "편안하게 따라가기 좋은 속도예요.",
    "대체로 알맞지만 구간별 속도 차가 보여요.",
    "속도가 듣는 이의 호흡과 잘 맞지 않아요.",
  ],
  fluency: [
    "말이 매끄럽게 이어졌어요.",
    "간혹 끊김이나 군말이 있지만 흐름은 자연스러워요.",
    "군말과 끊김이 잦아 흐름이 막혀요.",
  ],
  confidence: [
    "안정적이고 또렷한 발성이에요.",
    "대체로 안정적이나 말끝이 흐려지는 구간이 있어요.",
    "발성이 작거나 떨려 자신감이 덜 전해져요.",
  ],
  delivery: [
    "톤과 강세에 살아있는 리듬이 있어요.",
    "강조는 있지만 전체적으로 다소 평탄해요.",
    "톤이 단조로워 핵심이 잘 살지 않아요.",
  ],
  structure: [
    "도입–본론–마무리 흐름이 짜임새 있어요.",
    "구조는 잡혀있지만 한 구간이 약해요.",
    "도입·근거·마무리 중 빠진 조각이 있어요.",
  ],
};

// app: lib/config/result_metric_config.dart (labels and descriptions)
const METRIC = {
  paceSps: ["음절/초", "1초에 발음한 음절 수예요. 한국어 발표는 보통 4~6음절/초가 편하게 들려요."],
  paceConsistency: [
    "일관성 SD",
    "10초 구간마다 속도가 얼마나 출렁였는지예요. 낮을수록 일정한 속도로 말한 거예요.",
  ],
  fluencyFillerCount: ["군말", '"음", "어", "그" 처럼 뜻 없이 끼어든 말의 개수예요.'],
  fluencyFillerPerMinute: [
    "분당 군말",
    "1분당 군말 횟수예요. 녹음 길이가 달라도 비교할 수 있게 환산한 값이에요.",
  ],
  fluencyMidClausePause: [
    "어구중간 끊김",
    "문장이 끝나지 않았는데 말이 끊긴 횟수예요. 적을수록 문장이 매끄럽게 이어져요.",
  ],
  confidenceLoudness: [
    "성량",
    "발화 구간의 평균 음량이에요. 너무 작으면 자신 없게, 너무 크면 부담스럽게 들려요.",
  ],
  confidenceJitter: [
    "떨림",
    "목소리 높이가 미세하게 흔들린 정도예요. 낮을수록 목소리가 안정적이에요.",
  ],
  confidenceHnr: [
    "음성 선명도",
    "목소리와 잡음의 비율이에요. 높을수록 또렷하고 힘 있는 소리로 들려요.",
  ],
  confidenceEndlineDrop: [
    "말끝 흐림",
    "문장 끝에서 목소리가 사그라든 비율이에요. 낮을수록 끝까지 또박또박 맺은 거예요.",
  ],
  deliveryPitchSd: [
    "높낮이 변화",
    "목소리 높낮이가 움직인 폭이에요. 너무 작으면 단조롭게, 너무 크면 산만하게 들려요.",
  ],
  deliveryLoudnessSd: [
    "성량 변화",
    "말하는 동안 성량이 변한 폭이에요. 적당히 있어야 중요한 대목이 살아나요.",
  ],
  deliveryEmphasis: [
    "강조 분포",
    "강조가 한곳에 쏠리지 않고 고르게 퍼졌는지예요. 높을수록 강약 배분이 좋아요.",
  ],
  structureOpening: ["도입", "무엇에 대해 말할지 초반에 밝혔는지예요."],
  structureBody: ["본론", "근거나 예시로 주장을 받쳐줬는지예요."],
  structureClosing: ["마무리", "핵심을 다시 정리하며 맺었는지예요."],
} as const satisfies Record<string, readonly [string, string]>;

/** app: ScoreColors.forScore — banded on the rounded score. */
export function scoreColor(score: number): string {
  const value = Math.min(100, Math.max(0, Math.round(score)));
  if (value <= 59) return "#EF4532";
  if (value <= 70) return "#FA766F";
  if (value <= 74) return "#E59974";
  if (value <= 79) return "#C95BBA";
  if (value <= 84) return "#E87DD8";
  if (value <= 89) return "#F3A7E6";
  if (value <= 94) return "#00BDAA";
  if (value <= 97) return "#01C6AF";
  return "#10D0B0";
}

/** app: OnboardingColors.scoreGood, for metric badges without a score. */
const METRIC_DEFAULT_COLOR = "#4ACFCA";

type Json = Record<string, unknown>;

function isObject(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function num(obj: Json, key: string): number | null {
  const v = obj[key];
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

function clampScore(v: number): number {
  return Math.min(100, Math.max(0, v));
}

function feedbackOf(obj: Json, key: AxisKey, score: number): string {
  const raw = obj.feedback;
  if (typeof raw === "string" && raw.trim() !== "") return raw.trim();
  const [high, mid, low] = FEEDBACK_FALLBACK[key];
  if (score >= 75) return high;
  if (score >= 50) return mid;
  return low;
}

function metric(
  def: readonly [string, string],
  value: string,
  color: string | null = METRIC_DEFAULT_COLOR,
): MetricView {
  return { label: def[0], value, description: def[1], color };
}

/** Like Dart's toStringAsFixed for the values shown here. */
function fixed(v: number, digits: number): string {
  return v.toFixed(digits);
}

/** Builds the view model, or null if result_json lacks what the app needs. */
export function buildResultView(resultJson: unknown): ResultView | null {
  if (!isObject(resultJson) || !isObject(resultJson.dimensions)) return null;
  const dims = resultJson.dimensions;
  const pace = dims.pace;
  const fluency = dims.fluency;
  const confidence = dims.confidence;
  const delivery = dims.delivery;
  const structure = dims.structure;
  if (
    !isObject(pace) ||
    !isObject(fluency) ||
    !isObject(confidence) ||
    !isObject(delivery) ||
    !isObject(structure)
  ) {
    return null;
  }

  const raw = {
    pace: num(pace, "score"),
    fluency: num(fluency, "score"),
    confidence: num(confidence, "score"),
    delivery: num(delivery, "score"),
    structure: num(structure, "score"),
  };
  const sps = num(pace, "sps");
  const rateSd = num(pace, "rate_sd_10s");
  const fillerCount = num(fluency, "filler_count");
  const fillerPerMinute = num(fluency, "filler_per_minute");
  const midPause = num(fluency, "mid_clause_pause_count");
  const rmsDb = num(confidence, "rms_db_mean");
  const jitter = num(confidence, "jitter_pct");
  const hnr = num(confidence, "hnr_db");
  const endline = num(confidence, "endline_drop_ratio");
  const pitchSd = num(delivery, "pitch_sd_semitone");
  const loudnessSd = num(delivery, "loudness_sd_db");
  const emphasis = num(delivery, "emphasis_distribution_score");
  const sub = isObject(structure.sub_scores) ? structure.sub_scores : null;

  if (
    raw.pace === null ||
    raw.fluency === null ||
    raw.confidence === null ||
    raw.delivery === null ||
    raw.structure === null ||
    sps === null ||
    rateSd === null ||
    fillerCount === null ||
    fillerPerMinute === null ||
    midPause === null ||
    rmsDb === null ||
    jitter === null ||
    hnr === null ||
    endline === null ||
    pitchSd === null ||
    loudnessSd === null ||
    emphasis === null ||
    sub === null
  ) {
    return null;
  }

  const scores: Record<AxisKey, number> = {
    pace: clampScore(raw.pace),
    fluency: clampScore(raw.fluency),
    confidence: clampScore(raw.confidence),
    delivery: clampScore(raw.delivery),
    structure: clampScore(raw.structure),
  };

  // app: total_score if the server sent one, else the 5-axis weighted average
  // (pace ×100, the other four ×200, over 900).
  const serverTotal = num(resultJson, "total_score");
  const total =
    serverTotal !== null
      ? clampScore(serverTotal)
      : clampScore(
          (scores.pace * 100 +
            scores.fluency * 200 +
            scores.confidence * 200 +
            scores.delivery * 200 +
            scores.structure * 200) /
            900,
        );

  const subScore = (key: string) => num(sub, key) ?? 0;

  const metricsByAxis: Record<AxisKey, MetricView[]> = {
    pace: [metric(METRIC.paceSps, fixed(sps, 1)), metric(METRIC.paceConsistency, fixed(rateSd, 2))],
    fluency: [
      metric(METRIC.fluencyFillerCount, `${Math.trunc(fillerCount)}개`),
      metric(METRIC.fluencyFillerPerMinute, fixed(fillerPerMinute, 1)),
      metric(METRIC.fluencyMidClausePause, `${Math.trunc(midPause)}회`),
    ],
    confidence: [
      metric(METRIC.confidenceLoudness, `${fixed(rmsDb, 1)} dB`),
      metric(METRIC.confidenceJitter, `${fixed(jitter, 2)}%`),
      metric(METRIC.confidenceHnr, `${fixed(hnr, 1)} dB`),
      metric(METRIC.confidenceEndlineDrop, `${fixed(endline * 100, 0)}%`),
    ],
    delivery: [
      metric(METRIC.deliveryPitchSd, `${fixed(pitchSd, 1)} ST`),
      metric(METRIC.deliveryLoudnessSd, `${fixed(loudnessSd, 1)} dB`),
      metric(METRIC.deliveryEmphasis, fixed(emphasis, 2)),
    ],
    structure: (
      [
        [METRIC.structureOpening, "opening"],
        [METRIC.structureBody, "body"],
        [METRIC.structureClosing, "closing"],
      ] as const
    ).map(([def, key]) =>
      metric(def, `${Math.round(subScore(key))}`, scoreColor(subScore(key))),
    ),
  };

  const axisObjects: Record<AxisKey, Json> = { pace, fluency, confidence, delivery, structure };

  const dimensions: DimensionView[] = LIST_ORDER.map((key) => ({
    key,
    label: AXIS_LABELS[key],
    score: Math.round(scores[key]),
    color: scoreColor(scores[key]),
    feedback: feedbackOf(axisObjects[key], key, scores[key]),
    metrics: metricsByAxis[key],
  }));

  // app: the two highest-scoring axes are emphasised on the radar.
  const strongest = new Set(
    [...LIST_ORDER].sort((a, b) => scores[b] - scores[a]).slice(0, 2),
  );

  const radar: RadarPoint[] = RADAR_ORDER.map((key) => ({
    key,
    label: AXIS_LABELS[key],
    score: scores[key],
    color: scoreColor(scores[key]),
    emphasized: strongest.has(key),
  }));

  const feedbackText = typeof resultJson.feedback_text === "string" ? resultJson.feedback_text : "";

  return {
    total: { score: Math.round(total), color: scoreColor(total) },
    feedbackText,
    radar,
    dimensions,
  };
}
