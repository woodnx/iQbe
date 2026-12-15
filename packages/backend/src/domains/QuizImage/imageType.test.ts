import { detectQuizImageType } from "./imageType.js";

const bytes = (...parts: (string | number[])[]) =>
  new Uint8Array(
    parts.flatMap((part) =>
      typeof part === "string"
        ? [...part].map((char) => char.charCodeAt(0))
        : part,
    ),
  );

describe("detectQuizImageType", () => {
  it("先頭バイトから PNG・JPEG・GIF・WebP を判定する", () => {
    expect(detectQuizImageType(bytes([0x89], "PNG\r\n", [0x1a, 0x0a, 0]))).toBe(
      "image/png",
    );
    expect(detectQuizImageType(bytes([0xff, 0xd8, 0xff, 0xe0]))).toBe(
      "image/jpeg",
    );
    expect(detectQuizImageType(bytes("GIF87a"))).toBe("image/gif");
    expect(detectQuizImageType(bytes("GIF89a"))).toBe("image/gif");
    expect(detectQuizImageType(bytes("RIFF", [0, 0, 0, 0], "WEBPVP8 "))).toBe(
      "image/webp",
    );
  });

  it("SVG・テキスト・途中で切れたファイル・WebP 以外の RIFF は受け付けない", () => {
    expect(detectQuizImageType(bytes("<svg xmlns="))).toBeNull();
    expect(detectQuizImageType(bytes("hello"))).toBeNull();
    expect(detectQuizImageType(bytes([0x89], "PNG"))).toBeNull();
    expect(detectQuizImageType(new Uint8Array())).toBeNull();
    expect(
      detectQuizImageType(bytes("RIFF", [0, 0, 0, 0], "WAVEfmt ")),
    ).toBeNull();
  });
});
