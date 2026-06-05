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
  const cached = proxyCache.get(objectValue);
  if (cached) return cached as T;

  const proxy = new Proxy(value as object, {
    get(target, prop, receiver) {
      const raw = Reflect.get(target, prop, receiver);
      if (typeof raw !== "function") return wrapAny(raw, repoName, logger);

      return (...args: unknown[]) => {
        try {
          const result = Reflect.apply(raw, target, args);
          // Only genuine Promises are unwrapped for error logging. Drizzle query
          // builders are thenable (PromiseLike) but NOT instanceof Promise; treating
          // them as promises here would consume the builder and break chaining
          // (e.g. `.from(...).where(...)` -> "where is not a function").
          if (result instanceof Promise) {
            return result.catch((err) => {
              logger.error(`[${repoName}] DB operation failed`, err);
              throw err;
            });
          }
          return wrapAny(result, repoName, logger);
        } catch (err) {
          logger.error(`[${repoName}] DB operation failed`, err);
          throw err;
        }
      };
    },
  });

  Object.defineProperty(proxy, WRAPPED, { value: true, enumerable: false });
  proxyCache.set(objectValue, proxy as object);
  return proxy as T;
}

export function withRepositoryDbLogger(db: Db, repoName: string, logger: ILogger = getAppLogger()): Db {
  return wrapAny(db, repoName, logger);
}
