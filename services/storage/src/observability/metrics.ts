/**
 * In-memory Prometheus text-exposition metrics. No metrics backend
 * dependency — counters/histograms live in module-level state, reset on
 * process restart (acceptable for a low-traffic utility service; per spec
 * section 8, "in-memory counters are fine, don't over-engineer").
 */

interface Counter {
  value: number;
}

interface LatencyHistogram {
  count: number;
  sumMs: number;
}

const uploadCount: Counter = { value: 0 };
const uploadBytes: Counter = { value: 0 };
const downloadCount: Counter = { value: 0 };
const downloadBytes: Counter = { value: 0 };
const quotaRejectCount: Counter = { value: 0 };
const filetypeRejectCount: Counter = { value: 0 };
const jobTickLatency: LatencyHistogram = { count: 0, sumMs: 0 };
const providerLatency = new Map<string, LatencyHistogram>();

function observeProviderLatency(provider: string, ms: number) {
  const existing = providerLatency.get(provider) ?? { count: 0, sumMs: 0 };
  existing.count++;
  existing.sumMs += ms;
  providerLatency.set(provider, existing);
}

export const metrics = {
  recordUpload(bytes: number) {
    uploadCount.value++;
    uploadBytes.value += bytes;
  },
  recordDownload(bytes: number) {
    downloadCount.value++;
    downloadBytes.value += bytes;
  },
  recordQuotaReject() {
    quotaRejectCount.value++;
  },
  recordFiletypeReject() {
    filetypeRejectCount.value++;
  },
  observeJobTick(ms: number) {
    jobTickLatency.count++;
    jobTickLatency.sumMs += ms;
  },
  observeProviderLatency,

  /** Job-lag gauge: caller supplies the count of queued jobs past their run_after. */
  renderExposition(jobLagCount: number): string {
    const lines: string[] = [];
    lines.push("# HELP storage_upload_total Total number of completed uploads.");
    lines.push("# TYPE storage_upload_total counter");
    lines.push(`storage_upload_total ${uploadCount.value}`);

    lines.push("# HELP storage_upload_bytes_total Total bytes uploaded.");
    lines.push("# TYPE storage_upload_bytes_total counter");
    lines.push(`storage_upload_bytes_total ${uploadBytes.value}`);

    lines.push("# HELP storage_download_total Total number of downloads.");
    lines.push("# TYPE storage_download_total counter");
    lines.push(`storage_download_total ${downloadCount.value}`);

    lines.push("# HELP storage_download_bytes_total Total bytes downloaded.");
    lines.push("# TYPE storage_download_bytes_total counter");
    lines.push(`storage_download_bytes_total ${downloadBytes.value}`);

    lines.push("# HELP storage_quota_reject_total Uploads rejected for exceeding quota.");
    lines.push("# TYPE storage_quota_reject_total counter");
    lines.push(`storage_quota_reject_total ${quotaRejectCount.value}`);

    lines.push("# HELP storage_filetype_reject_total Uploads rejected for disallowed file type.");
    lines.push("# TYPE storage_filetype_reject_total counter");
    lines.push(`storage_filetype_reject_total ${filetypeRejectCount.value}`);

    lines.push("# HELP storage_job_tick_duration_ms_sum Cumulative jobs-tick processing time.");
    lines.push("# TYPE storage_job_tick_duration_ms_sum counter");
    lines.push(`storage_job_tick_duration_ms_sum ${jobTickLatency.sumMs}`);
    lines.push("# HELP storage_job_tick_duration_ms_count Number of jobs-tick invocations.");
    lines.push("# TYPE storage_job_tick_duration_ms_count counter");
    lines.push(`storage_job_tick_duration_ms_count ${jobTickLatency.count}`);

    lines.push("# HELP storage_job_lag Number of queued jobs past their run_after time.");
    lines.push("# TYPE storage_job_lag gauge");
    lines.push(`storage_job_lag ${jobLagCount}`);

    lines.push("# HELP storage_provider_latency_ms_sum Cumulative provider call latency by provider.");
    lines.push("# TYPE storage_provider_latency_ms_sum counter");
    for (const [provider, hist] of providerLatency) {
      lines.push(`storage_provider_latency_ms_sum{provider="${provider}"} ${hist.sumMs}`);
      lines.push(`storage_provider_latency_ms_count{provider="${provider}"} ${hist.count}`);
    }

    return lines.join("\n") + "\n";
  },
};
