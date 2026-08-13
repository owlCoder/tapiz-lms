import { createMiddleware } from "hono/factory";
import { runWithRequestContext } from "../../Infrastructure/logging/requestContext";

export const CORRELATION_ID_HEADER = "x-request-id";
const SAFE_CORRELATION_ID = /^[A-Za-z0-9._:-]{1,128}$/;

// Expose the correlation id on the Hono context (c.get("correlationId")) with proper typing.
declare module "hono" {
  interface ContextVariableMap {
    correlationId: string;
  }
}

/**
 * Reads an inbound `x-request-id` / `x-correlation-id` header (or generates a UUID),
 * stores it on the context, echoes it back as a response header, and binds it to the
 * async request scope so logger calls within the request include `correlationId`.
 */
export const correlationId = createMiddleware(async (c, next) => {
  const incoming = c.req.header("x-request-id") ?? c.req.header("x-correlation-id");
  // Request ids are reflected in a response header and attached to every application log.
  // Keep useful upstream ids, but do not let arbitrary/unbounded attacker input enter either sink.
  const id = incoming && SAFE_CORRELATION_ID.test(incoming) ? incoming : crypto.randomUUID();

  c.set("correlationId", id);
  c.header(CORRELATION_ID_HEADER, id);

  await runWithRequestContext({ correlationId: id }, () => next());
});
