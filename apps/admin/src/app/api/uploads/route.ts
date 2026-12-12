import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { MAX_UPLOAD_BYTES } from "@/lib/product-types";
import { prepareImage, sniffImage, storeImage, UploadError } from "@/lib/uploads";

export async function POST(request: Request) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid upload." }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "Choose an image to upload." }, { status: 400 });
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json({ error: "Images can be up to 5MB." }, { status: 413 });
  }

  try {
    const buf = Buffer.from(await file.arrayBuffer());
    const kind = sniffImage(buf);
    if (!kind) {
      return NextResponse.json({ error: "Use a PNG, JPG or GIF image." }, { status: 415 });
    }
    const url = await storeImage(await prepareImage(buf, kind));
    return NextResponse.json({ url }, { status: 201 });
  } catch (error) {
    if (error instanceof UploadError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Upload failed", error);
    return NextResponse.json({ error: "Upload failed. Try again." }, { status: 500 });
  }
}
