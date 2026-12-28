import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { systemService } from "@stative/sdk/system";
import { FileStorageNotice } from "./FileStorageNotice";

vi.mock("@stative/sdk/system", () => ({ systemService: { getHealthStatus: vi.fn() } }));

const getHealthStatus = vi.mocked(systemService.getHealthStatus);

function renderWithStorage(storage: { status: string; detailCode?: string }) {
  getHealthStatus.mockResolvedValue({ data: { components: { storage } } } as never);
  const client = new QueryClient();
  return render(
    <QueryClientProvider client={client}>
      <FileStorageNotice />
    </QueryClientProvider>,
  );
}

describe("FileStorageNotice", () => {
  beforeEach(() => getHealthStatus.mockReset());

  it("says the file service is unavailable while storage is off", async () => {
    renderWithStorage({ status: "unavailable", detailCode: "not_configured" });
    expect(await screen.findByText(/fileStorage\.unavailable|R2/)).toBeInTheDocument();
  });

  it("stays silent while storage is on, also when it is only failing for a moment", async () => {
    const { container } = renderWithStorage({ status: "unavailable", detailCode: "timeout" });
    await waitFor(() => expect(getHealthStatus).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });
});
