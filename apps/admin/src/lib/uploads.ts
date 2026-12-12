import "server-only";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { MAX_UPLOAD_BYTES } from "./product-types";

export class UploadError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

// webp is accepted because the browser shrinks big PNG/JPEGs to WebP before upload.
export type ImageKind = "png" | "jpeg" | "gif" | "webp";

/** Identify the image from its first bytes — the filename/MIME type is user-controlled. */
export function sniffImage(buf: Buffer): ImageKind | null {
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return "png";
  }
  if (buf.length >= 12 && buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") {
    return "webp";
  }
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpeg";
  if (buf.length >= 6) {
    const head = buf.subarray(0, 6).toString("ascii");
    if (head === "GIF87a" || head === "GIF89a") return "gif";
  }
  return null;
}

export type PreparedImage = { body: Buffer; contentType: string; ext: string };

/**
 * PNG/JPEG/WebP are auto-rotated, capped at 1600px on the longest side and saved as
 * WebP (much smaller, same look). GIFs are kept as uploaded so animation survives.
 */
export async function prepareImage(buf: Buffer, kind: ImageKind): Promise<PreparedImage> {
  if (kind === "gif") return { body: buf, contentType: "image/gif", ext: "gif" };
  try {
    const body = await sharp(buf, { failOn: "error" })
      .rotate()
      .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
    return { body, contentType: "image/webp", ext: "webp" };
  } catch {
    throw new UploadError("That image couldn't be read. Try a different file.", 422);
  }
}

function storageConfig() {
  const rawUrl = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!rawUrl || !key) {
    throw new UploadError(
      "Image uploads aren't set up yet. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to the admin app's environment.",
      503,
    );
  }
  let base: URL;
  try {
    base = new URL(rawUrl);
  } catch {
    throw new UploadError("SUPABASE_URL isn't a valid URL.", 503);
  }
  return {
    base: base.origin,
    key,
    bucket: process.env.SUPABASE_PRODUCT_BUCKET?.trim() || "product-images",
  };
}

async function createBucket(cfg: ReturnType<typeof storageConfig>) {
  const res = await fetch(`${cfg.base}/storage/v1/bucket`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${cfg.key}`,
      apikey: cfg.key,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      id: cfg.bucket,
      name: cfg.bucket,
      public: true,
      file_size_limit: MAX_UPLOAD_BYTES,
      allowed_mime_types: ["image/webp", "image/png", "image/jpeg", "image/gif"],
    }),
  });
  // 409 = someone created it between our attempts; fine.
  if (!res.ok && res.status !== 409) {
    const text = await res.text().catch(() => "");
    if (!/already exists/i.test(text)) {
      throw new UploadError("Couldn't prepare the image storage bucket.", 502);
    }
  }
}

/** Uploads to Supabase Storage (public bucket) and returns the image's public URL. */
export async function storeImage(image: PreparedImage): Promise<string> {
  const cfg = storageConfig();
  const month = new Date().toISOString().slice(0, 7);
  const path = `products/${month}/${randomUUID()}.${image.ext}`;
  const endpoint = `${cfg.base}/storage/v1/object/${cfg.bucket}/${path}`;

  const send = () =>
    fetch(endpoint, {
      method: "POST",
      headers: {
        authorization: `Bearer ${cfg.key}`,
        apikey: cfg.key,
        "content-type": image.contentType,
        "cache-control": "max-age=31536000",
        "x-upsert": "false",
      },
      body: new Uint8Array(image.body),
    });

  let res = await send();
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    if (/bucket not found/i.test(text)) {
      await createBucket(cfg);
      res = await send();
    } else {
      console.error("Storage upload failed", res.status, text.slice(0, 300));
      throw new UploadError("Couldn't save the image. Try again.", 502);
    }
  }
  if (!res.ok) {
    console.error("Storage upload failed after bucket create", res.status);
    throw new UploadError("Couldn't save the image. Try again.", 502);
  }
  return `${cfg.base}/storage/v1/object/public/${cfg.bucket}/${path}`;
}
