import { NextResponse } from "next/server";
import { getCaseStudyById, ensureMongoSynced } from "@/lib/db";
import fs from "fs";
import path from "path";

function generateCsvPreviewSvg(csvContent: string): Buffer {
  const lines = csvContent.trim().split(/\r?\n/).filter(Boolean).slice(0, 8);
  const rows = lines.map((line) => line.split(",").map((c) => c.trim()));
  const headers = rows[0] || ["Column1", "Column2"];
  const dataRows = rows.slice(1);

  const colCount = Math.max(headers.length, 1);
  const width = 560;
  const colWidth = Math.floor((width - 40) / colCount);
  const rowHeight = 36;
  const height = 90 + rows.length * rowHeight;

  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <defs>
      <linearGradient id="hdrGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#4f46e5" />
        <stop offset="100%" stop-color="#3730a3" />
      </linearGradient>
      <filter id="shadow" x="-5%" y="-5%" width="110%" height="110%">
        <feDropShadow dx="0" dy="2" stdDeviation="3" flood-opacity="0.08" />
      </filter>
    </defs>
    
    <rect width="${width}" height="${height}" fill="#f8fafc" rx="12" stroke="#e2e8f0" stroke-width="1.5" />
    
    <!-- Title Bar -->
    <rect x="1" y="1" width="${width - 2}" height="42" fill="url(#hdrGrad)" rx="11" />
    <circle cx="24" cy="21" r="5" fill="#ef4444" opacity="0.8" />
    <circle cx="38" cy="21" r="5" fill="#f59e0b" opacity="0.8" />
    <circle cx="52" cy="21" r="5" fill="#10b981" opacity="0.8" />
    <text x="${width / 2}" y="26" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif" font-size="12" font-weight="600" fill="#ffffff" letter-spacing="0.5">
      SAMPLE SUBMISSION FORMAT (CSV PREVIEW)
    </text>

    <!-- Header Row -->
    <g transform="translate(20, 56)">
      <rect x="0" y="0" width="${width - 40}" height="32" fill="#e0e7ff" rx="6" />
      ${headers
        .map(
          (h, i) =>
            `<text x="${i * colWidth + 16}" y="21" font-family="-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif" font-size="12" font-weight="700" fill="#312e81">${h}</text>`
        )
        .join("")}
    </g>

    <!-- Data Rows -->
    <g transform="translate(20, 96)">
      ${dataRows
        .map((row, rIdx) => {
          const y = rIdx * rowHeight;
          const bg = rIdx % 2 === 0 ? "#ffffff" : "#f1f5f9";
          return `
            <rect x="0" y="${y}" width="${width - 40}" height="${rowHeight - 4}" fill="${bg}" rx="4" stroke="#e2e8f0" stroke-width="0.5" />
            ${row
              .map(
                (cell, cIdx) =>
                  `<text x="${cIdx * colWidth + 16}" y="${y + 20}" font-family="Courier New, monospace" font-size="11" font-weight="500" fill="#1e293b">${cell}</text>`
              )
              .join("")}
          `;
        })
        .join("")}
    </g>
  </svg>`;

  return Buffer.from(svg, "utf-8");
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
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

    const targetUrl = cs.sample_submission_gdrive_url || "";

    // 1. Local file path
    if (
      targetUrl &&
      (targetUrl.startsWith("/") || (!targetUrl.startsWith("http://") && !targetUrl.startsWith("https://")))
    ) {
      const cleanPath = targetUrl.replace(/^\//, "");
      const localFilePath = path.join(process.cwd(), "public", cleanPath);
      if (fs.existsSync(localFilePath)) {
        const fileBuffer = fs.readFileSync(localFilePath);
        const ext = path.extname(localFilePath).toLowerCase();

        if (ext === ".csv") {
          const svgBuffer = generateCsvPreviewSvg(fileBuffer.toString("utf-8"));
          return new NextResponse(new Uint8Array(svgBuffer), {
            status: 200,
            headers: {
              "Content-Type": "image/svg+xml; charset=utf-8",
              "Content-Disposition": "inline",
              "Cache-Control": "public, max-age=3600",
            },
          });
        }

        const contentType =
          ext === ".png"
            ? "image/png"
            : ext === ".jpg" || ext === ".jpeg"
            ? "image/jpeg"
            : ext === ".webp"
            ? "image/webp"
            : ext === ".svg"
            ? "image/svg+xml"
            : ext === ".pdf"
            ? "application/pdf"
            : "text/csv; charset=utf-8";

        return new NextResponse(new Uint8Array(fileBuffer), {
          status: 200,
          headers: {
            "Content-Type": contentType,
            "Content-Disposition": "inline",
            "Cache-Control": "public, max-age=3600",
          },
        });
      }
    }

    // 2. Google Drive Link
    if (targetUrl && (targetUrl.includes("drive.google.com") || targetUrl.includes("google.com/file"))) {
      const match =
        targetUrl.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) ||
        targetUrl.match(/\/d\/([a-zA-Z0-9_-]+)/) ||
        targetUrl.match(/[?&]id=([a-zA-Z0-9_-]+)/);
      const fileId = match ? match[1] : null;

      if (fileId && fileId !== "test1234") {
        const candidates = [
          `https://lh3.googleusercontent.com/d/${fileId}`,
          `https://drive.google.com/thumbnail?id=${fileId}&sz=w1600`,
          `https://drive.google.com/uc?export=download&id=${fileId}`,
        ];

        for (const cUrl of candidates) {
          try {
            const upstream = await fetch(cUrl, {
              headers: {
                "User-Agent":
                  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
              },
            });

            if (upstream.ok) {
              const arrayBuffer = await upstream.arrayBuffer();
              const upstreamType = upstream.headers.get("content-type") || "image/png";

              if (upstreamType.includes("image") || !upstreamType.includes("text/html")) {
                return new NextResponse(new Uint8Array(arrayBuffer), {
                  status: 200,
                  headers: {
                    "Content-Type": upstreamType.includes("image") ? upstreamType : "image/png",
                    "Content-Disposition": "inline",
                    "Cache-Control": "public, max-age=3600",
                  },
                });
              }
            }
          } catch (err) {}
        }
      }
    }

    // 3. Direct HTTP image link
    if (targetUrl && (targetUrl.startsWith("http://") || targetUrl.startsWith("https://"))) {
      try {
        const upstream = await fetch(targetUrl);
        if (upstream.ok) {
          const arrayBuffer = await upstream.arrayBuffer();
          const contentType = upstream.headers.get("content-type") || "image/png";
          return new NextResponse(new Uint8Array(arrayBuffer), {
            status: 200,
            headers: {
              "Content-Type": contentType,
              "Content-Disposition": "inline",
              "Cache-Control": "public, max-age=3600",
            },
          });
        }
      } catch (err) {}
    }

    return NextResponse.json({ error: "No image preview available" }, { status: 404 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
