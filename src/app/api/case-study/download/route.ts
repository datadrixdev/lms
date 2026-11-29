import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getCaseStudyById, ensureMongoSynced } from "@/lib/db";
import fs from "fs";
import path from "path";

export async function GET(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    const type = searchParams.get("type") || "dataset"; // "dataset" or "sample"

    if (!id) {
      return NextResponse.json({ error: "Missing case study ID" }, { status: 400 });
    }

    let cs = getCaseStudyById(Number(id));
    if (!cs) {
      await ensureMongoSynced({ tables: ["case_studies"], maxAgeMs: 10000 });
      cs = getCaseStudyById(Number(id));
    }
    if (!cs) {
      return NextResponse.json({ error: "Case study not found" }, { status: 404 });
    }

    const targetUrl = type === "sample" ? cs.sample_submission_gdrive_url : cs.dataset_gdrive_url;
    const slug = (cs.title || "case_study")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "");
    const fallbackFilename = type === "sample" ? `${slug}_sample_submission.csv` : `${slug}_dataset.csv`;

    // 1. Check if targetUrl points to a local file
    if (targetUrl && (targetUrl.startsWith("/") || !targetUrl.startsWith("http"))) {
      const cleanPath = targetUrl.replace(/^\//, "");
      const localFilePath = path.join(process.cwd(), "public", cleanPath);
      if (fs.existsSync(localFilePath)) {
        const fileBuffer = fs.readFileSync(localFilePath);
        const ext = path.extname(localFilePath) || ".csv";
        const contentType =
          ext === ".zip"
            ? "application/zip"
            : ext === ".pdf"
            ? "application/pdf"
            : "text/csv; charset=utf-8";
        return new NextResponse(fileBuffer, {
          status: 200,
          headers: {
            "Content-Type": contentType,
            "Content-Disposition": `attachment; filename="${path.basename(localFilePath)}"`,
            "Content-Length": String(fileBuffer.length),
          },
        });
      }
    }

    // 2. Check if targetUrl is a Google Drive URL
    if (targetUrl && (targetUrl.includes("drive.google.com") || targetUrl.includes("google.com/file"))) {
      const match = targetUrl.match(/\/d\/([a-zA-Z0-9_-]+)/) || targetUrl.match(/[?&]id=([a-zA-Z0-9_-]+)/);
      const fileId = match ? match[1] : null;

      if (fileId && fileId !== "test1234") {
        const gdriveDownloadUrl = `https://drive.google.com/uc?export=download&id=${fileId}&confirm=t`;
        try {
          const upstream = await fetch(gdriveDownloadUrl, {
            headers: {
              "User-Agent":
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            },
          });

          if (upstream.ok) {
            const arrayBuffer = await upstream.arrayBuffer();
            const buffer = Buffer.from(arrayBuffer);
            let filename = fallbackFilename;
            const disposition = upstream.headers.get("content-disposition");
            if (disposition && disposition.includes("filename=")) {
              const fnMatch = disposition.match(/filename="?([^";]+)"?/);
              if (fnMatch && fnMatch[1]) {
                filename = fnMatch[1];
              }
            }

            const contentType = upstream.headers.get("content-type") || "text/csv; charset=utf-8";
            return new NextResponse(buffer, {
              status: 200,
              headers: {
                "Content-Type": contentType,
                "Content-Disposition": `attachment; filename="${filename}"`,
                "Content-Length": String(buffer.length),
              },
            });
          }
        } catch (fetchErr) {
          console.error("Error streaming Google Drive dataset:", fetchErr);
        }
      }
    }

    // 3. Fallback to local default files in public/datasets if needed
    const defaultLocalPath =
      type === "sample"
        ? path.join(process.cwd(), "public", "datasets", "sample_submission.csv")
        : path.join(process.cwd(), "public", "datasets", "ecommerce_churn_dataset.csv");

    if (fs.existsSync(defaultLocalPath)) {
      const fileBuffer = fs.readFileSync(defaultLocalPath);
      return new NextResponse(fileBuffer, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${fallbackFilename}"`,
          "Content-Length": String(fileBuffer.length),
        },
      });
    }

    return NextResponse.json({ error: "Dataset file not available for download" }, { status: 404 });
  } catch (err: any) {
    console.error("Download dataset API error:", err);
    return NextResponse.json({ error: "Failed to download dataset" }, { status: 500 });
  }
}
