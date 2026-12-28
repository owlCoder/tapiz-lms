import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { StorageUsageDto } from "../models/storageAdminModels";
import { StorageLimitsDialog } from "./StorageLimitsDialog";

vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

const GIB = 1024 ** 3;
const metric = (limit: number) => ({ used: 0, limit, usedPct: 0, own: 0, account: null });
const usage: StorageUsageDto = {
  period: "2026-12",
  storage: metric(10 * GIB),
  classAOps: metric(1_000_000),
  classBOps: metric(10_000_000),
  softThresholdPct: 90,
  maximums: { storageBytesLimit: 10 * GIB, classAOpsLimit: 1_000_000, classBOpsLimit: 10_000_000, softThresholdPct: 90 },
  account: { configured: false, readAt: null },
  breakdown: [],
};

function open() {
  const onSave = vi.fn();
  render(<StorageLimitsDialog usage={usage} saving={false} failed={false} onClose={vi.fn()} onSave={onSave} />);
  const field = (name: string) => screen.getByLabelText(new RegExp(`provider\\.form\\.${name}`));
  const save = () => screen.getByRole("button", { name: "shared.save" });
  return { onSave, field, save };
}

describe("StorageLimitsDialog", () => {
  it("saves a lowered limit", () => {
    const { onSave, field, save } = open();
    fireEvent.change(field("storageGb"), { target: { value: "5" } });
    fireEvent.click(save());
    expect(onSave).toHaveBeenCalledWith({
      storageBytesLimit: 5 * GIB, classAOpsLimit: 1_000_000, classBOpsLimit: 10_000_000, softThresholdPct: 90,
    });
  });

  it.each([
    ["storageGb", "11"],
    ["storageGb", ""],
    ["classAOpsLimit", "1000001"],
    ["classBOpsLimit", "0"],
    ["softThreshold", "91"],
  ])("does not save %s = \"%s\"", (name, value) => {
    const { onSave, field, save } = open();
    fireEvent.change(field(name), { target: { value } });
    expect(save()).toBeDisabled();
    expect(screen.getByText("provider.form.outOfRange")).toBeInTheDocument();
    fireEvent.click(save());
    expect(onSave).not.toHaveBeenCalled();
  });
});
