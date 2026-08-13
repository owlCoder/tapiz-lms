import { randomUUID } from "node:crypto";
import type Redis from "ioredis";
import { getReadyValkeyClient } from "./valkeyClient";
import type { ApiUsageRecordInput } from "../../Domain/services/apiUsage/IApiUsageService";
import type { ApiUsageStatusClass } from "../../Domain/models/ApiUsage";

const PREFIX = "tapiz:api-usage:v1";
const COUNTER_TTL_SECONDS = 3 * 24 * 60 * 60;
const LOCK_TTL_SECONDS = 5 * 60;

const INCREMENT_SCRIPT = `
local current_max = tonumber(redis.call('HGET', KEYS[1], 'latencyMaxMs') or '0')
local next_max = tonumber(ARGV[3])
if next_max < current_max then next_max = current_max end
redis.call('HINCRBY', KEYS[1], 'requestCount', ARGV[1])
redis.call('HINCRBY', KEYS[1], 'latencySumMs', ARGV[2])
redis.call('HSET', KEYS[1], 'latencyMaxMs', next_max, 'apiKeyId', ARGV[4], 'universityId', ARGV[5], 'facultyId', ARGV[6], 'bucketStart', ARGV[7], 'operationId', ARGV[8], 'statusClass', ARGV[9])
redis.call('EXPIRE', KEYS[1], ARGV[10])
redis.call('SADD', KEYS[2], KEYS[1])
redis.call('EXPIRE', KEYS[2], ARGV[10])
return 1
`;

export interface ApiUsageCounterSnapshot {
  apiKeyId: number;
  universityId: number | null;
  facultyId: number | null;
  bucketStart: Date;
  operationId: string;
  statusClass: ApiUsageStatusClass;
  requestCount: number;
  latencySumMs: number;
  latencyMaxMs: number;
}

export interface IApiUsageCounterStore {
  increment(input: ApiUsageRecordInput): Promise<void>;
  readBucket(bucketStart: Date): Promise<ApiUsageCounterSnapshot[]>;
  deleteBucket(bucketStart: Date, keys: string[]): Promise<void>;
  acquireFlushLock(bucketStart: Date): Promise<string | null>;
  releaseFlushLock(bucketStart: Date, token: string): Promise<void>;
}

function hourStart(value: Date): Date {
  return new Date(Math.floor(value.getTime() / 3_600_000) * 3_600_000);
}

function bucketSetKey(bucketStart: Date): string {
  return `${PREFIX}:bucket:${hourStart(bucketStart).toISOString()}`;
}

function counterKey(input: ApiUsageRecordInput): string {
  const operation = Buffer.from(input.operationId, "utf8").toString("base64url");
  return `${PREFIX}:counter:${hourStart(input.bucketStart).getTime()}:${input.apiKeyId}:${input.statusClass}:${operation}`;
}

function lockKey(bucketStart: Date): string {
  return `${PREFIX}:flush-lock:${hourStart(bucketStart).toISOString()}`;
}

function parseCounterKey(key: string): { bucketStart: Date; apiKeyId: number; statusClass: ApiUsageStatusClass } | null {
  const parts = key.split(":");
  if (parts.length < 7 || parts[0] !== "tapiz" || parts[1] !== "api-usage" || parts[2] !== "v1" || parts[3] !== "counter") return null;
  const bucketStart = new Date(Number(parts[4]));
  const apiKeyId = Number(parts[5]);
  const statusClass = parts[6] as ApiUsageStatusClass;
  if (!Number.isFinite(bucketStart.getTime()) || !Number.isInteger(apiKeyId) || !["2xx", "3xx", "4xx", "5xx"].includes(statusClass)) return null;
  return { bucketStart, apiKeyId, statusClass };
}

function snapshotFromHash(key: string, hash: Record<string, string>): ApiUsageCounterSnapshot | null {
  const parsed = parseCounterKey(key);
  if (!parsed || !hash.operationId || !hash.requestCount) return null;
  const requestCount = Number(hash.requestCount);
  const latencySumMs = Number(hash.latencySumMs ?? 0);
  const latencyMaxMs = Number(hash.latencyMaxMs ?? 0);
  if (![requestCount, latencySumMs, latencyMaxMs].every(Number.isFinite)) return null;
  return {
    ...parsed,
    universityId: hash.universityId === "null" ? null : Number(hash.universityId),
    facultyId: hash.facultyId === "null" ? null : Number(hash.facultyId),
    operationId: hash.operationId,
    requestCount,
    latencySumMs,
    latencyMaxMs,
  };
}

export class ApiUsageCounterStore implements IApiUsageCounterStore {
  constructor(private readonly redis?: Redis) {}

  private async client(): Promise<Redis> {
    return this.redis ?? getReadyValkeyClient();
  }

  async increment(input: ApiUsageRecordInput): Promise<void> {
    const redis = await this.client();
    const key = counterKey(input);
    await redis.eval(INCREMENT_SCRIPT, 2, key, bucketSetKey(input.bucketStart),
      String(input.requestCount), String(Math.max(0, Math.round(input.latencySumMs))), String(Math.max(0, Math.round(input.latencyMaxMs))),
      String(input.apiKeyId), String(input.universityId ?? "null"), String(input.facultyId ?? "null"), hourStart(input.bucketStart).toISOString(),
      input.operationId, input.statusClass, String(COUNTER_TTL_SECONDS));
  }

  async readBucket(bucketStart: Date): Promise<ApiUsageCounterSnapshot[]> {
    const redis = await this.client();
    const keys = await redis.smembers(bucketSetKey(bucketStart));
    if (keys.length === 0) return [];
    const pipeline = redis.pipeline();
    for (const key of keys) pipeline.hgetall(key);
    const results = await pipeline.exec();
    if (!results) return [];
    const snapshots: ApiUsageCounterSnapshot[] = [];
    results.forEach((result, index) => {
      const [error, value] = result ?? [];
      if (error || !value || typeof value !== "object" || Array.isArray(value)) return;
      const snapshot = snapshotFromHash(keys[index]!, value as Record<string, string>);
      if (snapshot) snapshots.push(snapshot);
    });
    return snapshots;
  }

  async deleteBucket(bucketStart: Date, keys: string[]): Promise<void> {
    const redis = await this.client();
    const pipeline = redis.pipeline();
    if (keys.length > 0) pipeline.del(...keys);
    pipeline.del(bucketSetKey(bucketStart));
    await pipeline.exec();
  }

  async acquireFlushLock(bucketStart: Date): Promise<string | null> {
    const redis = await this.client();
    const token = randomUUID();
    const acquired = await redis.set(lockKey(bucketStart), token, "EX", LOCK_TTL_SECONDS, "NX");
    return acquired === "OK" ? token : null;
  }

  async releaseFlushLock(bucketStart: Date, token: string): Promise<void> {
    const redis = await this.client();
    await redis.eval("if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('DEL', KEYS[1]) else return 0 end", 1, lockKey(bucketStart), token);
  }
}

export { bucketSetKey, counterKey, hourStart, parseCounterKey };
