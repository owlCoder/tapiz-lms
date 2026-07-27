import test from "node:test";
import assert from "node:assert/strict";
import { sniffImageMime } from "../src/Application/services/media/imageSniff";

/*
 * These fixtures are hand-built headers, not real image files: the sniffer only reads the container
 * header, so a byte-exact header is a complete test input and keeps binary blobs out of the repo.
 */

function pngHeader(width: number, height: number): Buffer {
  const b = Buffer.alloc(24);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b, 0);
  b.write("IHDR", 12, "ascii");
  b.writeUInt32BE(width, 16);
  b.writeUInt32BE(height, 20);
  return b;
}

/** JPEG with one EXIF-ish segment before the SOF0, so the marker walk has to skip something. */
function jpegHeader(width: number, height: number): Buffer {
  const b = Buffer.alloc(40, 0);
  b[0] = 0xff; b[1] = 0xd8;              // SOI
  b[2] = 0xff; b[3] = 0xe1;              // APP1
  b.writeUInt16BE(8, 4);                 // segment length (2 + 6 payload)
  b[12] = 0xff; b[13] = 0xc0;            // SOF0
  b.writeUInt16BE(17, 14);               // segment length
  b[16] = 8;                             // precision
  b.writeUInt16BE(height, 17);
  b.writeUInt16BE(width, 19);
  return b;
}

function webpLossyHeader(width: number, height: number): Buffer {
  const b = Buffer.alloc(32, 0);
  b.write("RIFF", 0, "ascii");
  b.write("WEBP", 8, "ascii");
  b.write("VP8 ", 12, "ascii");
  b.writeUInt16LE(width, 26);
  b.writeUInt16LE(height, 28);
  return b;
}

test("sniffImageMime: detects PNG and reads IHDR dimensions", () => {
  assert.deepEqual(sniffImageMime(pngHeader(1920, 1080)), {
    mimeType: "image/png", width: 1920, height: 1080,
  });
});

test("sniffImageMime: detects JPEG and skips leading segments to find SOF", () => {
  assert.deepEqual(sniffImageMime(jpegHeader(800, 600)), {
    mimeType: "image/jpeg", width: 800, height: 600,
  });
});

test("sniffImageMime: detects lossy WebP and masks the 14-bit dimension fields", () => {
  assert.deepEqual(sniffImageMime(webpLossyHeader(640, 480)), {
    mimeType: "image/webp", width: 640, height: 480,
  });
});

test("sniffImageMime: rejects an SVG even though it is a real image format", () => {
  // The whole point of sniffing: SVG can execute script, so it must never pass as an inline image.
  const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>', "utf8");
  assert.equal(sniffImageMime(svg), null);
});

test("sniffImageMime: rejects an executable renamed to .png", () => {
  const exe = Buffer.concat([Buffer.from("MZ", "ascii"), Buffer.alloc(64, 0)]);
  assert.equal(sniffImageMime(exe), null);
});

test("sniffImageMime: rejects HTML masquerading as an image", () => {
  assert.equal(sniffImageMime(Buffer.from("<!DOCTYPE html><html></html>", "utf8")), null);
});

test("sniffImageMime: rejects a GIF (browser-renderable, but the PDF exporter cannot embed it)", () => {
  const gif = Buffer.concat([Buffer.from("GIF89a", "ascii"), Buffer.alloc(16, 0)]);
  assert.equal(sniffImageMime(gif), null);
});

test("sniffImageMime: rejects a truncated buffer instead of reading out of bounds", () => {
  assert.equal(sniffImageMime(Buffer.alloc(4)), null);
  // Valid PNG signature but no IHDR: recognized, dimensions unknown, must not throw.
  const shortPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  assert.deepEqual(sniffImageMime(shortPng), { mimeType: "image/png", width: null, height: null });
});

test("sniffImageMime: a malformed JPEG segment length terminates the walk", () => {
  const b = Buffer.alloc(40, 0);
  b[0] = 0xff; b[1] = 0xd8;
  b[2] = 0xff; b[3] = 0xe1;
  b.writeUInt16BE(0, 4); // length 0 — would loop forever if not guarded
  assert.deepEqual(sniffImageMime(b), { mimeType: "image/jpeg", width: null, height: null });
});
