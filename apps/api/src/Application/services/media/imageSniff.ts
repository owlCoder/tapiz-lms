/**
 * Magic-number image detection for inline uploads.
 *
 * Exists because a client-declared `Content-Type` is not evidence: the browser copies it from the
 * OS by file extension, and an attacker sets it freely. Reading the container header is the only
 * way to know an "image/png" is really a PNG and not an SVG, HTML, or executable that would later
 * be served back under an image content type.
 *
 * Dimensions come out of the same header parse, so the editor can insert the image at its true
 * aspect ratio instead of guessing a square and making the user fix it.
 */

export interface SniffedImage {
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  /** Intrinsic pixel size; null when the header is valid but dimensions could not be read. */
  width: number | null;
  height: number | null;
}

export function sniffImageMime(buffer: Buffer): SniffedImage | null {
  if (buffer.length < 12) return null;
  if (isPng(buffer)) return { mimeType: "image/png", ...pngSize(buffer) };
  if (isJpeg(buffer)) return { mimeType: "image/jpeg", ...jpegSize(buffer) };
  if (isWebp(buffer)) return { mimeType: "image/webp", ...webpSize(buffer) };
  return null;
}

// --- PNG ---------------------------------------------------------------------

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function isPng(b: Buffer): boolean {
  return b.subarray(0, 8).equals(PNG_SIGNATURE);
}

/** IHDR is mandated to be the first chunk, so width/height sit at fixed offsets. */
function pngSize(b: Buffer): { width: number | null; height: number | null } {
  if (b.length < 24) return { width: null, height: null };
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
}

// --- JPEG --------------------------------------------------------------------

function isJpeg(b: Buffer): boolean {
  return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
}

/**
 * Walks the JPEG marker segments looking for a Start-Of-Frame, which carries the dimensions.
 * A JPEG has no fixed header layout — EXIF/ICC segments of arbitrary length come first — so the
 * chain has to be followed segment by segment.
 */
function jpegSize(b: Buffer): { width: number | null; height: number | null } {
  let offset = 2;
  while (offset + 9 < b.length) {
    if (b[offset] !== 0xff) { offset++; continue; } // resync on padding
    const marker = b[offset + 1];
    // SOF0/1/2/3/5/6/7/9/10/11/13/14/15 all carry size; DHT(c4)/JPG(c8)/DAC(cc) do not.
    const isSof = marker >= 0xc0 && marker <= 0xcf
      && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (isSof) {
      return { height: b.readUInt16BE(offset + 5), width: b.readUInt16BE(offset + 7) };
    }
    if (marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd9)) { offset += 2; continue; }
    const segmentLength = b.readUInt16BE(offset + 2);
    if (segmentLength < 2) return { width: null, height: null }; // malformed; stop rather than loop
    offset += 2 + segmentLength;
  }
  return { width: null, height: null };
}

// --- WebP --------------------------------------------------------------------

function isWebp(b: Buffer): boolean {
  return b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP";
}

/** Three sub-formats (lossy VP8, lossless VP8L, extended VP8X) store size differently. */
function webpSize(b: Buffer): { width: number | null; height: number | null } {
  const chunk = b.toString("ascii", 12, 16);

  if (chunk === "VP8 " && b.length >= 30) {
    // 3-byte start code, then 16-bit width/height with the top 2 bits as scaling.
    return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
  }
  if (chunk === "VP8L" && b.length >= 25) {
    // 14-bit width and height, minus one, packed into a little-endian bitfield.
    const bits = b.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  if (chunk === "VP8X" && b.length >= 30) {
    // 24-bit canvas width/height, minus one.
    const width = b[24] | (b[25] << 8) | (b[26] << 16);
    const height = b[27] | (b[28] << 8) | (b[29] << 16);
    return { width: width + 1, height: height + 1 };
  }
  return { width: null, height: null };
}
