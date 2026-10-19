// Decodes a QR code from the current video frame, preferring the native
// BarcodeDetector API with a jsQR fallback for browsers without it (iOS Safari).
//
// Callers drive this from a requestAnimationFrame loop, so it throttles itself per video:
// decoding every frame at full camera resolution overheats low-end phones and slows the
// lecture-hall scan rather than speeding it up. The jsQR path also decodes a downscaled frame;
// personal student tokens are denser than session codes, so retain up to 960px.

type NativeDetector = { detect(src: CanvasImageSource): Promise<{ rawValue: string }[]> };
type BarcodeDetectorCtor = { new (opts: { formats: string[] }): NativeDetector };

const NATIVE_INTERVAL_MS = 100;
const FALLBACK_INTERVAL_MS = 180;
const FALLBACK_MAX_SIDE = 960;

const lastReadAt = new WeakMap<HTMLVideoElement, number>();
const lastFallbackAt = new WeakMap<HTMLVideoElement, number>();
let detector: NativeDetector | null | undefined;
let jsQRLoader: Promise<typeof import("jsqr").default> | null = null;

function nativeDetector(): NativeDetector | null {
  if (detector !== undefined) return detector;
  const Ctor = (window as Window & { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
  try {
    detector = Ctor ? new Ctor({ formats: ["qr_code"] }) : null;
  } catch {
    detector = null;
  }
  return detector;
}

function loadJsQR() {
  jsQRLoader ??= import("jsqr").then((m) => m.default).catch(error => {
    jsQRLoader = null;
    throw error;
  });
  return jsQRLoader;
}

export async function readQRFrame(
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement,
): Promise<string | null> {
  if (video.readyState < 2 || !video.videoWidth) return null;

  const native = nativeDetector();
  const now = performance.now();
  if (now - (lastReadAt.get(video) ?? 0) < (native ? NATIVE_INTERVAL_MS : FALLBACK_INTERVAL_MS)) return null;
  lastReadAt.set(video, now);

  if (native) {
    try {
      const codes = await native.detect(video);
      if (codes[0]?.rawValue) return codes[0].rawValue;
    } catch {
      // Some implementations reject video sources or unsupported formats; use jsQR from now on.
      detector = null;
    }
  }

  // A detector can exist but fail to read a particular code without throwing.
  // Give jsQR a throttled chance as well instead of silently waiting forever.
  if (now - (lastFallbackAt.get(video) ?? 0) < FALLBACK_INTERVAL_MS) return null;
  lastFallbackAt.set(video, now);
  try {
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    const scale = Math.min(1, FALLBACK_MAX_SIDE / Math.max(video.videoWidth, video.videoHeight));
    const width = Math.round(video.videoWidth * scale);
    const height = Math.round(video.videoHeight * scale);
    // Assigning canvas size reallocates the backing store, so only do it when it changes.
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    ctx.drawImage(video, 0, 0, width, height);

    const jsQR = await loadJsQR();
    const imageData = ctx.getImageData(0, 0, width, height);
    return jsQR(imageData.data, width, height)?.data ?? null;
  } catch {
    // A changing camera frame or a failed lazy chunk must not reject the caller's
    // animation loop: retry on the next frame rather than leaving a frozen scanner.
    return null;
  }
}
