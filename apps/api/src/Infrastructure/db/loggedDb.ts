import type { Db } from "./index";
import type { ILogger } from "../../Domain/ports/ILogger";
import { getAppLogger } from "../logging/appLogger";

const WRAPPED = Symbol("logged-db-wrapped");
const proxyCache = new WeakMap<object, object>();

function isObjectLike(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function wrapAny<T>(value: T, repoName: string, logger: ILogger): T {
  if (!isObjectLike(value) && typeof value !== "function") return value;
  const candidate = value as Record<string | symbol, unknown>;
  if (candidate[WRAPPED]) return value;
  const objectValue = value as unknown as object;
  // Drizzle query builders mutate and return `this` from each chain step, so one cached proxy ends
  // up shared across every step and the `then` interception below is skipped — which silently lost
  // the error from any awaited builder. Only cache non-thenables (the stable `db`/table objects);
  // builders are cheap to re-wrap and must be wrapped freshly. The WRAPPED guard above (not this
  // cache) is what prevents recursive re-wrapping.
  const isThenable = typeof candidate.then === "function";
  const cached = isThenable ? undefined : proxyCache.get(objectValue);
  if (cached) return cached as T;

  const proxy = new Proxy(value as object, {
    get(target, prop, receiver) {
      const raw = Reflect.get(target, prop, receiver);
      if (typeof raw !== "function") return wrapAny(raw, repoName, logger);

      // `then` is the seam where a drizzle query builder is finally executed. Intercepting it (in
      // addition to real Promises) is what makes async DB failures observable: builders are
      // thenable but NOT `instanceof Promise`, so a plain `result instanceof Promise` check missed
      // every awaited query — which is why a failing UPDATE surfaced as a bare 500 with no log.
      // The builder itself is still returned wrapped (never consumed), so `.from().where()` chains
      // keep working; only the eventual settlement is observed.
      if (prop === "then") {
        return (onFulfilled?: (v: unknown) => unknown, onRejected?: (e: unknown) => unknown) =>
          Reflect.apply(raw, target, [
            onFulfilled,
            (err: unknown) => {
              logger.error(`[${repoName}] DB operation failed`, err);
              if (onRejected) return onRejected(err);
              throw err;
            },
          ]);
      }

      return (...args: unknown[]) => {
        try {
          const result = Reflect.apply(raw, target, args);
          if (result instanceof Promise) {
            return result.catch((err) => {
              logger.error(`[${repoName}] DB operation failed`, err);
              throw err;
            });
          }
          // Chain steps like `.limit()`/`.where()` mutate and return the RAW `this`, which would
          // hand back an unproxied builder and drop the `then` interception for the rest of the
          // chain. Re-return the proxy so the whole chain stays observable.
          if (result === target) return proxy;
          return wrapAny(result, repoName, logger);
        } catch (err) {
          logger.error(`[${repoName}] DB operation failed`, err);
          throw err;
        }
      };
    },
  });

  Object.defineProperty(proxy, WRAPPED, { value: true, enumerable: false });
  if (!isThenable) proxyCache.set(objectValue, proxy as object);
  return proxy as T;
}

export function withRepositoryDbLogger(db: Db, repoName: string, logger: ILogger = getAppLogger()): Db {
  return wrapAny(db, repoName, logger);
}
