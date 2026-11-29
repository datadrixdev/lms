"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { withBasePath } from "@/lib/basePath";

const COURSE_OPTIONS = [
  "Data Science & Machine Learning",
  "Python",
  "Data Science",
  "Mysql",
  "Power",
  "Data Analytics",
  "Python and Mysql",
  "Data Engineering",
  "Genai",
  "Digital Marketing",
  "Playwight Automation",
  "Java Programming",
  "Agentic Ai",
  "Pyspark",
];

const DURATION_OPTIONS = [
  "1 Month",
  "2 Month",
  "3 Month",
  "4 Month",
  "5 Month",
  "6 Month",
  "7 Month",
  "8 Month",
];

export default function StudentRegisterForm() {
  const router = useRouter();
  const [studentId, setStudentId] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [course, setCourse] = useState("Python");
  const [tier, setTier] = useState("professional");
  const [startDate, setStartDate] = useState(new Date().toISOString().split("T")[0]);
  const [duration, setDuration] = useState("6 Month");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(withBasePath("/api/admin/students"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          student_id: studentId,
          username,
          email,
          phone,
          course,
          student_type: tier,
          start_date: startDate,
          duration,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Failed to register student");
        setLoading(false);
        return;
      }

      // Hard navigation to bypass client router cache and display the freshly registered student
      window.location.href = withBasePath("/admin/students");
    } catch (err: any) {
      setError("An error occurred during student registration.");
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="h3 fw-bold text-dark mb-1">Enroll New Student</h1>
          <p className="text-muted small mb-0">
            Register an institutional student and automatically provision an active LMS account.
          </p>
        </div>
        <Link href="/admin/students" className="btn btn-secondary-datadrix">
          <i className="bi bi-arrow-left me-1"></i> Back to Roster
        </Link>
      </div>

      {error && (
        <div className="alert alert-danger py-2 px-3 small rounded-3 mb-3">
          <i className="bi bi-exclamation-triangle-fill me-1"></i> {error}
        </div>
      )}

      <div className="card border shadow-sm rounded-4 p-4 bg-white" style={{ maxWidth: "800px" }}>
        <form onSubmit={handleSubmit}>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label fw-semibold">Student ID</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. DD8X3F9K2P (Optional - auto-generated)"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value.toUpperCase())}
              />
              <small className="text-muted" style={{ fontSize: "0.75rem" }}>
                10-character ID starting with DD. Auto-generated uniquely if left blank.
              </small>
            </div>

            <div className="col-md-6">
              <label className="form-label fw-semibold">Full Name</label>
              <input
                type="text"
                className="form-control"
                placeholder="Student Full Name"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>

            <div className="col-md-6">
              <label className="form-label fw-semibold">Email Address</label>
              <input
                type="email"
                className="form-control"
                placeholder="student@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="col-md-6">
              <label className="form-label fw-semibold">Mobile Number</label>
              <input
                type="tel"
                className="form-control"
                placeholder="+91 9876543210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </div>

            <div className="col-md-6">
              <label className="form-label fw-semibold">Enrolled Course</label>
              <select
                className="form-select"
                value={course}
                onChange={(e) => setCourse(e.target.value)}
              >
                {COURSE_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-md-6">
              <label className="form-label fw-semibold">Plan Tier</label>
              <select
                className="form-select"
                value={tier}
                onChange={(e) => setTier(e.target.value)}
              >
                <option value="professional">Professional Plan (Full Access &amp; 3-Device Security)</option>
                <option value="free">Free Plan (Limited Access)</option>
              </select>
            </div>

            <div className="col-md-6">
              <label className="form-label fw-semibold">Batch Start Date</label>
              <input
                type="date"
                className="form-control"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
              />
            </div>

            <div className="col-md-6">
              <label className="form-label fw-semibold">Program Duration</label>
              <select
                className="form-select"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
              >
                {DURATION_OPTIONS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="d-flex justify-content-end gap-2 pt-4 mt-3 border-top">
            <Link href="/admin/students" className="btn btn-secondary-datadrix">
              Cancel
            </Link>
            <button type="submit" disabled={loading} className="btn btn-primary-datadrix px-4">
              {loading ? "Registering..." : "Enroll Student"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
