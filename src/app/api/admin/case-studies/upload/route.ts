import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import cloudinary from "@/lib/cloudinary";
import path from "path";
import fs from "fs";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.account.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    if (!file) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const isImage = file.type.startsWith("image/") || /\.(png|jpe?g|webp|svg|gif)$/i.test(file.name);
    if (isImage) {
      const uploadRes: any = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: "datadrix/case-studies",
            public_id: `cs_${Date.now()}_${path.parse(file.name).name.replace(/[^a-zA-Z0-9_.-]/g, "_")}`,
            resource_type: "image",
          },
          (err, result) => {
            if (err) reject(err);
            else resolve(result);
          }
        );
        stream.end(buffer);
      });

      return NextResponse.json({
        success: true,
        url: uploadRes.secure_url,
        filename: file.name,
        size: buffer.length,
      });
    }

    // For non-images (e.g. CSVs)
    const uploadsDir = path.join(process.cwd(), "public", "uploads", "case_studies");
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9_.-]/g, "_");
    const filename = `cs_${Date.now()}_${safeName}`;
    const filePath = path.join(uploadsDir, filename);

    fs.writeFileSync(filePath, buffer);

    const publicUrl = `/uploads/case_studies/${filename}`;
    return NextResponse.json({
      success: true,
      url: publicUrl,
      filename: file.name,
      size: buffer.length,
    });
  } catch (err: any) {
    console.error("Admin upload error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
