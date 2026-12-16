"use client";

import { useState } from "react";
import { COPY } from "@/lib/diagnosis/copy";
import type { ResultView as ResultViewModel } from "@/lib/diagnosis/result-view";
import { RadarChart } from "./radar-chart";

// The app's onboarding result, on one page:
//   overview (ONB-A02): radar, total "N점", feedback text, "영역별 결과 보기"
//   detail   (ONB-A03): radar with the open area highlighted, and an
//                       accordion of the five areas (one open at a time,
//                       the first open initially)
// The view model is built on the server (lib/diagnosis/result-view.ts).

export function ResultView({ view }: { view: ResultViewModel }) {
  const [showDetail, setShowDetail] = useState(false);
  const [expanded, setExpanded] = useState(0);

  return (
    <div className="space-y-6">
      <section className="space-y-6">
        <RadarChart points={view.radar} />
        <div className="rounded-3xl border border-white bg-white/70 px-5 py-7 shadow-sm">
          <p className="text-2xl font-bold" style={{ color: view.total.color }}>
            {view.total.score}
            {COPY.result.pointSuffix}
          </p>
          {view.feedbackText ? (
            <p className="mt-5 line-clamp-5 text-[15px] leading-relaxed text-[#171719]">
              {view.feedbackText}
            </p>
          ) : null}
        </div>
        {!showDetail ? (
          <button
            type="button"
            onClick={() => setShowDetail(true)}
            className="w-full rounded-full bg-[#171719] px-5 py-3.5 text-base font-bold text-white"
          >
            {COPY.result.detailButton}
          </button>
        ) : null}
      </section>

      {showDetail ? (
        <section className="space-y-4">
          <RadarChart points={view.radar} highlighted={view.dimensions[expanded]?.key} />
          <ul className="overflow-hidden rounded-3xl border border-white bg-white/70 shadow-sm">
            {view.dimensions.map((d, i) => {
              const open = i === expanded;
              return (
                <li key={d.key} className={i < view.dimensions.length - 1 ? "border-b border-black/5" : ""}>
                  <button
                    type="button"
                    onClick={() => setExpanded(i)}
                    aria-expanded={open}
                    className="flex w-full items-center gap-3 px-5 py-3.5 text-left"
                  >
                    <span className="flex-1 text-base font-semibold text-[#171719]">{d.label}</span>
                    <span className="text-base font-bold" style={{ color: d.color }}>
                      {d.score}
                    </span>
                    <span aria-hidden className={`text-[#999] transition-transform ${open ? "rotate-180" : ""}`}>
                      ⌄
                    </span>
                  </button>
                  {open ? (
                    <div className="space-y-3 px-5 pb-4">
                      <p className="text-[15px] leading-relaxed text-[#171719]">{d.feedback}</p>
                      <div className="flex flex-wrap gap-2">
                        {d.metrics.map((m) => (
                          <span
                            key={m.label}
                            title={m.description}
                            className="inline-flex items-center gap-1 rounded-full bg-[#F8F8FA] px-2.5 py-1 text-[13px] font-semibold"
                            style={{ color: m.color ?? undefined }}
                          >
                            {m.label} {m.value}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
