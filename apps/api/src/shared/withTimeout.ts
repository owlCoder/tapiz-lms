/**
 * Reject if the promise does not settle within `ms`. The underlying operation
 * is NOT cancelled — callers must be safe to abandon (idempotent flushes,
 * lock-guarded work) so a later run can pick it up.
 */
export function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    if (timer.unref) timer.unref();
    promise.then(
      (value) => { clearTimeout(timer); resolve(value); },
      (err) => { clearTimeout(timer); reject(err); },
    );
  });
}
