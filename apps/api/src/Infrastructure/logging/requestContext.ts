import { AsyncLocalStorage } from "node:async_hooks";

export interface RequestContext {
  correlationId: string;
}

const storage = new AsyncLocalStorage<RequestContext>();

/** Runs `fn` with the given request context bound for the duration of the async call. */
export function runWithRequestContext<T>(context: RequestContext, fn: () => T): T {
  return storage.run(context, fn);
}

/** Returns the correlation id for the current async request scope, or undefined outside a request. */
export function getCorrelationId(): string | undefined {
  return storage.getStore()?.correlationId;
}
