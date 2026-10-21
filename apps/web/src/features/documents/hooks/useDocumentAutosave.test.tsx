import { useRef } from "react";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useDocumentAutosave, type DocumentDraft } from "./useDocumentAutosave";

// A plain function rather than a `vi.fn` spy: the spy tracks a rejected promise's settlement on its
// own, which vitest then reports as an unhandled rejection even though the hook handled it.
let version = 0;
const saved = () => ({ data: { contentVersion: ++version } });
let impl: (...args: unknown[]) => Promise<unknown> = async () => saved();
const calls: unknown[][] = [];
const update = {
  mockReset() { impl = async () => saved(); calls.length = 0; version = 0; },
  mockImplementation(next: typeof impl) { impl = next; return update; },
};
vi.mock("@tapizlabs/sdk/documents", () => ({
  documentService: { update: (...args: unknown[]) => { calls.push(args); return impl(...args); } },
}));
vi.mock("@tapizlabs/sdk/auth", () => ({ keepTokenFreshForUnload: () => () => {} }));

const draftWith = (text: string) => ({ content: { type: "doc", content: [{ type: "paragraph", text }] } }) as unknown as DocumentDraft;

function setup(contentVersion?: number) {
  return renderHook(() => {
    const draftRef = useRef<DocumentDraft>(draftWith("initial"));
    return { draftRef, ...useDocumentAutosave(1, draftRef, "session-1", true, contentVersion) };
  });
}

function deferred() {
  let resolve!: (value?: unknown) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<unknown>((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

describe("useDocumentAutosave", () => {
  beforeEach(() => update.mockReset());

  it("keeps edits made while a save is in flight and sends them next", async () => {
    const first = deferred();
    update.mockImplementation(() => { update.mockImplementation(async () => saved()); return first.promise; });
    const { result } = setup();

    act(() => { result.current.draftRef.current = draftWith("A"); result.current.markDirty(); });
    let flushing!: Promise<boolean>;
    act(() => { flushing = result.current.flush(); });
    act(() => { result.current.draftRef.current = draftWith("B"); result.current.markDirty(); });
    await act(async () => { first.resolve(saved()); expect(await flushing).toBe(true); });

    expect(calls).toHaveLength(2);
    expect(calls[1][1]).toMatchObject({ content: draftWith("B").content });
    expect(result.current.status).toBe("saved");
  });

  it("reports a failed save to the caller instead of resolving as if it succeeded", async () => {
    update.mockImplementation(async () => { throw new Error("offline"); });
    const { result } = setup();

    act(() => { result.current.draftRef.current = draftWith("A"); result.current.markDirty(); });
    await act(async () => { expect(await result.current.flush()).toBe(false); });
    expect(result.current.status).toBe("dirty");
  });

  it("marks a lost lease as a conflict and reports failure", async () => {
    update.mockImplementation(async () => { throw { status: 409 }; });
    const { result } = setup();

    act(() => { result.current.draftRef.current = draftWith("A"); result.current.markDirty(); });
    await act(async () => { expect(await result.current.flush()).toBe(false); });
    expect(result.current.status).toBe("conflict");
  });

  it("sends the loaded version, then the version each save returns", async () => {
    version = 4;
    const { result } = setup(4);

    act(() => { result.current.draftRef.current = draftWith("A"); result.current.markDirty(); });
    await act(async () => { await result.current.flush(); });
    act(() => { result.current.draftRef.current = draftWith("B"); result.current.markDirty(); });
    await act(async () => { await result.current.flush(); });

    expect(calls.map((c) => (c[1] as { baseContentVersion?: number }).baseContentVersion)).toEqual([4, 5]);
  });

  it("locks the editor as outdated when a newer version was saved elsewhere", async () => {
    update.mockImplementation(async () => { throw { status: 409, code: "DOCUMENT_CONTENT_CONFLICT" }; });
    const { result } = setup(1);

    act(() => { result.current.draftRef.current = draftWith("A"); result.current.markDirty(); });
    await act(async () => { expect(await result.current.flush()).toBe(false); });
    act(() => { result.current.markDirty(); });
    expect(result.current.status).toBe("outdated");
  });

  it("waits for a save already in flight instead of returning early", async () => {
    const first = deferred();
    update.mockImplementation(() => first.promise);
    const { result } = setup();

    act(() => { result.current.draftRef.current = draftWith("A"); result.current.markDirty(); });
    let interval!: Promise<boolean>;
    let leave!: Promise<boolean>;
    act(() => { interval = result.current.flush(); leave = result.current.flush(); });

    let leaveSettled = false;
    void leave.then(() => { leaveSettled = true; });
    await act(async () => { await Promise.resolve(); });
    expect(leaveSettled).toBe(false);

    update.mockImplementation(async () => saved());
    await act(async () => { first.reject(new Error("offline")); await interval; });
    expect(await leave).toBe(true);
    expect(calls).toHaveLength(2);
  });
});

// Deliberately reuse the hook instance: Decks switches the selected entity without remounting.
it("does not run a queued flush against the previous entity after selection changes", async () => {
  const first = deferred();
  update.mockReset();
  update.mockImplementation(() => first.promise);
  const draftRef = { current: draftWith("initial A") };
  const { result, rerender } = renderHook(({ id }) => useDocumentAutosave(id, draftRef, `session-${id}`, true), { initialProps: { id: 1 } });
  act(() => { draftRef.current = draftWith("A"); result.current.markDirty(); });
  let saving!: Promise<boolean>;
  let queued!: Promise<boolean>;
  act(() => { saving = result.current.flush(); queued = result.current.flush(); });
  act(() => { draftRef.current = draftWith("initial B"); rerender({ id: 2 }); });
  act(() => { draftRef.current = draftWith("B"); result.current.markDirty(); });
  await act(async () => { first.resolve(saved()); expect(await saving).toBe(false); expect(await queued).toBe(false); });
  expect(calls).toHaveLength(1);
  expect(result.current.status).toBe("dirty");
  update.mockImplementation(async () => saved());
  await act(async () => { expect(await result.current.flush()).toBe(true); });
  expect(calls[1]).toEqual([2, expect.objectContaining({ editingSessionId: "session-2" })]);
});
