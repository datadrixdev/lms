import { SignJWT } from "jose";
import fs from "fs";

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "datadrix-secret-key-production-lms-super-secure"
);

async function createToken(accountId) {
  return await new SignJWT({ accountId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(JWT_SECRET);
}

async function runTests() {
  const token = await createToken(2); // Student Nitin
  const cookie = `datadrix_session=${token}`;
  console.log("Generated token for student Nitin (accountId: 2)");

  const tests = [
    {
      name: "TEST 1: Case Study 1 (Classification - Accuracy)",
      id: "1",
      file: "C:/Users/Dell/Desktop/accuracy_model/sample_data/classification_predicted.csv",
      filename: "classification_predicted.csv",
    },
    {
      name: "TEST 2: Case Study 2 (Classification - Precision for one)",
      id: "2",
      file: "C:/Users/Dell/Desktop/accuracy_model/sample_data/classification_predicted.csv",
      filename: "classification_predicted.csv",
    },
    {
      name: "TEST 3: Case Study 3 (Regression - MAE)",
      id: "3",
      file: "C:/Users/Dell/Desktop/accuracy_model/sample_data/regression_predicted.csv",
      filename: "regression_predicted.csv",
    },
    {
      name: "TEST 4: Case Study 4 (aucroc - ROC-AUC Score)",
      id: "4",
      file: "C:/Users/Dell/Desktop/accuracy_model/sample_data/sample_roc_threshold_fpr_tpr.csv",
      filename: "sample_roc_threshold_fpr_tpr.csv",
    },
  ];

  for (const t of tests) {
    console.log("\n========================================================");
    console.log(t.name);
    const form = new FormData();
    form.append("caseStudyId", t.id);
    const buf = fs.readFileSync(t.file);
    form.append("file", new Blob([new Uint8Array(buf)]), t.filename);

    const res = await fetch("http://127.0.0.1:5000/api/case-study/evaluate", {
      method: "POST",
      headers: {
        Cookie: cookie,
      },
      body: form,
    });
    const data = await res.json();
    console.log("Response status:", res.status);
    console.log("Success:", data.success);
    console.log("Problem Type:", data.problemType);
    console.log("Target Metric:", data.targetMetric);
    console.log("Calculated Score:", data.formattedScore);
    console.log("Benchmark Required:", data.benchmarkRequired);
    console.log("Passed Benchmark:", data.passedBenchmark);
    console.log("Leaderboard Rank:", data.rank);
    console.log("Total Metrics:", data.metrics?.length);
    if (data.metrics && data.metrics.length > 0) {
      console.log("First few metrics:", data.metrics.slice(0, 3));
    }
    if (!data.success) {
      console.error("Error details:", data.error);
    }
  }

  // TEST 5: Verify Submissions endpoint
  console.log("\n========================================================");
  console.log("TEST 5: Check User Submissions from /api/case-study/submissions");
  const subRes = await fetch("http://127.0.0.1:5000/api/case-study/submissions", {
    headers: { Cookie: cookie },
  });
  const subData = await subRes.json();
  console.log("Submissions response status:", subRes.status);
  console.log("Submissions count:", subData.submissions?.length);
  if (subData.submissions) {
    for (const s of subData.submissions) {
      console.log(` - CS #${s.case_study_id}: Metric=${s.target_metric}, Score=${s.accuracy}, Passed=${s.passed_benchmark}, Rank=${s.rank}`);
    }
  }
}

runTests().catch(console.error);
