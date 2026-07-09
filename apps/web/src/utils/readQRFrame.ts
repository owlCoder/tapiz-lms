// Decodes a QR code from the current video frame, preferring the native
// BarcodeDetector API with a jsQR fallback for browsers without it.
export async function readQRFrame(
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement,
): Promise<string | null> {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx || video.readyState < 2) return null;
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  ctx.drawImage(video, 0, 0);

  if ("BarcodeDetector" in window) {
    try {
      const detector = new (window as Window & { BarcodeDetector: { new(opts: object): { detect(src: HTMLCanvasElement): Promise<{ rawValue: string }[]> } } }).BarcodeDetector({ formats: ["qr_code"] });
      const codes = await detector.detect(canvas);
      return codes[0]?.rawValue ?? null;
    } catch { void 0; }
  }

  const { default: jsQR } = await import("jsqr");
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const code = jsQR(imageData.data, imageData.width, imageData.height);
  return code?.data ?? null;
}
