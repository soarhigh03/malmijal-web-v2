// WAV encoding and header checks for the web diagnosis upload.
//
// The backend (malmijal-app backend/app/routers/web_diagnosis.py) accepts only
// WAV, PCM 16-bit, mono, 16 kHz, 3–90 s, at most 3,000,000 bytes. The app
// records the same format. Ported from the admin QA console's encodeWav
// (backend/app/routers/qa_console_page.py).
//
// Pure module: no DOM, no Node APIs. Unit tested with node --test.

export const TARGET_SAMPLE_RATE = 16_000;
/** Client minimum. The backend's pipeline rejects speech under 5 s. */
export const MIN_ANSWER_SEC = 5;
/** Recording auto-stops here (same as the app's onboarding). */
export const MAX_ANSWER_SEC = 60;
/** Prep countdown before recording starts (same as the app's onboarding). */
export const PREP_SEC = 15;
/** Backend limits. */
export const BACKEND_MAX_SEC = 90;
export const MAX_UPLOAD_BYTES = 3_000_000;

export const WAV_HEADER_BYTES = 44;

/** Float samples in [-1, 1] → 16-bit PCM mono WAV (canonical 44-byte header). */
export function encodeWav(samples: Float32Array, sampleRate: number): ArrayBuffer {
  const dataBytes = samples.length * 2;
  const buffer = new ArrayBuffer(WAV_HEADER_BYTES + dataBytes);
  const view = new DataView(buffer);
  const writeAscii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
  };

  writeAscii(0, "RIFF");
  view.setUint32(4, 36 + dataBytes, true);
  writeAscii(8, "WAVE");
  writeAscii(12, "fmt ");
  view.setUint32(16, 16, true); // fmt chunk size
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // channels
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byte rate = rate × channels × 2
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeAscii(36, "data");
  view.setUint32(40, dataBytes, true);

  let offset = WAV_HEADER_BYTES;
  for (let i = 0; i < samples.length; i++) {
    const raw = samples[i];
    const s = Number.isFinite(raw) ? Math.max(-1, Math.min(1, raw)) : 0;
    view.setInt16(offset, s < 0 ? Math.round(s * 0x8000) : Math.round(s * 0x7fff), true);
    offset += 2;
  }
  return buffer;
}

export type WavInfo = {
  audioFormat: number;
  channels: number;
  sampleRate: number;
  bitsPerSample: number;
  dataBytes: number;
  durationSec: number;
};

/** Reads a RIFF/WAVE header, walking chunks to find fmt and data. Null if not a WAV. */
export function parseWavHeader(bytes: Uint8Array): WavInfo | null {
  if (bytes.byteLength < WAV_HEADER_BYTES) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const ascii = (offset: number) =>
    String.fromCharCode(
      view.getUint8(offset),
      view.getUint8(offset + 1),
      view.getUint8(offset + 2),
      view.getUint8(offset + 3),
    );
  if (ascii(0) !== "RIFF" || ascii(8) !== "WAVE") return null;

  let fmt: Omit<WavInfo, "dataBytes" | "durationSec"> | null = null;
  let offset = 12;
  while (offset + 8 <= bytes.byteLength) {
    const id = ascii(offset);
    const size = view.getUint32(offset + 4, true);
    const body = offset + 8;
    if (id === "fmt ") {
      if (size < 16 || body + 16 > bytes.byteLength) return null;
      fmt = {
        audioFormat: view.getUint16(body, true),
        channels: view.getUint16(body + 2, true),
        sampleRate: view.getUint32(body + 4, true),
        bitsPerSample: view.getUint16(body + 14, true),
      };
    } else if (id === "data") {
      if (!fmt) return null;
      const dataBytes = Math.min(size, bytes.byteLength - body);
      const bytesPerSecond = fmt.sampleRate * fmt.channels * (fmt.bitsPerSample / 8);
      return {
        ...fmt,
        dataBytes,
        durationSec: bytesPerSecond > 0 ? dataBytes / bytesPerSecond : 0,
      };
    }
    offset = body + size + (size % 2); // chunks are word-aligned
  }
  return null;
}

/** True if the WAV is the exact format the backend accepts. */
export function isBackendWavFormat(info: WavInfo): boolean {
  return (
    info.audioFormat === 1 &&
    info.channels === 1 &&
    info.sampleRate === TARGET_SAMPLE_RATE &&
    info.bitsPerSample === 16
  );
}

/** m:ss, like the app's recording timer. */
export function formatElapsed(totalSec: number): string {
  const sec = Math.max(0, Math.floor(totalSec));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}
