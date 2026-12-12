// Browser-side helpers for the product image uploader.

const MAX_SIDE = 1600;
const SHRINK_ABOVE_BYTES = 1.5 * 1024 * 1024;

/**
 * Downscales large PNG/JPEG photos to WebP before upload. Phone photos are
 * often 4-5MB, and hosting platforms cap request bodies (Vercel: 4.5MB), so
 * shrinking here keeps big files uploading reliably. GIFs are left alone.
 * Falls back to the original file if anything goes wrong.
 */
export async function shrinkImage(file: File): Promise<File> {
  if (file.type === "image/gif") return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size <= SHRINK_ABOVE_BYTES) {
      bitmap.close();
      return file;
    }
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap.close();
      return file;
    }
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", 0.85),
    );
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], "image.webp", { type: "image/webp" });
  } catch {
    return file;
  }
}

export function isAllowedImageType(file: File): boolean {
  return ["image/png", "image/jpeg", "image/gif"].includes(file.type);
}
