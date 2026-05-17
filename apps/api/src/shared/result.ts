export type Result<T, E = string> =
  | { ok: true; value: T }
  | { ok: false; error: E; statusCode: number };

export function Ok<T>(value: T): Result<T, never> {
  return { ok: true, value };
}

export function Err<E = string>(error: E, statusCode = 500): Result<never, E> {
  return { ok: false, error, statusCode };
}

export function isOk<T, E>(result: Result<T, E>): result is { ok: true; value: T } {
  return result.ok === true;
}

export function isErr<T, E>(result: Result<T, E>): result is { ok: false; error: E; statusCode: number } {
  return result.ok === false;
}
