import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import qrcode from "qrcode-generator";

function frame() {
  const video = { readyState: 2, videoWidth: 1280, videoHeight: 720 } as HTMLVideoElement;
  const context = { drawImage: vi.fn(), getImageData: vi.fn(() => ({ data: new Uint8ClampedArray(960 * 540 * 4) })) };
  const canvas = { width: 0, height: 0, getContext: vi.fn(() => context) } as unknown as HTMLCanvasElement;
  return { video, canvas, context };
}
beforeEach(() => { vi.resetModules(); vi.spyOn(performance, "now").mockReturnValue(1000); });
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("QR camera decoding", () => {
  it("reads a dense personal QR through jsQR when the native detector returns no code", async () => {
    const payload = `eyJhbGciOiJIUzI1NiJ9.${"c3R1ZGVudC1xci1maXh0dXJl".repeat(12)}.fixture-signature`;
    const qr = qrcode(0, "M"); qr.addData(payload); qr.make();
    const pixels = new Uint8ClampedArray(960 * 540 * 4).fill(255);
    const size = qr.getModuleCount(), scale = 5, x0 = Math.floor((960 - size * scale) / 2), y0 = Math.floor((540 - size * scale) / 2);
    for (let row = 0; row < size; row++) for (let col = 0; col < size; col++) if (qr.isDark(row, col)) {
      for (let y = 0; y < scale; y++) for (let x = 0; x < scale; x++) {
        const offset = ((y0 + row * scale + y) * 960 + x0 + col * scale + x) * 4;
        pixels[offset] = pixels[offset + 1] = pixels[offset + 2] = 0;
      }
    }
    const detect = vi.fn().mockResolvedValue([]);
    vi.stubGlobal("BarcodeDetector", class { detect = detect; });
    const { readQRFrame } = await import("./readQRFrame");
    const { video, canvas, context } = frame(); context.getImageData.mockReturnValue({ data: pixels });
    expect(await readQRFrame(video, canvas)).toBe(payload);
    expect(detect).toHaveBeenCalledOnce();
    expect(canvas.width).toBe(960);
  });

  it("continues after a camera frame becomes unreadable instead of rejecting the scan loop", async () => {
    vi.stubGlobal("BarcodeDetector", undefined);
    const { readQRFrame } = await import("./readQRFrame");
    const { video, canvas, context } = frame();
    context.drawImage.mockImplementationOnce(() => { throw new DOMException("frame unavailable"); });
    await expect(readQRFrame(video, canvas)).resolves.toBeNull();
    vi.mocked(performance.now).mockReturnValue(2000);
    await expect(readQRFrame(video, canvas)).resolves.toBeNull();
    expect(context.drawImage).toHaveBeenCalledTimes(2);
  });

  it("uses the native result directly and throttles repeat camera reads", async () => {
    const detect = vi.fn().mockResolvedValue([{ rawValue: "native-student-token" }]);
    vi.stubGlobal("BarcodeDetector", class { detect = detect; });
    const { readQRFrame } = await import("./readQRFrame");
    const { video, canvas } = frame();
    expect(await readQRFrame(video, canvas)).toBe("native-student-token");
    expect(await readQRFrame(video, canvas)).toBeNull();
    expect(canvas.getContext).not.toHaveBeenCalled(); expect(detect).toHaveBeenCalledOnce();
  });

  it("falls back when the native API rejects video sources", async () => {
    const detect = vi.fn().mockRejectedValue(new Error("unsupported source"));
    vi.stubGlobal("BarcodeDetector", class { detect = detect; });
    const { readQRFrame } = await import("./readQRFrame");
    const { video, canvas, context } = frame();
    await expect(readQRFrame(video, canvas)).resolves.toBeNull();
    expect(context.drawImage).toHaveBeenCalledOnce();
    vi.mocked(performance.now).mockReturnValue(2000);
    await readQRFrame(video, canvas);
    expect(detect).toHaveBeenCalledOnce(); expect(context.drawImage).toHaveBeenCalledTimes(2);
  });
});
