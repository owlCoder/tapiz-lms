export const LOGO_TYPES = ["image/png", "image/jpeg", "image/jpg"];
export const MAX_LOGO_BYTES = 2 * 1024 * 1024;
const MAX_SIZE = 200;

/** Reads the picked file and scales it to fit the stored logo size. */
export function readLogo(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const image = new window.Image();
      image.onerror = reject;
      image.onload = () => {
        const scale = Math.min(1, MAX_SIZE / Math.max(image.width, image.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);
        canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/png"));
      };
      image.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}
