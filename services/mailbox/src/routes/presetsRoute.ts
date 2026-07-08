import { Hono } from "hono";
import { PROVIDER_PRESETS } from "../core/providerPresets";

export const presetsRouter = new Hono();

presetsRouter.get("/", (c) => c.json({ presets: PROVIDER_PRESETS }));
