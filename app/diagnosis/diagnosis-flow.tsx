"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { COPY } from "@/lib/diagnosis/copy";
import {
  isRecordingSupported,
  micErrorState,
  stopStream,
  toWav16k,
  type MicError,
} from "@/lib/diagnosis/record";
import type { DiagnosisState } from "@/lib/diagnosis/states";
import { MAX_ANSWER_SEC, MIN_ANSWER_SEC, PREP_SEC, formatElapsed } from "@/lib/diagnosis/wav";
import { AppCta } from "./app-cta";
import { FreeNote, LOGIN_HREF, Message, Notes, PrimaryButton } from "./ui";

// Signed-in flow on /diagnosis:
//   intro ─질문 보기 (mic permission)─▶ prep (15 s, 바로 녹음하기)
//     ─0 or tap─▶ recording (≤ 60 s, 답변 마치기) ─▶ processing (convert, upload)
//     ─202─▶ /diagnosis/<id> (polls there, so reopening the URL resumes)
// Every failure ends in a "message" phase with the state's copy.

export type FlowState = DiagnosisState | MicError;

export type FlowInitial =
  | { kind: "intro" }
  | { kind: "message"; state: FlowState; resultId: string | null };

type Phase =
  | { name: "intro" }
  | { name: "requesting" }
  | { name: "prep"; secondsLeft: number }
  | { name: "recording"; elapsedSec: number }
  | { name: "processing" }
  | { name: "message"; state: FlowState; resultId: string | null };

type UploadResponse =
  | { kind: "started"; resultId: string }
  | { kind: "error"; state: DiagnosisState; resultId: string | null };

export function DiagnosisFlow({ initial }: { initial: FlowInitial }) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>(
    initial.kind === "intro"
      ? { name: "intro" }
      : { name: "message", state: initial.state, resultId: initial.resultId },
  );

  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const stopTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const aliveRef = useRef(true);

  const clearTimers = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (stopTimeoutRef.current) clearTimeout(stopTimeoutRef.current);
    timerRef.current = null;
    stopTimeoutRef.current = null;
  }, []);

  const releaseMic = useCallback(() => {
    clearTimers();
    const recorder = recorderRef.current;
    recorderRef.current = null;
    if (recorder && recorder.state !== "inactive") {
      recorder.onstop = null;
      recorder.stop();
    }
    stopStream(streamRef.current);
    streamRef.current = null;
  }, [clearTimers]);

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      releaseMic();
    };
  }, [releaseMic]);

  const show = useCallback(
    (state: FlowState, resultId: string | null = null) => {
      releaseMic();
      if (aliveRef.current) setPhase({ name: "message", state, resultId });
    },
    [releaseMic],
  );

  const upload = useCallback(
    async (recorded: Blob) => {
      setPhase({ name: "processing" });
      let wav: Blob;
      let durationSec: number;
      try {
        ({ wav, durationSec } = await toWav16k(recorded));
      } catch {
        show("failed");
        return;
      }
      if (durationSec < MIN_ANSWER_SEC) {
        show("too_short");
        return;
      }

      const form = new FormData();
      form.append("audio", wav, "answer.wav");
      let body: UploadResponse | null = null;
      try {
        const response = await fetch("/api/diagnosis", { method: "POST", body: form });
        body = (await response.json()) as UploadResponse;
      } catch {
        body = null;
      }
      if (!aliveRef.current) return;

      if (!body) {
        show("unavailable");
      } else if (body.kind === "started") {
        router.replace(`/diagnosis/${body.resultId}`);
      } else if (body.state === "in_progress" && body.resultId) {
        router.replace(`/diagnosis/${body.resultId}?from=in_progress`);
      } else {
        show(body.state, body.resultId);
      }
    },
    [router, show],
  );

  const startRecording = useCallback(() => {
    clearTimers();
    const stream = streamRef.current;
    if (!stream) {
      show("unsupported");
      return;
    }

    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream);
    } catch {
      show("unsupported");
      return;
    }
    chunksRef.current = [];
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunksRef.current.push(event.data);
    };
    // Also fires if the browser stops the recording (tab hidden, device lost).
    recorder.onstop = () => {
      clearTimers();
      const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
      chunksRef.current = [];
      recorderRef.current = null;
      stopStream(streamRef.current);
      streamRef.current = null;
      if (aliveRef.current) void upload(blob);
    };
    recorder.onerror = () => show("unsupported");

    try {
      recorder.start();
    } catch {
      show("unsupported");
      return;
    }
    recorderRef.current = recorder;

    const startedAt = Date.now();
    setPhase({ name: "recording", elapsedSec: 0 });
    timerRef.current = setInterval(() => {
      setPhase({ name: "recording", elapsedSec: (Date.now() - startedAt) / 1000 });
    }, 250);
    stopTimeoutRef.current = setTimeout(() => {
      if (recorder.state !== "inactive") recorder.stop();
    }, MAX_ANSWER_SEC * 1000);
  }, [clearTimers, show, upload]);

  const stopRecording = useCallback(() => {
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") recorder.stop();
  }, []);

  // 질문 보기 / 다시 녹음하기 / 다시 시도하기: ask for the mic on the tap, so
  // the permission prompt never interrupts the countdown or the auto-start.
  const begin = useCallback(async () => {
    releaseMic();
    if (!isRecordingSupported()) {
      show("unsupported");
      return;
    }
    setPhase({ name: "requesting" });
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (error) {
      show(micErrorState(error));
      return;
    }
    if (!aliveRef.current) {
      stopStream(stream);
      return;
    }
    streamRef.current = stream;

    const endsAt = Date.now() + PREP_SEC * 1000;
    setPhase({ name: "prep", secondsLeft: PREP_SEC });
    timerRef.current = setInterval(() => {
      const left = Math.ceil((endsAt - Date.now()) / 1000);
      if (left <= 0) {
        startRecording();
      } else {
        setPhase({ name: "prep", secondsLeft: left });
      }
    }, 250);
  }, [releaseMic, show, startRecording]);

  switch (phase.name) {
    case "intro":
      return (
        <div className="space-y-6">
          <FreeNote />
          <PrimaryButton onClick={() => void begin()}>{COPY.page.startButton}</PrimaryButton>
          <Notes />
        </div>
      );

    case "requesting":
      return <QuestionCard />;

    case "prep":
      return (
        <div className="space-y-6">
          <QuestionCard />
          <div className="text-center">
            <p className="text-base font-semibold text-[#171719]">{COPY.prep.title}</p>
            <p className="mt-2 text-5xl font-extrabold tabular-nums text-[#171719]" aria-live="polite">
              {phase.secondsLeft}
            </p>
          </div>
          <PrimaryButton onClick={startRecording}>{COPY.prep.button}</PrimaryButton>
        </div>
      );

    case "recording":
      return (
        <div className="space-y-6">
          <QuestionCard />
          <div className="text-center">
            <p className="flex items-center justify-center gap-2 text-base font-semibold text-[#EF4532]">
              <span aria-hidden className="inline-block h-2.5 w-2.5 animate-pulse rounded-full bg-[#EF4532]" />
              {COPY.recording.title}
            </p>
            <p className="mt-2 text-5xl font-extrabold tabular-nums text-[#171719]">
              {formatElapsed(Math.min(phase.elapsedSec, MAX_ANSWER_SEC))}
            </p>
            <p className="mt-2 text-sm text-[#545454]">{COPY.recording.hint}</p>
          </div>
          <PrimaryButton onClick={stopRecording}>{COPY.recording.button}</PrimaryButton>
        </div>
      );

    case "processing":
      return <Message>{COPY.analyzing}</Message>;

    case "message":
      return <StateMessage state={phase.state} resultId={phase.resultId} onRetry={() => void begin()} />;
  }
}

function QuestionCard() {
  return (
    <div className="rounded-3xl bg-white px-5 py-6 shadow-sm">
      <p className="text-[13px] font-semibold text-[#676A77]">{COPY.question.label}</p>
      <p className="mt-2 text-lg font-bold leading-snug text-[#171719]">{COPY.question.text}</p>
    </div>
  );
}

export function StateMessage({
  state,
  resultId,
  onRetry,
  retryHref,
  reason,
}: {
  state: FlowState;
  resultId: string | null;
  onRetry?: () => void;
  retryHref?: string;
  reason?: string | null;
}) {
  const retry = (label: string) => (
    <PrimaryButton onClick={onRetry} href={onRetry ? undefined : retryHref}>
      {label}
    </PrimaryButton>
  );

  switch (state) {
    case "logged_out":
      return (
        <div className="space-y-6">
          <PrimaryButton href={LOGIN_HREF}>{COPY.page.loggedOutButton}</PrimaryButton>
          <p className="text-[13px] leading-relaxed text-[#676A77]">{COPY.page.appleNote}</p>
        </div>
      );
    case "free_used":
      return (
        <div className="space-y-4">
          <Message>{COPY.states.freeUsed}</Message>
          {resultId ? (
            <PrimaryButton href={`/diagnosis/${resultId}`}>{COPY.states.freeUsedButton}</PrimaryButton>
          ) : null}
          <AppCta />
        </div>
      );
    case "in_progress":
      return <Message>{COPY.states.inProgress}</Message>;
    case "daily_cap":
      return <Message>{COPY.states.dailyCap}</Message>;
    case "short_term_limit":
      return <Message>{COPY.states.shortTermLimit}</Message>;
    case "too_short":
      return (
        <div className="space-y-4">
          <Message>{COPY.tooShort.message}</Message>
          {retry(COPY.tooShort.button)}
        </div>
      );
    case "failed":
      return (
        <div className="space-y-4">
          <Message>
            <p>{COPY.states.failed}</p>
            {reason ? <p className="mt-2 text-sm text-[#676A77]">{reason}</p> : null}
          </Message>
          {retry(COPY.states.failedButton)}
        </div>
      );
    case "mic_denied":
      return (
        <div className="space-y-4">
          <Message>{COPY.states.micDenied}</Message>
          {onRetry ? <PrimaryButton onClick={onRetry}>{COPY.page.startButton}</PrimaryButton> : null}
        </div>
      );
    case "unsupported":
      return (
        <Message>
          {COPY.states.unsupported.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </Message>
      );
    case "not_found":
      return <Message>{COPY.result.notFound}</Message>;
    case "unavailable":
      return <Message>{COPY.states.unavailable}</Message>;
  }
}
