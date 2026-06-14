import { getAccessToken } from "./googleAuth";

const DRIVE_BASE    = "https://www.googleapis.com/drive/v3";
const UPLOAD_BASE   = "https://www.googleapis.com/upload/drive/v3";
const SMALL_LIMIT   = 5 * 1024 * 1024;   // 5 MB
const CHUNK_SIZE    = 10 * 1024 * 1024;  // 10 MiB

function getRootFolderId(): string {
  const id = process.env.GOOGLE_DRIVE_FOLDER_ID;
  if (!id) throw new Error("Missing GOOGLE_DRIVE_FOLDER_ID");
  return id;
}

async function authHeaders(): Promise<Record<string, string>> {
  const token = await getAccessToken();
  return { Authorization: `Bearer ${token}` };
}

function escapeDriveQueryValue(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

// Returns folder ID for the given path segments, creating folders as needed
export async function ensureFolder(folderPath: string): Promise<string> {
  const headers  = await authHeaders();
  const parts    = folderPath.split("/").filter(Boolean);
  let   parentId = getRootFolderId();

  for (const part of parts) {
    const q   = `name='${escapeDriveQueryValue(part)}' and mimeType='application/vnd.google-apps.folder' and '${escapeDriveQueryValue(parentId)}' in parents and trashed=false`;
    const url = `${DRIVE_BASE}/files?q=${encodeURIComponent(q)}&fields=files(id)`;
    const res = await fetch(url, { headers });
    if (!res.ok) throw new Error(`Drive folder search failed: ${await res.text()}`);

    const data = await res.json() as { files: { id: string }[] };
    if (data.files.length > 0) {
      parentId = data.files[0].id;
    } else {
      const createRes = await fetch(`${DRIVE_BASE}/files`, {
        method:  "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body:    JSON.stringify({
          name:     part,
          mimeType: "application/vnd.google-apps.folder",
          parents:  [parentId],
        }),
      });
      if (!createRes.ok) throw new Error(`Drive folder create failed: ${await createRes.text()}`);
      const created = await createRes.json() as { id: string };
      parentId = created.id;
    }
  }

  return parentId;
}

export interface DriveUploadResult {
  fileId:   string;
  fileName: string;
  size:     number;
}

export async function uploadFile(
  folderPath: string,
  fileName:   string,
  mimeType:   string,
  buffer:     Buffer,
  isPublic    = false,
): Promise<DriveUploadResult> {
  const folderId = await ensureFolder(folderPath);
  const headers  = await authHeaders();

  let fileId: string;
  if (buffer.byteLength <= SMALL_LIMIT) {
    fileId = await uploadMultipart(folderId, fileName, mimeType, buffer, headers);
  } else {
    fileId = await uploadResumable(folderId, fileName, mimeType, buffer, headers);
  }

  if (isPublic) {
    await setPublicRead(fileId, headers);
  }

  return { fileId, fileName, size: buffer.byteLength };
}

async function uploadMultipart(
  folderId: string,
  fileName: string,
  mimeType: string,
  buffer:   Buffer,
  headers:  Record<string, string>,
): Promise<string> {
  const metadata = JSON.stringify({ name: fileName, parents: [folderId] });
  const boundary = "----GoogleDriveBoundary";

  const body = Buffer.concat([
    Buffer.from(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n`),
    Buffer.from(metadata),
    Buffer.from(`\r\n--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`),
    buffer,
    Buffer.from(`\r\n--${boundary}--`),
  ]);

  const res = await fetch(`${UPLOAD_BASE}/files?uploadType=multipart&fields=id`, {
    method:  "POST",
    headers: {
      ...headers,
      "Content-Type": `multipart/related; boundary=${boundary}`,
    },
    body,
  });

  if (!res.ok) throw new Error(`Multipart upload failed (${res.status}): ${await res.text()}`);
  const item = await res.json() as { id: string };
  return item.id;
}

async function uploadResumable(
  folderId: string,
  fileName: string,
  mimeType: string,
  buffer:   Buffer,
  headers:  Record<string, string>,
): Promise<string> {
  // Start resumable session
  const sessionRes = await fetch(`${UPLOAD_BASE}/files?uploadType=resumable&fields=id`, {
    method:  "POST",
    headers: {
      ...headers,
      "Content-Type":  "application/json",
      "X-Upload-Content-Type":   mimeType,
      "X-Upload-Content-Length": String(buffer.byteLength),
    },
    body: JSON.stringify({ name: fileName, parents: [folderId] }),
  });

  if (!sessionRes.ok) throw new Error(`Resumable session failed: ${await sessionRes.text()}`);
  const uploadUrl = sessionRes.headers.get("Location");
  if (!uploadUrl) throw new Error("No Location header in resumable session response");

  const total  = buffer.byteLength;
  let   offset = 0;
  let   fileId = "";

  while (offset < total) {
    const end       = Math.min(offset + CHUNK_SIZE, total);
    const chunk     = buffer.slice(offset, end);
    const chunkSize = end - offset;

    const chunkRes = await fetch(uploadUrl, {
      method:  "PUT",
      headers: {
        "Content-Length": String(chunkSize),
        "Content-Range":  `bytes ${offset}-${end - 1}/${total}`,
        "Content-Type":   mimeType,
      },
      body: chunk,
    });

    if (chunkRes.status === 200 || chunkRes.status === 201) {
      const item = await chunkRes.json() as { id: string };
      fileId = item.id;
    } else if (chunkRes.status !== 308) {
      throw new Error(`Chunk upload failed at offset ${offset} (${chunkRes.status}): ${await chunkRes.text()}`);
    }

    offset = end;
  }

  if (!fileId) throw new Error("Resumable upload finished without returning file ID");
  return fileId;
}

async function setPublicRead(fileId: string, headers: Record<string, string>): Promise<void> {
  const res = await fetch(`${DRIVE_BASE}/files/${fileId}/permissions`, {
    method:  "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body:    JSON.stringify({ role: "reader", type: "anyone" }),
  });
  // Non-fatal: log but don't throw — file is uploaded, just not publicly readable
  if (!res.ok) {
    console.warn(`[Storage] Failed to set public permission on ${fileId}: ${res.status}`);
  }
}

export async function deleteFile(fileId: string): Promise<void> {
  const headers = await authHeaders();
  const res     = await fetch(`${DRIVE_BASE}/files/${fileId}`, {
    method: "DELETE",
    headers,
  });
  // 404 = already gone, treat as success
  if (!res.ok && res.status !== 404) {
    throw new Error(`Delete failed (${res.status}): ${await res.text()}`);
  }
}

export interface DriveDownloadResult {
  body: ArrayBuffer;
  contentType: string | null;
  contentDisposition: string | null;
  contentLength: string | null;
}

export async function downloadFile(fileId: string): Promise<DriveDownloadResult> {
  const headers = await authHeaders();
  const res = await fetch(`${DRIVE_BASE}/files/${fileId}?alt=media`, { headers });

  if (!res.ok) {
    throw new Error(`Drive download failed (${res.status}): ${await res.text()}`);
  }

  return {
    body: await res.arrayBuffer(),
    contentType: res.headers.get("content-type"),
    contentDisposition: res.headers.get("content-disposition"),
    contentLength: res.headers.get("content-length"),
  };
}

export async function getDownloadUrl(fileId: string): Promise<string> {
  return `/api/storage/download/content/${encodeURIComponent(fileId)}`;
}
