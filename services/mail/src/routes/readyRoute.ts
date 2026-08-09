import { Hono } from "hono";
import { verifySmtp } from "../core/mailer";

export function createReadyRouter(verify: () => Promise<boolean> = () => verifySmtp()): Hono {
  const router = new Hono();
  router.get("/", async (c) => {
    const smtp = await verify();
    const status = smtp ? "ready" : "not_ready";
    return c.json({ status, checks: { smtp } }, smtp ? 200 : 503);
  });
  return router;
}
