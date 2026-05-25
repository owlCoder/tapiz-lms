import type { Db } from "@Infrastructure/db/index";
import { getAppLogger } from "@Infrastructure/logging/appLogger";

const WRAPPED = Symbol("logged-db-wrapped");
const proxyCache = new WeakMap<object, object>();

function isObjectLike(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function wrapAny<T>(value: T, repoName: string): T {
  if (!isObjectLike(value) && typeof value !== "function") return value;
  const candidate = value as Record<string | symbol, unknown>;
  if (candidate[WRAPPED]) return value;
  const objectValue = value as unknown as object;
  const cached = proxyCache.get(objectValue);
  if (cached) return cached as T;

  const proxy = new Proxy(value as object, {
    get(target, prop, receiver) {
      const raw = Reflect.get(target, prop, receiver);
      if (typeof raw !== "function") return wrapAny(raw, repoName);

      return (...args: unknown[]) => {
        try {
          const result = Reflect.apply(raw, target, args);
          if (result && typeof (result as Promise<unknown>).then === "function") {
            return (result as Promise<unknown>).catch((err) => {
              getAppLogger().error(`[${repoName}] DB operation failed`, err);
              throw err;
            });
          }
          return wrapAny(result, repoName);
        } catch (err) {
          getAppLogger().error(`[${repoName}] DB operation failed`, err);
          throw err;
        }
      };
    },
  });

  Object.defineProperty(proxy, WRAPPED, { value: true, enumerable: false });
  proxyCache.set(objectValue, proxy as object);
  return proxy as T;
}

export function withRepositoryDbLogger(db: Db, repoName: string): Db {
  return wrapAny(db, repoName);
}
