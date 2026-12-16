import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DEFAULT_AFTER_SIGN_IN, isSafeNextPath, safeNextPath } from "../lib/auth/redirect.ts";
import { detectInAppBrowser, kakaoOpenExternalUrl } from "../lib/diagnosis/in-app.ts";

describe("safeNextPath", () => {
  it("accepts same-site paths", () => {
    for (const ok of ["/", "/diagnosis", "/diagnosis/0b7c5f0e-8d0a-4c55-9a3e-1f2d3c4b5a69", "/a?b=c:d"]) {
      assert.equal(isSafeNextPath(ok), true, ok);
      assert.equal(safeNextPath(ok), ok);
    }
  });

  it("ignores anything else", () => {
    const bad = [
      null,
      undefined,
      "",
      "diagnosis",
      "//evil.com",
      "/\\evil.com",
      "/foo\\bar",
      "https://evil.com",
      "/javascript:alert(1)",
      "/x\u0000",
      "/x\ny",
    ];
    for (const value of bad) {
      assert.equal(isSafeNextPath(value), false, String(value));
      assert.equal(safeNextPath(value), DEFAULT_AFTER_SIGN_IN);
    }
  });
});

describe("detectInAppBrowser", () => {
  it("detects KakaoTalk and Instagram", () => {
    assert.equal(
      detectInAppBrowser(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 KAKAOTALK 10.8.5",
      ),
      "kakaotalk",
    );
    assert.equal(
      detectInAppBrowser(
        "Mozilla/5.0 (Linux; Android 14; SM-S918N Build/UP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0 Mobile Safari/537.36 Instagram 350.0.0.0.0 Android",
      ),
      "instagram",
    );
  });

  it("ignores normal browsers", () => {
    assert.equal(
      detectInAppBrowser(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
      ),
      null,
    );
    assert.equal(detectInAppBrowser(null), null);
  });

  it("builds the KakaoTalk external-browser URL", () => {
    assert.equal(
      kakaoOpenExternalUrl("https://malmijal.kr/diagnosis?a=1&b=2"),
      "kakaotalk://web/openExternal?url=https%3A%2F%2Fmalmijal.kr%2Fdiagnosis%3Fa%3D1%26b%3D2",
    );
  });
});
