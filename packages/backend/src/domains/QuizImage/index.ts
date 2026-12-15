import { randomUUID } from "node:crypto";
import { QUIZ_IMAGE_TYPES, type QuizImageMimeType } from "./imageType.js";

/** 画像を表示する場所。問題文の画像は未対応。 */
export const QUIZ_IMAGE_ROLES = ["answer"] as const;
export type QuizImageRole = (typeof QUIZ_IMAGE_ROLES)[number];

/** 1 問・1 つの role あたりの上限枚数。 */
export const MAX_QUIZ_IMAGES_PER_ROLE = 4;

/**
 * 1 枚あたりの上限サイズ。API 全体の上限（5 MiB）より小さくし、
 * multipart の区切りなどを含めても全体の上限に先に当たらないようにする。
 */
export const MAX_QUIZ_IMAGE_BYTES = 4 * 1024 * 1024;

/** クイズに添付した 1 枚の画像。ファイル本体はストレージに、この情報は DB に置く。 */
export default class QuizImage {
  private constructor(
    private _imageId: string,
    private _qid: string,
    private _role: QuizImageRole,
    private _position: number,
    private _fileName: string,
    private _mimeType: QuizImageMimeType,
  ) {}

  /** 新しい画像。ID とファイル名はサーバーで生成し、利用者が付けた名前は使わない。 */
  static create(
    qid: string,
    role: QuizImageRole,
    position: number,
    mimeType: QuizImageMimeType,
  ): QuizImage {
    const imageId = randomUUID();
    return new QuizImage(
      imageId,
      qid,
      role,
      position,
      `${imageId}.${QUIZ_IMAGE_TYPES[mimeType]}`,
      mimeType,
    );
  }

  static reconstruct(
    imageId: string,
    qid: string,
    role: QuizImageRole,
    position: number,
    fileName: string,
    mimeType: QuizImageMimeType,
  ): QuizImage {
    return new QuizImage(imageId, qid, role, position, fileName, mimeType);
  }

  get imageId(): string {
    return this._imageId;
  }

  get qid(): string {
    return this._qid;
  }

  get role(): QuizImageRole {
    return this._role;
  }

  get position(): number {
    return this._position;
  }

  get fileName(): string {
    return this._fileName;
  }

  get mimeType(): QuizImageMimeType {
    return this._mimeType;
  }
}
