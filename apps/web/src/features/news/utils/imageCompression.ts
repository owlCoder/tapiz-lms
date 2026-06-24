export async function compressImageToDataUrl(file: File): Promise<string> {
  const img = await loadImage(file);
  const maxWidth = 1400;
  const maxHeight = 1400;
  const scale = Math.min(1, maxWidth / img.width, maxHeight / img.height);
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas nije podržan");

  ctx.drawImage(img, 0, 0, width, height);

  const preferred = file.type === "image/png" ? "image/png" : "image/webp";
  const quality = preferred === "image/png" ? 0.92 : 0.78;
  let dataUrl = canvas.toDataURL(preferred, quality);

  if (dataUrl.length > 700_000) {
    dataUrl = canvas.toDataURL("image/webp", 0.65);
  }

  return dataUrl;
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Neuspelo učitavanje slike"));
    };
    img.src = url;
  });
}

