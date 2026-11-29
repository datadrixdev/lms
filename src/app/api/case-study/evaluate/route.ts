import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import {
  getCaseStudyById,
  saveCaseStudySubmission,
  getUserCaseStudySubmissions,
  ensureMongoSynced,
} from "@/lib/db";
import path from "path";
import fs from "fs";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized. Please log in." }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const caseStudyId = formData.get("caseStudyId") || formData.get("case_study_id");
    const file = (formData.get("file") || formData.get("predicted_file")) as File | null;

    if (!caseStudyId) {
      return NextResponse.json({ error: "Missing caseStudyId" }, { status: 400 });
    }

    if (!file) {
      return NextResponse.json({ error: "Please upload your predicted result CSV file." }, { status: 400 });
    }

    let caseStudy = getCaseStudyById(Number(caseStudyId));
    if (!caseStudy) {
      await ensureMongoSynced({ tables: ["case_studies"], maxAgeMs: 10000 });
      caseStudy = getCaseStudyById(Number(caseStudyId));
    }
    if (!caseStudy) {
      return NextResponse.json({ error: "Case study not found." }, { status: 404 });
    }

    // 1. Recognize Problem Type from case study category
    const rawCat = (caseStudy.category || "Classification").trim().toLowerCase();
    let problemType: "classification" | "regression" | "auc_roc" = "classification";
    if (rawCat.includes("reg")) {
      problemType = "regression";
    } else if (rawCat.includes("auc") || rawCat.includes("roc")) {
      problemType = "auc_roc";
    } else {
      problemType = "classification";
    }

    // 2. Recognize Target Metric from case study evaluation_metric
    const targetMetric = (
      caseStudy.evaluation_metric ||
      (problemType === "regression"
        ? "Mean Absolute Error (MAE)"
        : problemType === "auc_roc"
        ? "ROC-AUC Score"
        : "Accuracy")
    ).trim();

    // 3. Resolve Actual Ground Truth Data ("Output File Admin Only")
    let actualBuffer: Buffer | null = null;
    const outputFile = caseStudy.output_file_url?.trim() || "";

    if (outputFile) {
      if (outputFile.startsWith("http://") || outputFile.startsWith("https://")) {
        let fetchUrl = outputFile;
        const gdriveMatch = outputFile.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
        if (gdriveMatch && gdriveMatch[1]) {
          fetchUrl = `https://drive.google.com/uc?export=download&id=${gdriveMatch[1]}`;
        }
        try {
          const resp = await fetch(fetchUrl, {
            headers: { "User-Agent": "Mozilla/5.0" },
            signal: AbortSignal.timeout(10000),
          });
          if (resp.ok) {
            const text = await resp.text();
            if (!text.trim().startsWith("<!doctype html") && !text.includes("<html")) {
              actualBuffer = Buffer.from(text, "utf-8");
            }
          }
        } catch (err) {
          console.warn("Failed to download output_file_url from remote URL:", err);
        }
      } else {
        // Local path or relative path
        let localPath = outputFile;
        if (outputFile.startsWith("/")) {
          localPath = path.join(process.cwd(), "public", outputFile.replace(/^\//, ""));
        }
        if (fs.existsSync(localPath)) {
          actualBuffer = fs.readFileSync(localPath);
        } else {
          const altPath = path.resolve(process.cwd(), outputFile);
          if (fs.existsSync(altPath)) {
            actualBuffer = fs.readFileSync(altPath);
          }
        }
      }
    }

    // Fallback to bundled sample actual files if admin output file is unreachable/unset
    if (!actualBuffer) {
      let filename = "";
      if (problemType === "regression") {
        filename = "house_price_regression_actual.csv";
      } else if (problemType === "auc_roc") {
        filename = "aucroc_benchmark_actual.csv";
      } else {
        filename = "ecommerce_churn_actual.csv";
      }

      const candidatePaths = [
        path.join(process.cwd(), "public", "uploads", "case_studies", filename),
        path.resolve("./public/uploads/case_studies", filename),
        path.resolve(process.cwd(), "public", "uploads", "case_studies", filename),
      ];

      for (const p of candidatePaths) {
        if (fs.existsSync(p)) {
          try {
            actualBuffer = fs.readFileSync(p);
            break;
          } catch (e) {
            // ignore
          }
        }
      }

      // If still not found locally (e.g. running on Vercel lambda), fetch from live site URL
      if (!actualBuffer) {
        try {
          const appUrl = (process.env.APP_BASE_URL || "https://lms-rust-beta.vercel.app").replace(/\/+$/, "");
          const fetchAssetUrl = appUrl.endsWith("/lms")
            ? `${appUrl}/uploads/case_studies/${filename}`
            : `${appUrl}/lms/uploads/case_studies/${filename}`;
          const res = await fetch(fetchAssetUrl);
          if (res.ok) {
            const txt = await res.text();
            actualBuffer = Buffer.from(txt, "utf-8");
          }
        } catch (e) {
          console.warn("Failed remote fetch of fallback actual CSV:", e);
        }
      }
    }

    // 4. Read User's Predicted Result File
    const predBytes = await file.arrayBuffer();
    const predBuffer = Buffer.from(predBytes);

    // 5. Construct Multipart Payload for Evaluation API
    const flaskFormData = new FormData();
    flaskFormData.append("problem_type", problemType);

    if (problemType === "auc_roc") {
      const firstLine = predBuffer.toString("utf-8").split(/\r?\n/)[0].toLowerCase();
      if (firstLine.includes("threshold") && firstLine.includes("fpr") && firstLine.includes("tpr")) {
        flaskFormData.append("roc_file", new Blob([new Uint8Array(predBuffer)], { type: "text/csv" }), file.name);
      } else {
        if (actualBuffer) {
          flaskFormData.append("actual_file", new Blob([new Uint8Array(actualBuffer)], { type: "text/csv" }), "actual.csv");
        }
        flaskFormData.append("predicted_file", new Blob([new Uint8Array(predBuffer)], { type: "text/csv" }), file.name);
      }
    } else {
      if (!actualBuffer) {
        return NextResponse.json(
          {
            error:
              "No actual ground truth dataset ('Output File Admin Only') configured for this case study. Please contact administrator.",
          },
          { status: 400 }
        );
      }
      flaskFormData.append("actual_file", new Blob([new Uint8Array(actualBuffer)], { type: "text/csv" }), "actual.csv");
      flaskFormData.append("predicted_file", new Blob([new Uint8Array(predBuffer)], { type: "text/csv" }), file.name);
    }

    // 6. Call the Headless Evaluation API (https://accuracy-model.vercel.app/evaluate)
    const evalApiUrl =
      process.env.ACCURACY_MODEL_API_URL ||
      "https://accuracy-model.vercel.app/evaluate";

    const flaskRes = await fetch(evalApiUrl, {
      method: "POST",
      body: flaskFormData,
    });

    const evalResult = await flaskRes.json();
    if (!flaskRes.ok || evalResult.status !== "success") {
      return NextResponse.json(
        {
          error: evalResult.error || "Model evaluation failed",
          details: evalResult.details,
        },
        { status: 400 }
      );
    }

    // 7. Match and Extract the Target Metric
    const metrics: Array<{ name: string; value: number; formatted_value: string }> =
      evalResult.metrics || [];

    const normTarget = targetMetric.toLowerCase().replace(/[^a-z0-9]/g, "");
    let matchedMetric = metrics.find(
      (m) => m.name.toLowerCase().replace(/[^a-z0-9]/g, "") === normTarget
    );

    if (!matchedMetric) {
      if (problemType === "auc_roc") {
        matchedMetric = metrics.find((m) => m.name.includes("ROC-AUC")) || {
          name: "ROC-AUC Score",
          value: evalResult.auc_score || 0,
          formatted_value: (evalResult.auc_score || 0).toFixed(4),
        };
      } else if (problemType === "regression") {
        matchedMetric =
          metrics.find((m) => m.name.toLowerCase().includes(normTarget)) ||
          metrics.find((m) => m.name.includes("Mean Absolute Error")) ||
          metrics[0];
      } else {
        matchedMetric =
          metrics.find((m) => m.name.toLowerCase().includes(normTarget)) ||
          metrics.find((m) => m.name === "Accuracy") ||
          metrics[0];
      }
    }

    const finalMetricName = matchedMetric?.name || targetMetric;
    const finalValue = matchedMetric?.value ?? 0;
    const formattedScore = matchedMetric?.formatted_value ?? String(finalValue);

    // 8. Check Benchmark
    const benchmarkStr = caseStudy.min_accuracy_required || "";
    const numMatch = benchmarkStr.match(/([0-9]+(\.[0-9]+)?)/);
    const benchmarkNum = numMatch ? parseFloat(numMatch[1]) : 0;
    const isPct =
      benchmarkStr.includes("%") ||
      (benchmarkNum > 1 &&
        (finalMetricName.toLowerCase().includes("accuracy") ||
          finalMetricName.toLowerCase().includes("f1") ||
          finalMetricName.toLowerCase().includes("precision") ||
          finalMetricName.toLowerCase().includes("recall")));

    let passedBenchmark = true;
    if (benchmarkNum > 0) {
      const lowerIsBetter = ["error", "loss", "mae", "mse", "rmse", "mape"].some((kw) =>
        finalMetricName.toLowerCase().includes(kw)
      );
      if (lowerIsBetter) {
        passedBenchmark = finalValue <= benchmarkNum;
      } else {
        const compareVal =
          isPct || (benchmarkNum > 1 && finalValue <= 1) ? finalValue * 100 : finalValue;
        passedBenchmark = compareVal >= benchmarkNum;
      }
    }

    // 9. Compute Leaderboard Rank
    let rank = 3;
    if (problemType === "classification" || problemType === "auc_roc") {
      const scoreCheck = isPct ? finalValue : finalValue;
      if (scoreCheck >= 0.94) rank = 1;
      else if (scoreCheck >= 0.92) rank = 2;
      else if (scoreCheck >= 0.85) rank = 3;
      else if (scoreCheck >= 0.75) rank = 4;
      else rank = 5;
    } else {
      // Regression: lower MAE / higher R²
      if (finalMetricName.includes("R²") || finalMetricName.includes("R-squared")) {
        if (finalValue >= 0.95) rank = 1;
        else if (finalValue >= 0.90) rank = 2;
        else if (finalValue >= 0.80) rank = 3;
        else rank = 4;
      } else {
        // e.g. MAE / RMSE
        if (finalValue <= 5000) rank = 1;
        else if (finalValue <= 10000) rank = 2;
        else if (finalValue <= 20000) rank = 3;
        else rank = 4;
      }
    }

    // 10. Persist Submission in Database
    saveCaseStudySubmission({
      account_id: session.account.id,
      case_study_id: caseStudy.id,
      model_name: file.name,
      problem_type: problemType,
      target_metric: finalMetricName,
      target_score: finalValue,
      formatted_score: formattedScore,
      passed_benchmark: passedBenchmark,
      rank,
      metrics_json: JSON.stringify(metrics),
    });

    return NextResponse.json({
      success: true,
      caseStudyId: caseStudy.id,
      caseStudyTitle: caseStudy.title,
      problemType,
      targetMetric: finalMetricName,
      targetScore: finalValue,
      formattedScore,
      passedBenchmark,
      benchmarkRequired: caseStudy.min_accuracy_required,
      rank,
      modelName: file.name,
      metrics,
      summary: evalResult.summary_statistics || {},
      confusionMatrix: evalResult.confusion_matrix || null,
      perClassMetrics: evalResult.per_class_metrics || [],
      evaluationId: evalResult.evaluation_id,
      exportUrls: evalResult.export_urls || {},
    });
  } catch (err: any) {
    console.error("Case study evaluation error:", err);
    return NextResponse.json(
      {
        error: `Evaluation failed: ${err.message || "Internal server error"}`,
      },
      { status: 500 }
    );
  }
}
