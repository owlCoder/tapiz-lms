
import { getTapizSdkConfig } from "../../config/sdkConfig";

type ServiceStatus = "operational" | "degraded" | "outage";

export interface ServiceRow { name: string; status: ServiceStatus; latency: number | null; }
export interface StatusData { updated_at: string; services: ServiceRow[]; }

const base = () => getTapizSdkConfig().baseUrls.restApi;

export const statusService = {
  getStatus: (): Promise<StatusData> =>
    fetch(`${base()}/status`)
      .then(r => r.ok ? (r.json() as Promise<StatusData>) : Promise.reject()),
};
