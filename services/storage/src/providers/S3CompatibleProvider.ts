/**
 * S3CompatibleProvider — one class covers R2/B2/S3/Wasabi/MinIO, per
 * planstorage.md section 5. Provider identity/endpoint/bucket come from the
 * `storage_providers` DB row; credentials come from env vars named by
 * `credentials_ref` (never stored in the DB).
 *
 * R2 and MinIO both need `forcePathStyle: true` (virtual-hosted-style bucket
 * URLs don't resolve the same way against non-AWS endpoints); real AWS S3
 * works fine with path-style too, so we default it on whenever a custom
 * `endpoint` is configured and leave it off only for bare AWS S3 (no
 * endpoint override).
 */
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
  CreateMultipartUploadCommand,
  UploadPartCommand,
  CompleteMultipartUploadCommand,
  AbortMultipartUploadCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import type { StorageProvider, PutResult, ObjectStream } from "./StorageProvider";

export interface S3ProviderConfig {
  id: string;
  endpoint?: string | null;
  region?: string | null;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  forcePathStyle?: boolean;
}

export class S3CompatibleProvider implements StorageProvider {
  readonly id: string;
  private readonly bucket: string;
  private readonly client: S3Client;

  constructor(config: S3ProviderConfig) {
    this.id = config.id;
    this.bucket = config.bucket;
    this.client = new S3Client({
      region: config.region ?? "auto",
      endpoint: config.endpoint ?? undefined,
      forcePathStyle: config.forcePathStyle ?? Boolean(config.endpoint),
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
    });
  }

  async put(
    key: string,
    body: ReadableStream | Buffer,
    opts: { contentType: string; contentLength?: number; checksumSha256?: string },
  ): Promise<PutResult> {
    const res = await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: body as never,
        ContentType: opts.contentType,
        ContentLength: opts.contentLength,
      }),
    );
    // No post-put HeadObject: a successful PutObject guarantees the bytes landed,
    // and every caller knows the size up front (contentLength or a Buffer body) —
    // saves one Class B op per upload.
    const size = opts.contentLength ?? (Buffer.isBuffer(body) ? body.byteLength : 0);
    return {
      etag: res.ETag ?? "",
      size,
      checksumSha256: opts.checksumSha256 ?? "",
    };
  }

  async get(key: string, range?: { start: number; end?: number }): Promise<ObjectStream> {
    const res = await this.client.send(
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Range: range ? `bytes=${range.start}-${range.end ?? ""}` : undefined,
      }),
    );
    return {
      body: res.Body!.transformToWebStream(),
      contentType: res.ContentType ?? null,
      contentLength: res.ContentLength ?? null,
    };
  }

  async delete(key: string): Promise<void> {
    await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
  }

  async head(key: string): Promise<{ size: number; etag: string } | null> {
    try {
      const res = await this.client.send(new HeadObjectCommand({ Bucket: this.bucket, Key: key }));
      return { size: res.ContentLength ?? 0, etag: res.ETag ?? "" };
    } catch (err: unknown) {
      const code = (err as { name?: string; $metadata?: { httpStatusCode?: number } })?.name;
      const status = (err as { $metadata?: { httpStatusCode?: number } })?.$metadata?.httpStatusCode;
      if (code === "NotFound" || status === 404) return null;
      throw err;
    }
  }

  async createPresignedUpload(
    key: string,
    opts: { contentType: string; maxSize: number; expiresInSec: number },
  ): Promise<{ url: string; headers: Record<string, string> }> {
    const cmd = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ContentType: opts.contentType,
    });
    const url = await getSignedUrl(this.client, cmd, { expiresIn: opts.expiresInSec });
    return { url, headers: { "Content-Type": opts.contentType } };
  }

  async createPresignedDownload(
    key: string,
    opts: { expiresInSec: number; fileName?: string; disposition?: "inline" | "attachment"; cacheControl?: string },
  ): Promise<string> {
    const disposition = opts.fileName
      ? `${opts.disposition ?? "attachment"}; filename="${opts.fileName.replace(/"/g, "")}"`
      : undefined;
    const cmd = new GetObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ResponseContentDisposition: disposition,
      ResponseCacheControl: opts.cacheControl,
    });
    return getSignedUrl(this.client, cmd, { expiresIn: opts.expiresInSec });
  }

  async createMultipartUpload(key: string, contentType: string): Promise<{ uploadId: string }> {
    const res = await this.client.send(
      new CreateMultipartUploadCommand({ Bucket: this.bucket, Key: key, ContentType: contentType }),
    );
    if (!res.UploadId) throw new Error("Provider did not return an UploadId");
    return { uploadId: res.UploadId };
  }

  async presignPart(key: string, uploadId: string, partNumber: number): Promise<string> {
    const cmd = new UploadPartCommand({
      Bucket: this.bucket,
      Key: key,
      UploadId: uploadId,
      PartNumber: partNumber,
    });
    return getSignedUrl(this.client, cmd, { expiresIn: 3600 });
  }

  async completeMultipartUpload(
    key: string,
    uploadId: string,
    parts: { partNumber: number; etag: string }[],
  ): Promise<PutResult> {
    const res = await this.client.send(
      new CompleteMultipartUploadCommand({
        Bucket: this.bucket,
        Key: key,
        UploadId: uploadId,
        MultipartUpload: {
          Parts: parts
            .sort((a, b) => a.partNumber - b.partNumber)
            .map((p) => ({ PartNumber: p.partNumber, ETag: p.etag })),
        },
      }),
    );
    // No post-complete HeadObject — the only caller (completeUpload) re-derives the
    // authoritative size from its own full-object fetch and ignores this result.
    return { etag: res.ETag ?? "", size: 0, checksumSha256: "" };
  }

  async abortMultipartUpload(key: string, uploadId: string): Promise<void> {
    await this.client.send(
      new AbortMultipartUploadCommand({ Bucket: this.bucket, Key: key, UploadId: uploadId }),
    );
  }
}
