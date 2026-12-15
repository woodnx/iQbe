import type { Context } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import type { ErrorCode } from "@/shared/ErrorCode.js";
import type { ErrorDetail } from "@/shared/Result.js";

/**
 * ユースケースの業務エラーを、API ごとに決めたステータスで返す。
 * 同じコードでも API によってステータスを変えられるよう、対応表は呼び出し側が渡す。
 * 対応表はユースケースが返しうるコードをすべて持つ必要があり、書き忘れは型エラーになる。
 */
export function respondError<
  C extends ErrorCode,
  M extends Readonly<Record<C, ContentfulStatusCode>>,
>(c: Context, error: ErrorDetail<C>, statusOf: M) {
  return c.json(error, statusOf[error.code]);
}
