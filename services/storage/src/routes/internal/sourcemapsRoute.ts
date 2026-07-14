import { Hono } from "hono";
import { getDefaultProvider } from "../../providers/ProviderRegistry";

/**
 * Internal-only plane for Tapiz Sentinel's source-map storage. Deliberately
 * bypasses the v2 uploads flow (init session -> complete, quota/scope by
 * institution): source maps aren't an institution's file, they're a
 * project+release build artifact with no owner/quota concept, so forcing them
 * through the institutional model would mean inventing a fake tenant for no
 * benefit. This is a thin raw put/get/delete over the default provider,
 * authenticated by a dedicated shared secret (never the public v2 API key or
 * the retention/jobs CRON_SECRET — a leaked token here should only ever be
 * able to touch sourcemaps/**, so its blast radius is scoped by convention:
 * every key this route touches MUST live under the sourcemaps/ prefix).
 */
export const sourcemapsRouter = new Hono();

function authorized(req: Request): boolean {
  const secret = process.env.SOURCEMAP_UPLOAD_TOKEN;
  const provided = req.headers.get("x-sourcemap-token");
  return Boolean(secret) && provided === secret;
}

function keyFor(project: string, release: string, bundlePath: string): string {
  // bundlePath arrives as a stack-frame-style path (e.g. "/_next/static/chunks/8472.js");
  // strip leading slashes so it composes cleanly into the storage key.
  const cleanBundlePath = bundlePath.replace(/^\/+/, "");
  return `sourcemaps/${project}/${release}/${cleanBundlePath}.map`;
}

// Hono v4's plain `*` wildcard segment is NOT retrievable via c.req.param("*")
// in this version (verified empirically — it comes back undefined). A named
// catch-all param (`:path{.+}`) is what actually captures the rest of the path.
sourcemapsRouter.put("/:project/:release/:path{.+}", async (c) => {
  if (!authorized(c.req.raw)) return c.json({ error: "Unauthorized" }, 401);

  const project = c.req.param("project");
  const release = c.req.param("release");
  const bundlePath = c.req.param("path") ?? "";
  if (!project || !release || !bundlePath) {
    return c.json({ error: "project, release i bundle path su obavezni" }, 400);
  }

  const body = Buffer.from(await c.req.arrayBuffer());
  if (body.length === 0) {
    return c.json({ error: "Prazan sadržaj" }, 400);
  }

  const key = keyFor(project, release, bundlePath);
  const provider = await getDefaultProvider();
  const result = await provider.put(key, body, { contentType: "application/json" });

  return c.json({ storageKey: key, size: result.size, etag: result.etag }, 201);
});

sourcemapsRouter.get("/:project/:release/:path{.+}", async (c) => {
  if (!authorized(c.req.raw)) return c.json({ error: "Unauthorized" }, 401);

  const project = c.req.param("project");
  const release = c.req.param("release");
  const bundlePath = c.req.param("path") ?? "";
  if (!project || !release || !bundlePath) {
    return c.json({ error: "project, release i bundle path su obavezni" }, 400);
  }

  const key = keyFor(project, release, bundlePath);
  const provider = await getDefaultProvider();
  try {
    const obj = await provider.get(key);
    return new Response(obj.body, {
      status: 200,
      headers: { "content-type": obj.contentType ?? "application/json" },
    });
  } catch {
    return c.json({ error: "Source map nije pronađena" }, 404);
  }
});

sourcemapsRouter.delete("/:project/:release/:path{.+}", async (c) => {
  if (!authorized(c.req.raw)) return c.json({ error: "Unauthorized" }, 401);

  const project = c.req.param("project");
  const release = c.req.param("release");
  const bundlePath = c.req.param("path") ?? "";
  if (!project || !release || !bundlePath) {
    return c.json({ error: "project, release i bundle path su obavezni" }, 400);
  }

  const key = keyFor(project, release, bundlePath);
  const provider = await getDefaultProvider();
  await provider.delete(key);
  return c.json({ success: true });
});
