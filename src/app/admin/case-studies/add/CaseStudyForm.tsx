"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CaseStudyRecord } from "@/lib/db";
import { withBasePath } from "@/lib/basePath";

function normalizeBannerPreview(url?: string | null): string {
  if (!url) return withBasePath("/images/ecommerce-churn-banner.jpg");
  const localCloudinaryMatch = url.match(/^https:\/\/res\.cloudinary\.com\/dellsmpan\/.*?\/datadrix\/images\/([^/?#]+)$/);
  if (localCloudinaryMatch) return withBasePath(`/images/${localCloudinaryMatch[1]}`);
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:")) return url;
  const normalized = url.startsWith("/static/") ? url.replace(/^\/static/, "") : url;
  return withBasePath(normalized);
}

interface CaseStudyFormProps {
  initialCaseStudy?: CaseStudyRecord;
  isEdit?: boolean;
}

const classificationMetrics = [
  { value: "Accuracy", label: "Accuracy" },
  { value: "recall for zero", label: "recall for zero" },
  { value: "recall for one", label: "recall for one" },
  { value: "precision for zero", label: "precision for zero" },
  { value: "precision for one", label: "precision for one" },
  { value: "f1score for zero", label: "f1score for zero" },
  { value: "f1score for one", label: "f1score for one" },
  { value: "Jaccard Score for zero", label: "Jaccard Score for zero" },
  { value: "Jaccard Score for one", label: "Jaccard Score for one" },
  { value: "True Positives (TP)", label: "True Positives (TP)" },
  { value: "True Negatives (TN)", label: "True Negatives (TN)" },
  { value: "False Positives (FP)", label: "False Positives (FP)" },
  { value: "False Negatives (FN)", label: "False Negatives (FN)" },
  { value: "Specificity (True Negative Rate)", label: "Specificity (True Negative Rate)" },
  { value: "Matthews Correlation Coefficient", label: "Matthews Correlation Coefficient" },
  { value: "Cohen's Kappa", label: "Cohen's Kappa" },
];

const regressionMetrics = [
  { value: "Mean Absolute Error (MAE)", label: "Mean Absolute Error (MAE)" },
  { value: "Mean Squared Error (MSE)", label: "Mean Squared Error (MSE)" },
  { value: "Root Mean Squared Error (RMSE)", label: "Root Mean Squared Error (RMSE)" },
  { value: "R-squared (R²)", label: "R-squared (R²)" },
  { value: "Adjusted R-squared", label: "Adjusted R-squared" },
  { value: "Mean Absolute Percentage Error (MAPE)", label: "Mean Absolute Percentage Error (MAPE)" },
  { value: "Median Absolute Error", label: "Median Absolute Error" },
  { value: "Explained Variance Score", label: "Explained Variance Score" },
  { value: "Mean Squared Log Error (MSLE)", label: "Mean Squared Log Error (MSLE)" },
  { value: "Maximum Error", label: "Maximum Error" },
];

export function extractBenchmarkNumber(val?: string | null): string {
  if (!val) return "";
  const match = val.trim().match(/[-+]?[0-9]*\.?[0-9]+/);
  return match ? match[0] : val.trim();
}

export default function CaseStudyForm({
  initialCaseStudy,
  isEdit = false,
}: CaseStudyFormProps) {
  const router = useRouter();

  const [title, setTitle] = useState(initialCaseStudy?.title || "");
  const [description, setDescription] = useState(initialCaseStudy?.description || "");
  const [overview, setOverview] = useState(initialCaseStudy?.overview || "");
  const [imageUrl, setImageUrl] = useState(initialCaseStudy?.image_url || "");
  const [previewSrc, setPreviewSrc] = useState(
    normalizeBannerPreview(initialCaseStudy?.image_url)
  );

  const [datasetGdriveUrl, setDatasetGdriveUrl] = useState(
    initialCaseStudy?.dataset_gdrive_url || ""
  );
  const [sampleSubmissionGdriveUrl, setSampleSubmissionGdriveUrl] = useState(
    initialCaseStudy?.sample_submission_gdrive_url || ""
  );
  const [outputFileUrl, setOutputFileUrl] = useState(
    initialCaseStudy?.output_file_url || ""
  );

  const [datasetMetadata, setDatasetMetadata] = useState(
    initialCaseStudy?.dataset_metadata || ""
  );
  const [problemType, setProblemType] = useState<"Classification" | "Regression" | "aucroc">(
    initialCaseStudy?.category?.toLowerCase() === "regression"
      ? "Regression"
      : initialCaseStudy?.category?.toLowerCase() === "aucroc"
      ? "aucroc"
      : "Classification"
  );
  const [evaluationMetric, setEvaluationMetric] = useState(
    initialCaseStudy?.evaluation_metric ||
      (initialCaseStudy?.category?.toLowerCase() === "regression"
        ? "Mean Absolute Error (MAE)"
        : initialCaseStudy?.category?.toLowerCase() === "aucroc"
        ? "aucroc"
        : "Accuracy")
  );
  const [minAccuracyRequired, setMinAccuracyRequired] = useState(
    extractBenchmarkNumber(initialCaseStudy?.min_accuracy_required) || "88.5"
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadingOutput, setUploadingOutput] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const metadataTextareaRef = useRef<HTMLTextAreaElement>(null);
  const metadataHistoryRef = useRef<string[]>([]);
  const metadataHistoryIdxRef = useRef<number>(-1);

  const pushMetadataHistory = (val: string) => {
    if (metadataHistoryIdxRef.current >= 0 && metadataHistoryRef.current[metadataHistoryIdxRef.current] === val) return;
    const nextHist = metadataHistoryRef.current.slice(0, metadataHistoryIdxRef.current + 1);
    nextHist.push(val);
    if (nextHist.length > 50) nextHist.shift();
    metadataHistoryRef.current = nextHist;
    metadataHistoryIdxRef.current = nextHist.length - 1;
  };

  const handleMetadataUndo = () => {
    if (metadataHistoryIdxRef.current > 0) {
      metadataHistoryIdxRef.current -= 1;
      const prev = metadataHistoryRef.current[metadataHistoryIdxRef.current];
      setDatasetMetadata(prev);
    }
  };

  const handleMetadataRedo = () => {
    if (metadataHistoryIdxRef.current < metadataHistoryRef.current.length - 1) {
      metadataHistoryIdxRef.current += 1;
      const next = metadataHistoryRef.current[metadataHistoryIdxRef.current];
      setDatasetMetadata(next);
    }
  };

  const toggleBoldMetadataTextarea = () => {
    const textarea = metadataTextareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const val = textarea.value;

    if (metadataHistoryRef.current.length === 0) {
      pushMetadataHistory(val);
    }

    if (start === end) {
      // Insert <b></b> and place cursor in between
      const updated = val.substring(0, start) + "<b></b>" + val.substring(end);
      setDatasetMetadata(updated);
      pushMetadataHistory(updated);
      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(start + 3, start + 3);
      }, 0);
      return;
    }

    const selected = val.substring(start, end);
    let replacement = "";
    if (selected.startsWith("<b>") && selected.endsWith("</b>")) {
      replacement = selected.slice(3, -4);
    } else if (selected.startsWith("**") && selected.endsWith("**")) {
      replacement = selected.slice(2, -2);
    } else {
      replacement = `<b>${selected}</b>`;
    }

    const updated = val.substring(0, start) + replacement + val.substring(end);
    setDatasetMetadata(updated);
    pushMetadataHistory(updated);
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start, start + replacement.length);
    }, 0);
  };

  const handleMetadataKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && (e.key === "b" || e.key === "B")) {
      e.preventDefault();
      toggleBoldMetadataTextarea();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && (e.key === "z" || e.key === "Z")) {
      e.preventDefault();
      if (e.shiftKey) {
        handleMetadataRedo();
      } else {
        handleMetadataUndo();
      }
      return;
    }
    if ((e.ctrlKey || e.metaKey) && (e.key === "y" || e.key === "Y")) {
      e.preventDefault();
      handleMetadataRedo();
      return;
    }
  };

  useEffect(() => {
    if (initialCaseStudy) {
      setTitle(initialCaseStudy.title || "");
      setDescription(initialCaseStudy.description || "");
      setOverview(initialCaseStudy.overview || "");
      setImageUrl(initialCaseStudy.image_url || "");
      setPreviewSrc(normalizeBannerPreview(initialCaseStudy.image_url));
      setDatasetGdriveUrl(initialCaseStudy.dataset_gdrive_url || "");
      setSampleSubmissionGdriveUrl(initialCaseStudy.sample_submission_gdrive_url || "");
      setOutputFileUrl(initialCaseStudy.output_file_url || "");
      setDatasetMetadata(initialCaseStudy.dataset_metadata || "");
      const cat = initialCaseStudy.category?.toLowerCase();
      const pType = cat === "regression" ? "Regression" : cat === "aucroc" ? "aucroc" : "Classification";
      setProblemType(pType);
      setEvaluationMetric(
        initialCaseStudy.evaluation_metric ||
          (pType === "Regression"
            ? "Mean Absolute Error (MAE)"
            : pType === "aucroc"
            ? "ROC-AUC Score"
            : "Accuracy")
      );
      setMinAccuracyRequired(
        extractBenchmarkNumber(initialCaseStudy.min_accuracy_required) || "88.5"
      );
    }
  }, [initialCaseStudy]);

  async function handleOutputFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setUploadingOutput(true);
      setError(null);
      try {
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch(withBasePath("/api/admin/case-studies/upload"), {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || "Failed to upload ground truth CSV");
        }
        setOutputFileUrl(data.url);
      } catch (err: any) {
        setError(err.message || "Failed to upload file");
      } finally {
        setUploadingOutput(false);
      }
    }
  }

  const isRegression = problemType === "Regression";
  const metricsList = isRegression
    ? regressionMetrics
    : problemType === "aucroc"
    ? [{ value: "ROC-AUC Score", label: "ROC-AUC Score" }, { value: "aucroc", label: "aucroc" }]
    : classificationMetrics;

  function handleProblemTypeChange(newType: "Classification" | "Regression" | "aucroc") {
    setProblemType(newType);
    if (newType === "Regression") {
      setEvaluationMetric("Mean Absolute Error (MAE)");
      setMinAccuracyRequired("0.85 R-squared (R²)");
    } else if (newType === "aucroc") {
      setEvaluationMetric("ROC-AUC Score");
      setMinAccuracyRequired("0.85 ROC-AUC Score");
    } else {
      setEvaluationMetric("Accuracy");
      setMinAccuracyRequired("88.5% Accuracy");
    }
  }

  async function handleImageFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const localUrl = URL.createObjectURL(file);
      setPreviewSrc(localUrl);
      setUploadingImage(true);
      setError(null);

      try {
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch(withBasePath("/api/admin/case-studies/upload"), {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        if (data.success && data.url) {
          setImageUrl(data.url);
          setPreviewSrc(data.url);
        } else {
          setError(data.error || "Failed to upload image to Cloudinary. Please try again.");
        }
      } catch (err: any) {
        console.error("Banner upload error:", err);
        setError("Error uploading banner image: " + (err.message || err));
      } finally {
        setUploadingImage(false);
      }
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !description.trim() || !datasetGdriveUrl.trim() || !sampleSubmissionGdriveUrl.trim() || !minAccuracyRequired.trim()) {
      setError("Please fill out all required fields marked with *.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const method = isEdit ? "PUT" : "POST";
      const payload: any = {
        title: title.trim(),
        description: description.trim(),
        overview: overview.trim() || null,
        image_url: imageUrl || "/images/ecommerce-churn-banner.jpg",
        dataset_gdrive_url: datasetGdriveUrl.trim(),
        sample_submission_gdrive_url: sampleSubmissionGdriveUrl.trim() || null,
        output_file_url: outputFileUrl.trim() || null,
        dataset_metadata: datasetMetadata.trim() || null,
        min_accuracy_required: extractBenchmarkNumber(minAccuracyRequired) || minAccuracyRequired.trim(),
        category: problemType,
        evaluation_metric: evaluationMetric,
        course: initialCaseStudy?.course || "Data Science & Machine Learning",
        difficulty: initialCaseStudy?.difficulty || "Intermediate",
      };
      if (isEdit && initialCaseStudy?.id) {
        payload.id = initialCaseStudy.id;
      }

      const res = await fetch(withBasePath("/api/admin/case-studies"), {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to save case study");
      }

      router.refresh();
      window.location.href = withBasePath("/admin/case-study");
    } catch (err: any) {
      setError(err.message || "Failed to save case study");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="row justify-content-center">
      <div className="col-lg-10 col-xl-9">
        {/* Top Header */}
        <div className="d-flex justify-content-between align-items-center mb-4">
          <div>
            <div className="d-flex align-items-center gap-2 mb-1">
              <span className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle px-2.5 py-1 fw-semibold">
                <i className="bi bi-briefcase-fill text-warning me-1"></i> Admin Arena Control
              </span>
              <span className="badge bg-light text-secondary border px-2 py-1">
                {isEdit && initialCaseStudy
                  ? `Updating Case Study #${initialCaseStudy.id}`
                  : "New Case Study"}
              </span>
            </div>
            <h1 className="h3 fw-bold text-dark mb-0">
              {isEdit ? "Edit Case Study" : "Add New Case Study"}
            </h1>
          </div>
          <Link href="/admin/case-study" className="btn btn-secondary-datadrix">
            <i className="bi bi-arrow-left me-1"></i> Back to Case Studies
          </Link>
        </div>

        {error && (
          <div className="alert alert-danger alert-dismissible fade show rounded-3 mb-4" role="alert">
            <i className="bi bi-exclamation-triangle-fill me-2"></i>
            {error}
            <button type="button" className="btn-close" onClick={() => setError(null)}></button>
          </div>
        )}

        {/* Main Form Card */}
        <div className="card border shadow-sm rounded-4 overflow-hidden bg-white mb-4">
          <div className="card-header bg-white border-bottom p-3.5">
            <div className="d-flex align-items-center gap-2">
              <div
                className="rounded-3 p-2 bg-primary-subtle text-primary d-flex align-items-center justify-content-center"
                style={{ width: 36, height: 36 }}
              >
                <i className="bi bi-pencil-square"></i>
              </div>
              <div>
                <h6 className="fw-bold text-dark mb-0">Case Study Details</h6>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="p-4" noValidate>
            {/* SECTION 1: GENERAL INFORMATION */}
            <div className="card border rounded-3 p-3.5 p-md-4 mb-4 bg-light-subtle shadow-none">
              <div className="d-flex align-items-center gap-2 mb-3 pb-2 border-bottom">
                <div
                  className="rounded-2 p-1.5 bg-primary-subtle text-primary d-inline-flex align-items-center justify-content-center"
                  style={{ width: 28, height: 28, fontSize: "0.85rem" }}
                >
                  <i className="bi bi-card-text"></i>
                </div>
                <h6 className="fw-bold text-dark mb-0" style={{ fontSize: "0.95rem" }}>
                  General Information
                </h6>
              </div>

              <div className="row g-3">
                {/* Title */}
                <div className="col-12">
                  <label className="form-label small fw-semibold text-dark">
                    Case Study Title <span className="text-danger">*</span>
                  </label>
                  <div className="input-group">
                    <span className="input-group-text bg-white text-secondary">
                      <i className="bi bi-fonts"></i>
                    </span>
                    <input
                      type="text"
                      className="form-control"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Telecommunications Customer Churn & Retention Analysis"
                      required
                    />
                  </div>
                </div>

                {/* Description 1: Short Description (Below Title, max 145 characters) */}
                <div className="col-12">
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <label className="form-label small fw-semibold text-dark mb-0">
                      Short Description (Below Title) <span className="text-danger">*</span>
                    </label>
                    <small
                      className={`text-muted ${
                        description.length >= 145 ? "text-danger fw-bold" : ""
                      }`}
                      id="descCharCounter"
                    >
                      <span>{description.length}</span> / 145 characters
                    </small>
                  </div>
                  <textarea
                    className="form-control bg-white"
                    id="caseDescriptionInput"
                    maxLength={145}
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Short description displayed on case study cards..."
                    required
                  ></textarea>
                </div>

                {/* Picture Upload & Live Thumbnail Preview */}
                <div className="col-md-7">
                  <label className="form-label small fw-semibold text-dark d-flex align-items-center justify-content-between">
                    <span>Picture / Thumbnail Image</span>
                    {uploadingImage && (
                      <span className="text-primary small d-flex align-items-center gap-1">
                        <span className="spinner-border spinner-border-sm" role="status" style={{ width: "0.85rem", height: "0.85rem" }}></span> Uploading to CDN...
                      </span>
                    )}
                  </label>
                  <input
                    type="file"
                    className="form-control bg-white"
                    accept="image/*"
                    onChange={handleImageFileChange}
                    disabled={uploadingImage}
                  />
                  <div className="form-text small text-muted">
                    {uploadingImage ? "Uploading image to Cloudinary..." : "Upload an image or keep default industry banner."}
                  </div>
                </div>

                <div className="col-md-5">
                  <label className="form-label small fw-semibold text-dark">Banner Preview</label>
                  <div
                    className="p-2 bg-white rounded-3 border d-flex align-items-center gap-3"
                    style={{ minHeight: "48px" }}
                  >
                    <img
                      id="imagePreview"
                      src={previewSrc}
                      alt="Banner Preview"
                      className="rounded-2 border object-fit-cover shadow-xs"
                      style={{ width: "72px", height: "44px", flexShrink: 0 }}
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = withBasePath(
                          "/images/ecommerce-churn-banner.jpg"
                        );
                      }}
                    />
                    <div className="lh-sm">
                      <div className="fw-semibold text-dark small" style={{ fontSize: "0.8rem" }}>
                        Live Banner
                      </div>
                      <div className="text-muted" style={{ fontSize: "0.72rem" }}>
                        Student portal display
                      </div>
                    </div>
                  </div>
                </div>

                {/* Description 2: Case Study (Overview Section, No word limit) */}
                <div className="col-12">
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <label className="form-label small fw-semibold text-dark mb-0">
                      Case Study (Overview Section)
                    </label>
                    <small className="text-muted">No word limit</small>
                  </div>
                  <textarea
                    className="form-control bg-white"
                    id="caseOverviewInput"
                    rows={6}
                    value={overview}
                    onChange={(e) => setOverview(e.target.value)}
                    placeholder="Full business context, background, objectives, and domain walkthrough..."
                  ></textarea>
                </div>
              </div>
            </div>

            {/* SECTION 2: CLOUD RESOURCES & DATASET LINKS */}
            <div className="card border rounded-3 p-3.5 p-md-4 mb-4 bg-light-subtle shadow-none">
              <div className="d-flex align-items-center gap-2 mb-3 pb-2 border-bottom">
                <div
                  className="rounded-2 p-1.5 bg-success-subtle text-success d-inline-flex align-items-center justify-content-center"
                  style={{ width: 28, height: 28, fontSize: "0.85rem" }}
                >
                  <i className="bi bi-cloud-arrow-down-fill"></i>
                </div>
                <h6 className="fw-bold text-dark mb-0" style={{ fontSize: "0.95rem" }}>
                  Dataset &amp; File Links
                </h6>
              </div>

              <div className="row g-3">
                {/* Dataset Link */}
                <div className="col-md-6">
                  <label className="form-label small fw-semibold text-dark">
                    Google Drive Link for Download Dataset (ZIP / CSV){" "}
                    <span className="text-danger">*</span>
                  </label>
                  <div className="input-group">
                    <span className="input-group-text bg-white text-primary">
                      <i className="bi bi-file-earmark-zip-fill"></i>
                    </span>
                    <input
                      type="url"
                      className="form-control"
                      value={datasetGdriveUrl}
                      onChange={(e) => setDatasetGdriveUrl(e.target.value)}
                      placeholder="https://drive.google.com/file/d/..."
                      required
                    />
                  </div>
                </div>

                {/* Sample Submission */}
                <div className="col-md-6">
                  <label className="form-label small fw-semibold text-dark">
                    Google Drive Link for Sample Submission (Image Format){" "}
                    <span className="text-danger">*</span>
                  </label>
                  <div className="input-group">
                    <span className="input-group-text bg-white text-success">
                      <i className="bi bi-file-earmark-image"></i>
                    </span>
                    <input
                      type="url"
                      className="form-control"
                      value={sampleSubmissionGdriveUrl}
                      onChange={(e) => setSampleSubmissionGdriveUrl(e.target.value)}
                      placeholder="https://drive.google.com/file/d/..."
                      required
                    />
                  </div>
                </div>

                {/* Output File Link (Admin Only) */}
                <div className="col-12">
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <label className="form-label small fw-semibold text-dark mb-0">
                      Output File{" "}
                      <span className="badge bg-secondary-subtle text-secondary border ms-1">
                        Admin Only
                      </span>
                    </label>
                    <span className="small text-muted" style={{ fontSize: "0.78rem" }}>
                      Ground truth actual dataset used to verify student predictions
                    </span>
                  </div>
                  <div className="input-group">
                    <span className="input-group-text bg-white text-warning">
                      <i className="bi bi-file-earmark-check-fill"></i>
                    </span>
                    <input
                      type="text"
                      className="form-control"
                      value={outputFileUrl}
                      onChange={(e) => setOutputFileUrl(e.target.value)}
                      placeholder="e.g. /uploads/case_studies/actual.csv or Google Drive link or local path"
                    />
                    <label
                      className="btn btn-outline-primary mb-0 d-flex align-items-center gap-1"
                      style={{ cursor: "pointer" }}
                      title="Upload Ground Truth CSV directly"
                    >
                      <i className="bi bi-upload"></i>
                      <span>{uploadingOutput ? "Uploading..." : "Upload CSV"}</span>
                      <input
                        type="file"
                        accept=".csv"
                        className="d-none"
                        onChange={handleOutputFileUpload}
                        disabled={uploadingOutput}
                      />
                    </label>
                  </div>
                  <div className="form-text small text-muted">
                    This file contains the ground truth (actual labels/values) and is never revealed to students.
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION 3: DATASET METADATA & BENCHMARK */}
            <div className="card border rounded-3 p-3.5 p-md-4 mb-4 bg-light-subtle shadow-none">
              <div className="d-flex align-items-center gap-2 mb-3 pb-2 border-bottom">
                <div
                  className="rounded-2 p-1.5 bg-info-subtle text-info d-inline-flex align-items-center justify-content-center"
                  style={{ width: 28, height: 28, fontSize: "0.85rem" }}
                >
                  <i className="bi bi-speedometer2"></i>
                </div>
                <h6 className="fw-bold text-dark mb-0" style={{ fontSize: "0.95rem" }}>
                  Metadata &amp; Evaluation Benchmark
                </h6>
              </div>

              <div className="row g-3">
                {/* Metadata & Data Dictionary */}
                <div className="col-12">
                  <div className="d-flex align-items-center justify-content-between mb-1">
                    <label className="form-label small fw-semibold text-dark mb-0">
                      Dataset Metadata &amp; Data Dictionary
                    </label>
                    <button
                      type="button"
                      className="btn btn-sm btn-white border py-0.5 px-2 rounded d-inline-flex align-items-center gap-1 shadow-2xs"
                      style={{ fontSize: "0.75rem", backgroundColor: "#ffffff" }}
                      onClick={toggleBoldMetadataTextarea}
                      title="Bold selected text (Ctrl+B)"
                    >
                      <i className="bi bi-type-bold text-primary"></i>
                      <span className="fw-medium">Bold</span>
                      <kbd className="bg-light text-muted border px-1 rounded ms-0.5" style={{ fontSize: "0.65rem" }}>Ctrl+B</kbd>
                    </button>
                  </div>
                  <textarea
                    ref={metadataTextareaRef}
                    className="form-control bg-white"
                    rows={5}
                    value={datasetMetadata}
                    onChange={(e) => setDatasetMetadata(e.target.value)}
                    onKeyDown={handleMetadataKeyDown}
                    placeholder="List columns, types, missing values, and data schema... Select text and press Ctrl+B to bold"
                  ></textarea>
                  <div className="form-text small text-muted">
                    Tip: Highlight any word and press <kbd className="bg-light border px-1">Ctrl+B</kbd> to make it bold (wraps in <code>&lt;b&gt;...&lt;/b&gt;</code>).
                  </div>
                </div>

                {/* Minimum Accuracy Benchmark */}
                <div className="col-md-4">
                  <label className="form-label small fw-semibold text-dark">
                    Minimum Accuracy Required at least (Benchmark Score){" "}
                    <span className="text-danger">*</span>
                  </label>
                  <div className="input-group">
                    <span className="input-group-text bg-white text-warning">
                      <i className="bi bi-speedometer2"></i>
                    </span>
                    <input
                      type="number"
                      step="any"
                      className="form-control"
                      id="minAccuracyInput"
                      value={minAccuracyRequired}
                      onChange={(e) => setMinAccuracyRequired(e.target.value)}
                      placeholder="e.g. 95.5 or 0.85"
                      required
                    />
                  </div>
                  <div className="form-text small text-muted" style={{ fontSize: "0.72rem" }}>
                    Enter numeric score only (e.g. 95.5 or 0.85). Metric is selected alongside.
                  </div>
                </div>

                {/* Dropdown 1: Problem Type (Classification or Regression) */}
                <div className="col-md-4">
                  <label className="form-label small fw-semibold text-dark" htmlFor="problemTypeSelect">
                    Problem Type <span className="text-danger">*</span>
                  </label>
                  <div className="input-group">
                    <span className="input-group-text bg-white text-primary">
                      <i className="bi bi-diagram-3-fill"></i>
                    </span>
                    <select
                      className="form-select"
                      id="problemTypeSelect"
                      value={problemType}
                      onChange={(e) =>
                        handleProblemTypeChange(
                          e.target.value as "Classification" | "Regression" | "aucroc"
                        )
                      }
                    >
                      <option value="Classification">Classification</option>
                      <option value="Regression">Regression</option>
                      <option value="aucroc">aucroc</option>
                    </select>
                  </div>
                </div>

                {/* Dropdown 2: Evaluation Metric */}
                <div className="col-md-4" id="metricContainer">
                  <label className="form-label small fw-semibold text-dark" htmlFor="evaluationMetricSelect" id="metricLabel">
                    <span id="metricLabelText">Metric</span> <span className="text-danger">*</span>
                  </label>
                  <div className="input-group">
                    <span className="input-group-text bg-white text-info" id="metricIconContainer">
                      <i className={isRegression ? "bi bi-graph-up" : "bi bi-bullseye"} id="metricIcon"></i>
                    </span>
                    <select
                      className="form-select"
                      id="evaluationMetricSelect"
                      value={evaluationMetric}
                      onChange={(e) => setEvaluationMetric(e.target.value)}
                    >
                      {metricsList.map((m) => (
                        <option key={m.value} value={m.value}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* Form Submission Footer */}
            <div className="border-top pt-4 mt-2 d-flex justify-content-between align-items-center">
              <Link
                href="/admin/case-study"
                className="btn btn-secondary-datadrix btn-offwhite"
                style={{
                  backgroundColor: "#f8f9fa",
                  borderColor: "#dee2e6",
                  color: "#495057",
                }}
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={loading || uploadingImage}
                className="btn btn-primary-datadrix px-4"
              >
                <i className="bi bi-check2-circle me-1"></i>
                {uploadingImage
                  ? "Uploading Image..."
                  : loading
                  ? "Saving..."
                  : isEdit
                  ? "Save Changes"
                  : "Publish Case Study"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
