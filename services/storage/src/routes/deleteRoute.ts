import { Hono } from "hono";
import { deleteFile } from "../google/driveClient";

export const deleteRouter = new Hono();

deleteRouter.delete("/:fileId", async (c) => {
  const fileId = c.req.param("fileId");

  if (!fileId?.trim()) {
    return c.json({ error: "fileId je obavezan" }, 400);
  }

  try {
    await deleteFile(fileId);
    console.log(`[Storage] Deleted fileId=${fileId}`);
    return c.json({ success: true });
  } catch (err) {
    console.error("[Storage] Delete error:", err);
    return c.json(
      { error: "Greška pri brisanju fajla" },
      500,
    );
  }
});
