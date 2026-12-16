"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { COPY } from "@/lib/diagnosis/copy";
import type { DiagnosisState } from "@/lib/diagnosis/states";
import { StateMessage } from "../diagnosis-flow";
import { Message } from "../ui";

// Polls GET /api/diagnosis/<id> every 2 s while the analysis runs.
//   done    → router.refresh(): the server page renders the result
//   failed  → the failed / too-short message
//   3 min without an answer → the "taking long" message; the URL is already
//   /diagnosis/<id>, so reopening it later resumes.
// Polling pauses while the tab is hidden.

const POLL_MS = 2_000;
const GIVE_UP_MS = 3 * 60_000;
const MAX_CONSECUTIVE_ERRORS = 5;

type PollResponse =
  | { kind: "status"; status: "pending" | "analyzing" | "done" }
  | { kind: "failed"; state: "too_short" | "failed"; reason: string | null }
  | { kind: "error"; state: DiagnosisState };

type View =
  | { name: "waiting" }
  | { name: "timeout" }
  | { name: "failed"; state: "too_short" | "failed"; reason: string | null }
  | { name: "error"; state: DiagnosisState };

export function ResultPoller({ resultId, resumed }: { resultId: string; resumed: boolean }) {
  const router = useRouter();
  const [view, setView] = useState<View>({ name: "waiting" });

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let errors = 0;
    let inFlight = false;
    const deadline = Date.now() + GIVE_UP_MS;

    const finish = (next: View) => {
      stopped = true;
      if (timer) clearTimeout(timer);
      setView(next);
    };

    const schedule = () => {
      if (stopped) return;
      if (Date.now() >= deadline) {
        finish({ name: "timeout" });
        return;
      }
      timer = setTimeout(tick, POLL_MS);
    };

    async function tick() {
      timer = null;
      if (stopped || inFlight) return;
      if (document.visibilityState === "hidden") return; // resumed by visibilitychange

      inFlight = true;
      let body: PollResponse | null = null;
      try {
        const response = await fetch(`/api/diagnosis/${resultId}`, { cache: "no-store" });
        body = (await response.json()) as PollResponse;
      } catch {
        body = null;
      } finally {
        inFlight = false;
      }
      if (stopped) return;

      if (body?.kind === "status") {
        errors = 0;
        if (body.status === "done") {
          stopped = true;
          router.refresh();
          return;
        }
      } else if (body?.kind === "failed") {
        finish({ name: "failed", state: body.state, reason: body.reason });
        return;
      } else if (body?.kind === "error" && (body.state === "not_found" || body.state === "logged_out")) {
        finish({ name: "error", state: body.state });
        return;
      } else {
        // Network blips and rate limits: keep trying, but not forever.
        errors += 1;
        if (errors >= MAX_CONSECUTIVE_ERRORS) {
          finish({ name: "error", state: body?.kind === "error" ? body.state : "unavailable" });
          return;
        }
      }
      schedule();
    }

    const onVisible = () => {
      if (!stopped && !inFlight && document.visibilityState === "visible" && timer === null) {
        void tick();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    void tick();

    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [resultId, router]);

  switch (view.name) {
    case "waiting":
      return <Message>{resumed ? COPY.states.inProgress : COPY.analyzing}</Message>;
    case "timeout":
      return <Message>{COPY.states.pollTimeout}</Message>;
    case "failed":
      return <StateMessage state={view.state} resultId={null} reason={view.reason} retryHref="/diagnosis" />;
    case "error":
      return <StateMessage state={view.state} resultId={null} retryHref="/diagnosis" />;
  }
}
