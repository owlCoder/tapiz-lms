import "dotenv/config";
import { serve } from "@hono/node-server";
import { app } from "./app";

const PORT = parseInt(process.env.PORT ?? "3005", 10);

serve({ fetch: app.fetch, port: PORT }, () => {
  console.log(`[Tapiz Mailbox Service] Running at http://localhost:${PORT}`);
  console.log(`[Tapiz Mailbox Service] Docs at      http://localhost:${PORT}/`);
});
