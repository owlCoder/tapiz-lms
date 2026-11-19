import { afterEach, describe, expect, it, vi } from "vitest";
import { planAdminApi } from "../src/client/planAdminApi";
import { licenseAdminApi } from "../src/client/licenseAdminApi";
import { planService } from "../src/resources/plan/planService";
import { licenseService } from "../src/resources/license/licenseService";

afterEach(() => vi.restoreAllMocks());

describe("deferred admin clients", () => {
  it("preserves plan DTO unwrapping after importing the client", async () => {
    const rows = [{ id: 1, name: "starter" }];
    const list = vi.spyOn(planAdminApi, "planAdminList").mockResolvedValue({ data: rows } as never);
    expect(await planService.adminListPlans()).toEqual(rows);
    expect(list).toHaveBeenCalledOnce();
  });

  it("preserves license filters and DTO unwrapping", async () => {
    const list = vi.spyOn(licenseAdminApi, "licenseAdminList").mockResolvedValue({ data: [] } as never);
    expect(await licenseService.list({ status: "active", search: "Faculty" })).toEqual([]);
    expect(list).toHaveBeenCalledWith("active", undefined, undefined, "Faculty");
  });

  it("propagates admin request failures", async () => {
    const error = new Error("service unavailable");
    vi.spyOn(licenseAdminApi, "licenseAdminDelete").mockRejectedValue(error);
    await expect(licenseService.delete(42)).rejects.toBe(error);
  });
});
