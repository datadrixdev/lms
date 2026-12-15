"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { McqShortRecord } from "@/lib/db";
import { withBasePath } from "@/lib/basePath";
import {
  MCQ_SHORT_CATEGORIES,
  McqShortCategory,
  extractYouTubeVideoId,
  getYouTubeShortThumbnailUrl,
} from "@/app/mcq-shorts/categories";

interface AdminMcqShortsClientProps {
  initialShorts: McqShortRecord[];
}

export default function AdminMcqShortsClient({ initialShorts }: AdminMcqShortsClientProps) {
  const [shorts, setShorts] = useState<McqShortRecord[]>(initialShorts);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<McqShortCategory>("Python");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [description, setDescription] = useState("");
  const [filterCategory, setFilterCategory] = useState<string>("All");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const previewVideoId = extractYouTubeVideoId(youtubeUrl);

  const filteredShorts = useMemo(() => {
    if (filterCategory === "All") return shorts;
    return shorts.filter((s) => s.category.toLowerCase() === filterCategory.toLowerCase());
  }, [shorts, filterCategory]);

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setYoutubeUrl("");
    setDescription("");
  };

  const handleEdit = (item: McqShortRecord) => {
    setEditingId(item.id);
    setTitle(item.title);
    const matched = MCQ_SHORT_CATEGORIES.find(
      (c) => c.toLowerCase() === item.category.toLowerCase()
    );
    setCategory(matched || "Python");
    setYoutubeUrl(item.youtube_url);
    setDescription(item.description || "");
    setError(null);
    setNotice(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!title.trim()) {
      setError("Please enter a title for the YouTube Short.");
      return;
    }
    if (!previewVideoId) {
      setError("Please paste a valid YouTube Shorts URL (e.g. https://www.youtube.com/shorts/XXXXXXXXXXX).");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(withBasePath("/api/admin/mcq-shorts"), {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingId,
          title: title.trim(),
          category,
          youtube_url: youtubeUrl.trim(),
          description: description.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save MCQ Short.");
        return;
      }
      setShorts(data.shorts || []);
      setNotice(editingId ? "MCQ Short updated!" : `MCQ Short added under ${category}!`);
      resetForm();
    } catch {
      setError("Network error while saving MCQ Short.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(withBasePath(`/api/admin/mcq-shorts?id=${id}`), {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to delete MCQ Short.");
        return;
      }
      setShorts(data.shorts || []);
      if (editingId === id) resetForm();
      setNotice("MCQ Short deleted.");
    } catch {
      setError("Network error while deleting MCQ Short.");
    }
  }

  return (
    <div>
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3 mb-4">
        <div>
          <h1 className="h3 fw-bold text-dark mb-1">Manage MCQ Shorts (YouTube Shorts)</h1>
          <p className="text-muted small mb-0">
            Add YouTube Shorts links organized into Python, MySQL, Excel, PowerBI, Machine Learning, Deep Learning, Statistics, Spark, Kafka, Pandas, and NumPy.
          </p>
        </div>
        <div className="d-flex align-items-center gap-2 flex-wrap">
          <Link href="/mcq-shorts" className="btn btn-outline-primary btn-sm px-3 py-2 fw-semibold">
            <i className="bi bi-eye me-1"></i> Preview Student View
          </Link>
          <Link href="/admin/dashboard" className="btn btn-secondary-datadrix">
            <i className="bi bi-arrow-left me-1"></i> Admin Dashboard
          </Link>
        </div>
      </div>

      {/* Add / Edit Short Form */}
      <div className="datadrix-card mb-4">
        <h2 className="h6 fw-bold text-dark mb-3">
          <i className="bi bi-play-btn-fill text-danger me-2"></i>
          {editingId ? "Edit YouTube Short" : "Add New YouTube Short"}
        </h2>

        {error && (
          <div className="alert alert-danger py-2 px-3 small mb-3">{error}</div>
        )}
        {notice && (
          <div className="alert alert-success py-2 px-3 small mb-3">{notice}</div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="row g-3">
            <div className="col-md-5">
              <label className="form-label small fw-semibold">MCQ Question / Short Title *</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. Python List vs Tuple Tricky Output MCQ"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="col-md-3">
              <label className="form-label small fw-semibold">Category *</label>
              <select
                className="form-select"
                value={category}
                onChange={(e) => setCategory(e.target.value as McqShortCategory)}
              >
                {MCQ_SHORT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-md-4">
              <label className="form-label small fw-semibold">YouTube Shorts URL *</label>
              <input
                type="url"
                className="form-control"
                placeholder="https://www.youtube.com/shorts/..."
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                required
              />
            </div>

            <div className="col-12">
              <label className="form-label small fw-semibold">Short Topic / Hint (Optional)</label>
              <input
                type="text"
                className="form-control"
                placeholder="Optional 1-line summary or answer hint"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            {previewVideoId && (
              <div className="col-12">
                <div className="d-inline-flex align-items-center gap-3 p-2 bg-light border rounded-3">
                  <img
                    src={getYouTubeShortThumbnailUrl(previewVideoId)}
                    alt="YouTube thumbnail preview"
                    className="rounded"
                    style={{ width: "54px", height: "80px", objectFit: "cover" }}
                  />
                  <div className="small">
                    <div className="fw-semibold text-success">
                      <i className="bi bi-check-circle-fill me-1"></i> Valid YouTube Video ID Detected
                    </div>
                    <div className="text-muted font-monospace">{previewVideoId}</div>
                  </div>
                </div>
              </div>
            )}

            <div className="col-12 d-flex align-items-center gap-2">
              <button type="submit" disabled={saving} className="btn btn-primary-datadrix px-4">
                {saving ? "Saving..." : editingId ? "Update Short" : "Add MCQ Short"}
              </button>
              {editingId && (
                <button type="button" onClick={resetForm} className="btn btn-outline-secondary">
                  Cancel Edit
                </button>
              )}
            </div>
          </div>
        </form>
      </div>

      {/* Existing Shorts List */}
      <div className="datadrix-card">
        <div className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2 mb-3">
          <h2 className="h6 fw-bold text-dark mb-0">
            Published MCQ Shorts ({filteredShorts.length})
          </h2>
          <select
            className="form-select form-select-sm"
            style={{ maxWidth: "220px" }}
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
          >
            <option value="All">All Categories</option>
            {MCQ_SHORT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {filteredShorts.length === 0 ? (
          <div className="text-center text-muted py-4 small">
            No YouTube Shorts added yet{filterCategory !== "All" ? ` in ${filterCategory}` : ""}. Use the form above to add one.
          </div>
        ) : (
          <div className="row g-3">
            {filteredShorts.map((item) => (
              <div key={item.id} className="col-12 col-md-6 col-lg-4">
                <div className="card border rounded-4 p-3 h-100 bg-white">
                  <div className="d-flex gap-3">
                    <img
                      src={getYouTubeShortThumbnailUrl(item.video_id)}
                      alt={item.title}
                      className="rounded-3 flex-shrink-0"
                      style={{ width: "68px", height: "110px", objectFit: "cover" }}
                    />
                    <div className="min-w-0 d-flex flex-column flex-grow-1">
                      <span className="badge bg-light text-primary border align-self-start mb-1">
                        {item.category}
                      </span>
                      <div className="fw-bold text-dark small mb-1">{item.title}</div>
                      {item.description && (
                        <div className="text-muted mb-2" style={{ fontSize: "0.75rem" }}>
                          {item.description}
                        </div>
                      )}
                      <div className="mt-auto d-flex align-items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleEdit(item)}
                          className="btn btn-sm btn-outline-primary py-0.5 px-2"
                          style={{ fontSize: "0.75rem" }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          className="btn btn-sm btn-outline-danger py-0.5 px-2"
                          style={{ fontSize: "0.75rem" }}
                        >
                          Delete
                        </button>
                        <a
                          href={item.youtube_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ms-auto small text-muted"
                        >
                          <i className="bi bi-youtube text-danger"></i>
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
