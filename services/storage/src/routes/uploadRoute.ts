import { Hono } from "hono";
import { uploadFile } from "../google/driveClient";

export const uploadRouter = new Hono();

const MAX_SIZE = 10 * 1024 * 1024; // 10 MB

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/zip",
  "application/x-zip-compressed",
  "text/plain",
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
]);

uploadRouter.post("/", async (c) => {
  let body: FormData;
  try {
    body = await c.req.formData();
  } catch {
    console.log("Neispravan multipart/form-data zahtev")
    return c.json({ error: "Neispravan multipart/form-data zahtev" }, 400);
  }

  const fileField   = body.get("file");
  const folderField = body.get("folder");

  if (!fileField || typeof fileField === "string") {
    console.log("Polje 'file' je obavezno i mora biti fajl");
    return c.json({ error: "Polje 'file' je obavezno i mora biti fajl" }, 400);
  }

  const file       = fileField as File;
  const rawFolder  = typeof folderField === "string" ? folderField.trim() : "";
  const folderPath = rawFolder || "posts";

  const ALLOWED_FOLDER_PREFIXES = ["posts", "materials", "practical-activities", "submissions"];
  const folderRoot = folderPath.split("/")[0];
  if (!ALLOWED_FOLDER_PREFIXES.includes(folderRoot)) {
    return c.json({ error: "Folder putanja nije dozvoljena" }, 400);
  }

  const isPublicField = body.get("isPublic");
  const isPublic = isPublicField === "true";

  if (file.size > MAX_SIZE) {
    return c.json({ error: "Fajl ne sme biti veći od 10 MB" }, 400);
  }

  const mimeType = file.type || "application/octet-stream";

  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    return c.json({ error: "Tip fajla nije dozvoljen" }, 415);
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  try {
    const result = await uploadFile(folderPath, file.name, mimeType, buffer, isPublic);
    console.log(`[Storage] Uploaded '${file.name}' → ${result.fileId}`);
    return c.json({
      fileId:   result.fileId,
      fileName: result.fileName,
      mimeType,
      size:     result.size,
    }, 201);
  } catch (err) {
    console.error("[Storage] Upload error:", err);
    return c.json(
      { error: "Greška pri upload-u fajla" },
      500,
    );
  }
});
