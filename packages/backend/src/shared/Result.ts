import type { ErrorCode } from "./ErrorCode";

export type ErrorDetail<C extends ErrorCode> = {
  code: C;
  message: string;
};

export type Result<T, C extends ErrorCode = never> =
  | { ok: true; data: T }
  | { ok: false; error: ErrorDetail<C> };

export const Result = {
  success<T>(data: T): Result<T> {
    return { ok: true, data };
  },

  failure<C extends ErrorCode>(code: C, message: string): Result<never, C> {
    return { ok: false, error: { code, message } };
  },
};
