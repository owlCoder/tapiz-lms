import type { ReactNode } from "react";
import { act, renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SheetFull } from "../../../shared/models/SheetFull";
import { qk } from "../../../shared/queryKeys";

const setCell = vi.fn();
const showToast = vi.fn();

vi.mock("@tapizlabs/sdk/score-sheets", () => ({
  scoreSheetService: { setCell },
}));
vi.mock("./useAutoVersion", () => ({
  useAutoVersion: () => ({ scheduleVersion: vi.fn() }),
}));
vi.mock("../../../shared/hooks/useToast", () => ({
  useToast: () => ({ showToast }),
}));
vi.mock("../../../i18n/useNamespace", () => ({
  useNamespace: () => ({ t: (key: string) => key }),
}));

const { useCellSaveQueue } = await import("./useSpreadsheets");

function deferred() {
  let resolve!: () => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<void>((onResolve, onReject) => {
    resolve = onResolve;
    reject = onReject;
  });
  return { promise, resolve, reject };
}

function wrapper(client = new QueryClient({ defaultOptions: { queries: { retry: false } } })) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

beforeEach(() => {
  setCell.mockReset();
  showToast.mockReset();
});

describe("useCellSaveQueue", () => {
  it("stays saving until every queued cell write completes", async () => {
    const first = deferred();
    const second = deferred();
    setCell.mockImplementationOnce(() => first.promise).mockImplementationOnce(() => second.promise);
    const { result } = renderHook(() => useCellSaveQueue(7), { wrapper: wrapper() });

    act(() => {
      result.current.handleCellSave(1, 10, "8");
      result.current.handleCellSave(2, 10, "9");
    });
    expect(result.current.saveState).toBe("saving");

    await act(async () => { first.resolve(); await first.promise; });
    expect(result.current.saveState).toBe("saving");

    await act(async () => { second.resolve(); await second.promise; });
    expect(result.current.saveState).toBe("idle");
    expect(setCell).toHaveBeenCalledTimes(2);
  });

  it("keeps the error visible until a later save succeeds", async () => {
    const failed = deferred();
    const recovered = deferred();
    setCell.mockImplementationOnce(() => failed.promise).mockImplementationOnce(() => recovered.promise);
    const { result } = renderHook(() => useCellSaveQueue(7), { wrapper: wrapper() });

    act(() => result.current.handleCellSave(1, 10, "8"));
    await act(async () => { failed.reject(new Error("offline")); await Promise.resolve(); });
    expect(result.current.saveState).toBe("error");

    act(() => result.current.handleCellSave(1, 10, "9"));
    expect(result.current.saveState).toBe("error");

    await act(async () => { recovered.resolve(); await recovered.promise; });
    expect(result.current.saveState).toBe("idle");
    expect(showToast).toHaveBeenCalledOnce();
  });

  it("undoes and redoes a saved cell edit through the same write queue", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(qk.sheet(7), {
      id: 7,
      columns: [],
      rows: [{ id: 1, computedCells: { 10: "3" } }],
    } as unknown as SheetFull);
    setCell.mockResolvedValue(undefined);
    const { result } = renderHook(() => useCellSaveQueue(7), { wrapper: wrapper(client) });

    act(() => result.current.handleCellSave(1, 10, "8"));
    expect(result.current.canUndo).toBe(true);
    expect(client.getQueryData<SheetFull>(qk.sheet(7))?.rows[0]?.computedCells[10]).toBe("8");

    act(() => result.current.undo());
    expect(result.current.canRedo).toBe(true);
    expect(client.getQueryData<SheetFull>(qk.sheet(7))?.rows[0]?.computedCells[10]).toBe("3");

    act(() => result.current.redo());
    expect(client.getQueryData<SheetFull>(qk.sheet(7))?.rows[0]?.computedCells[10]).toBe("8");
    await act(async () => { await result.current.flushSaves(); });

    expect(setCell).toHaveBeenNthCalledWith(1, 1, 10, "8");
    expect(setCell).toHaveBeenNthCalledWith(2, 1, 10, "3");
    expect(setCell).toHaveBeenNthCalledWith(3, 1, 10, "8");
  });
});
