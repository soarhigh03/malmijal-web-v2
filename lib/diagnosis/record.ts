// Browser-only recording helpers for the web diagnosis.
//
// Record with MediaRecorder in whatever format the browser picks (webm/opus on
// Chrome, mp4/AAC on Safari), then decode with WebAudio and re-encode to the
// backend's format: 16 kHz, mono, 16-bit PCM WAV. Same approach as the admin
// QA console (malmijal-app backend/app/routers/qa_console_page.py toWav16k).

import { TARGET_SAMPLE_RATE, encodeWav } from "./wav";

type AudioContextCtor = typeof AudioContext;

function audioContextCtor(): AudioContextCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { AudioContext?: AudioContextCtor; webkitAudioContext?: AudioContextCtor };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

/** Everything the flow needs: secure context, mic, MediaRecorder, WebAudio. */
export function isRecordingSupported(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.isSecureContext === true &&
    typeof navigator.mediaDevices?.getUserMedia === "function" &&
    typeof MediaRecorder !== "undefined" &&
    audioContextCtor() !== null &&
    typeof OfflineAudioContext !== "undefined"
  );
}

export type MicError = "mic_denied" | "unsupported";

/** getUserMedia failure → UI state. */
export function micErrorState(error: unknown): MicError {
  const name = error instanceof DOMException || error instanceof Error ? error.name : "";
  return name === "NotAllowedError" || name === "SecurityError" || name === "PermissionDeniedError"
    ? "mic_denied"
    : "unsupported";
}

export function stopStream(stream: MediaStream | null | undefined): void {
  stream?.getTracks().forEach((track) => track.stop());
}

/** Recorded blob → backend WAV and its duration (from the rendered length). */
export async function toWav16k(blob: Blob): Promise<{ wav: Blob; durationSec: number }> {
  const Ctor = audioContextCtor();
  if (!Ctor) throw new Error("WebAudio unavailable");
  const encoded = await blob.arrayBuffer();
  const ctx = new Ctor();
  let decoded: AudioBuffer;
  try {
    decoded = await ctx.decodeAudioData(encoded);
  } finally {
    void ctx.close();
  }

  const frames = Math.max(1, Math.ceil(decoded.duration * TARGET_SAMPLE_RATE));
  // A mono destination down-mixes the source channels.
  const offline = new OfflineAudioContext(1, frames, TARGET_SAMPLE_RATE);
  const source = offline.createBufferSource();
  source.buffer = decoded;
  source.connect(offline.destination);
  source.start();
  const rendered = await offline.startRendering();
  const samples = rendered.getChannelData(0);

  return {
    wav: new Blob([encodeWav(samples, TARGET_SAMPLE_RATE)], { type: "audio/wav" }),
    durationSec: samples.length / TARGET_SAMPLE_RATE,
  };
}
