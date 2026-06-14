import "dotenv/config";
import type { IncomingMessage, ServerResponse } from "http";
import { Readable } from "stream";
import { app } from "../src/app";

export const config = {
  runtime: "nodejs",
  api: { bodyParser: false },
};

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const proto = (req.headers["x-forwarded-proto"] as string) ?? "https";
  const host  = req.headers.host ?? "localhost";
  const url   = `${proto}://${host}${req.url}`;

  const body = await new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => chunks.push(chunk));
    req.on("end",  () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });

  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (value === undefined) continue;
    if (Array.isArray(value)) value.forEach((v) => headers.append(key, v));
    else headers.set(key, value);
  }

  const method = req.method ?? "GET";
  const webReq = new Request(url, {
    method,
    headers,
    body: method === "GET" || method === "HEAD" ? undefined : new Uint8Array(body),
  });

  const webRes      = await app.fetch(webReq);
  const outHeaders: Record<string, string> = {};
  webRes.headers.forEach((value, key) => { outHeaders[key] = value; });
  res.writeHead(webRes.status, outHeaders);

  if (!webRes.body) {
    res.end();
    return;
  }

  await new Promise<void>((resolve, reject) => {
    const stream = Readable.fromWeb(webRes.body as any);
    stream.on("error", reject);
    res.on("error", reject);
    res.on("finish", resolve);
    stream.pipe(res);
  });
}
