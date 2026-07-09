import QRCode from "qrcode-generator";

// Renders arbitrary text as a QR code data-URL, client-side (no server round-trip).
export function buildQrDataUrl(text: string): string {
  const qr = QRCode(0, "M");
  qr.addData(text);
  qr.make();
  const cellSize = 5, margin = cellSize * 2;
  const size = qr.getModuleCount() * cellSize + margin * 2;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas context is not available");
  }
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = "#000000";
  for (let row = 0; row < qr.getModuleCount(); row++)
    for (let col = 0; col < qr.getModuleCount(); col++)
      if (qr.isDark(row, col))
        ctx.fillRect(margin + col * cellSize, margin + row * cellSize, cellSize, cellSize);
  return canvas.toDataURL();
}
