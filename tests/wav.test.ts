import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  MAX_UPLOAD_BYTES,
  TARGET_SAMPLE_RATE,
  WAV_HEADER_BYTES,
  encodeWav,
  formatElapsed,
  isBackendWavFormat,
  parseWavHeader,
} from "../lib/diagnosis/wav.ts";

function ascii(view: DataView, offset: number): string {
  return String.fromCharCode(
    view.getUint8(offset),
    view.getUint8(offset + 1),
    view.getUint8(offset + 2),
    view.getUint8(offset + 3),
  );
}

describe("encodeWav", () => {
  it("writes a canonical 16 kHz mono 16-bit PCM RIFF header", () => {
    const samples = new Float32Array(1600); // 0.1 s
    const view = new DataView(encodeWav(samples, TARGET_SAMPLE_RATE));

    assert.equal(ascii(view, 0), "RIFF");
    assert.equal(view.getUint32(4, true), 36 + 1600 * 2);
    assert.equal(ascii(view, 8), "WAVE");
    assert.equal(ascii(view, 12), "fmt ");
    assert.equal(view.getUint32(16, true), 16);
    assert.equal(view.getUint16(20, true), 1, "PCM");
    assert.equal(view.getUint16(22, true), 1, "mono");
    assert.equal(view.getUint32(24, true), 16_000, "sample rate");
    assert.equal(view.getUint32(28, true), 32_000, "byte rate");
    assert.equal(view.getUint16(32, true), 2, "block align");
    assert.equal(view.getUint16(34, true), 16, "bits per sample");
    assert.equal(ascii(view, 36), "data");
    assert.equal(view.getUint32(40, true), 1600 * 2);
  });

  it("has byte length 44 + 2 × samples", () => {
    for (const n of [0, 1, 3, 16_000]) {
      assert.equal(encodeWav(new Float32Array(n), TARGET_SAMPLE_RATE).byteLength, WAV_HEADER_BYTES + 2 * n);
    }
  });

  it("is 1,920,044 bytes for 60 s, under the backend limit", () => {
    const bytes = encodeWav(new Float32Array(60 * TARGET_SAMPLE_RATE), TARGET_SAMPLE_RATE).byteLength;
    assert.equal(bytes, 1_920_044);
    assert.ok(bytes < MAX_UPLOAD_BYTES);
  });

  it("converts, clamps and signs samples", () => {
    const view = new DataView(
      encodeWav(new Float32Array([0, 1, -1, 0.5, -0.5, 2, -2, Number.NaN]), TARGET_SAMPLE_RATE),
    );
    const at = (i: number) => view.getInt16(WAV_HEADER_BYTES + i * 2, true);
    assert.equal(at(0), 0);
    assert.equal(at(1), 32767);
    assert.equal(at(2), -32768);
    assert.equal(at(3), 16384);
    assert.equal(at(4), -16384);
    assert.equal(at(5), 32767, "clamped high");
    assert.equal(at(6), -32768, "clamped low");
    assert.equal(at(7), 0, "NaN → silence");
  });
});

describe("parseWavHeader", () => {
  it("reads back what encodeWav wrote", () => {
    const wav = new Uint8Array(encodeWav(new Float32Array(5 * TARGET_SAMPLE_RATE), TARGET_SAMPLE_RATE));
    const info = parseWavHeader(wav);
    assert.ok(info);
    assert.equal(info.durationSec, 5);
    assert.equal(info.dataBytes, 5 * 32_000);
    assert.ok(isBackendWavFormat(info));
  });

  it("skips extra chunks before data", () => {
    const base = new Uint8Array(encodeWav(new Float32Array(16_000), TARGET_SAMPLE_RATE));
    // Insert a 4-byte "LIST" chunk between fmt and data.
    const extra = new Uint8Array([0x4c, 0x49, 0x53, 0x54, 4, 0, 0, 0, 1, 2, 3, 4]);
    const out = new Uint8Array(base.length + extra.length);
    out.set(base.subarray(0, 36), 0);
    out.set(extra, 36);
    out.set(base.subarray(36), 36 + extra.length);
    const info = parseWavHeader(out);
    assert.ok(info);
    assert.equal(info.durationSec, 1);
  });

  it("rejects non-WAV and other formats", () => {
    assert.equal(parseWavHeader(new Uint8Array(10)), null);
    assert.equal(parseWavHeader(new TextEncoder().encode("x".repeat(100))), null);

    const stereo = new Uint8Array(encodeWav(new Float32Array(32), 44_100));
    new DataView(stereo.buffer).setUint16(22, 2, true);
    const info = parseWavHeader(stereo);
    assert.ok(info);
    assert.equal(isBackendWavFormat(info), false);
  });
});

describe("formatElapsed", () => {
  it("formats m:ss like the app", () => {
    assert.equal(formatElapsed(0), "0:00");
    assert.equal(formatElapsed(9.9), "0:09");
    assert.equal(formatElapsed(60), "1:00");
  });
});
