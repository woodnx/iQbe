/** 受け付ける画像の形式と、保存するファイルの拡張子。SVG はスクリプトを含められるため受け付けない。 */
export const QUIZ_IMAGE_TYPES = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/gif": "gif",
  "image/webp": "webp",
} as const;

export type QuizImageMimeType = keyof typeof QUIZ_IMAGE_TYPES;

const startsWith = (bytes: Uint8Array, signature: number[], offset = 0) =>
  bytes.length >= offset + signature.length &&
  signature.every((byte, index) => bytes[offset + index] === byte);

const ascii = (text: string) => [...text].map((char) => char.charCodeAt(0));

/**
 * ファイルの先頭バイト（マジックナンバー）から画像の形式を判定する。
 * ブラウザが申告する Content-Type は偽装できるため使わない。対応外なら null。
 */
export function detectQuizImageType(
  bytes: Uint8Array,
): QuizImageMimeType | null {
  if (startsWith(bytes, [0x89, ...ascii("PNG\r\n"), 0x1a, 0x0a]))
    return "image/png";
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(bytes, ascii("GIF87a")) || startsWith(bytes, ascii("GIF89a")))
    return "image/gif";
  if (startsWith(bytes, ascii("RIFF")) && startsWith(bytes, ascii("WEBP"), 8))
    return "image/webp";
  return null;
}
