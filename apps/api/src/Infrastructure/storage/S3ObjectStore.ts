import type { S3Client } from "@aws-sdk/client-s3";
import type { IObjectStore } from "../../Domain/ports/IObjectStore";
import type { ObjectStoreConfig } from "../../shared/fileStorage";

type S3Module = typeof import("@aws-sdk/client-s3");

/**
 * The AWS SDK is imported on the first storage call, not with the module: it is large, and most
 * cold starts serve requests that never touch a file.
 */
export class S3ObjectStore implements IObjectStore {
  private loaded?: Promise<{ s3: S3Module; client: S3Client }>;

  constructor(private readonly config: ObjectStoreConfig) {}

  private load(): Promise<{ s3: S3Module; client: S3Client }> {
    this.loaded ??= import("@aws-sdk/client-s3").then((s3) => ({
      s3,
      client: new s3.S3Client({
        region: this.config.region,
        endpoint: this.config.endpoint,
        // R2 and MinIO need path-style addressing; AWS S3 is reached without an endpoint.
        forcePathStyle: Boolean(this.config.endpoint),
        // S3-compatible stores do not all accept the SDK's extra checksums.
        requestChecksumCalculation: "WHEN_REQUIRED",
        responseChecksumValidation: "WHEN_REQUIRED",
        credentials: { accessKeyId: this.config.accessKeyId, secretAccessKey: this.config.secretAccessKey },
      }),
    }));
    return this.loaded;
  }

  async put(key: string, body: Buffer, contentType: string): Promise<void> {
    const { s3, client } = await this.load();
    await client.send(new s3.PutObjectCommand({
      Bucket: this.config.bucket, Key: key, Body: body, ContentType: contentType, ContentLength: body.byteLength,
    }));
  }

  async get(key: string): Promise<Uint8Array | null> {
    const { s3, client } = await this.load();
    try {
      const response = await client.send(new s3.GetObjectCommand({ Bucket: this.config.bucket, Key: key }));
      return await response.Body!.transformToByteArray();
    } catch (error) {
      if (error instanceof s3.NoSuchKey) return null;
      throw error;
    }
  }

  async delete(key: string): Promise<void> {
    const { s3, client } = await this.load();
    await client.send(new s3.DeleteObjectCommand({ Bucket: this.config.bucket, Key: key }));
  }

  async presignDownload(
    key: string,
    options: { expiresInSeconds: number; contentDisposition: string; cacheControl: string },
  ): Promise<string> {
    const [{ s3, client }, { getSignedUrl }] = await Promise.all([this.load(), import("@aws-sdk/s3-request-presigner")]);
    const command = new s3.GetObjectCommand({
      Bucket: this.config.bucket,
      Key: key,
      ResponseContentDisposition: options.contentDisposition,
      ResponseCacheControl: options.cacheControl,
    });
    return getSignedUrl(client, command, { expiresIn: options.expiresInSeconds });
  }

  async ping(timeoutMs: number): Promise<void> {
    const { s3, client } = await this.load();
    await client.send(new s3.HeadBucketCommand({ Bucket: this.config.bucket }), {
      abortSignal: AbortSignal.timeout(timeoutMs),
    });
  }
}
