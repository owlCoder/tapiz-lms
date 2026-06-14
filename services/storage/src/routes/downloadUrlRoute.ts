import { Hono } from "hono";
import { downloadFile, getDownloadUrl } from "../google/driveClient";

export const downloadUrlRouter = new Hono();

downloadUrlRouter.get("/:fileId", async (c) => {
  const fileId = c.req.param("fileId");

  if (!fileId?.trim()) {
    return c.json({ error: "fileId je obavezan" }, 400);
  }

  try {
    const url = await getDownloadUrl(fileId);
    const absoluteUrl = url.startsWith("http") ? url : `${new URL(c.req.url).origin}${url}`;
    return c.json({ url: absoluteUrl });
  } catch (err) {
    console.error("[Storage] Download URL error:", err);
    return c.json(
      { error: "Greška pri dobijanju download linka" },
      500,
    );
  }
});

downloadUrlRouter.get("/content/:fileId", async (c) => {
  const fileId = c.req.param("fileId");

  if (!fileId?.trim()) {
    return c.json({ error: "fileId je obavezan" }, 400);
  }

  try {
    const file = await downloadFile(fileId);
    const headers = new Headers();
    headers.set("Content-Type", file.contentType ?? "application/octet-stream");
    if (file.contentDisposition) headers.set("Content-Disposition", file.contentDisposition);
    if (file.contentLength) headers.set("Content-Length", file.contentLength);
    headers.set("Cache-Control", "private, max-age=300");

    return new Response(file.body, {
      status: 200,
      headers,
    });
  } catch (err) {
    console.error("[Storage] File download error:", err);
    return c.json(
      { error: "Greška pri preuzimanju fajla" },
      500,
    );
  }
});
