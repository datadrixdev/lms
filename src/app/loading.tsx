export default function Loading() {
  return (
    <div className="py-2" aria-busy="true" aria-label="Loading page content">
      {/* Header Skeleton */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3 mb-4">
        <div className="w-100" style={{ maxWidth: "520px" }}>
          <div className="lms-skeleton rounded-pill mb-2" style={{ width: "160px", height: "22px" }} />
          <div className="lms-skeleton rounded-3 mb-2" style={{ width: "75%", height: "30px" }} />
          <div className="lms-skeleton rounded-3" style={{ width: "92%", height: "16px" }} />
        </div>
        <div className="lms-skeleton rounded-3 flex-shrink-0" style={{ width: "130px", height: "38px" }} />
      </div>

      {/* Stat Cards Row Skeleton */}
      <div className="row g-3 mb-4">
        {[1, 2, 3, 4].map((item) => (
          <div key={item} className="col-6 col-md-3">
            <div className="card border shadow-sm rounded-4 p-3 bg-white h-100">
              <div className="d-flex align-items-center gap-3">
                <div className="lms-skeleton rounded-3 flex-shrink-0" style={{ width: "40px", height: "40px" }} />
                <div className="w-100">
                  <div className="lms-skeleton rounded mb-2" style={{ width: "70%", height: "12px" }} />
                  <div className="lms-skeleton rounded" style={{ width: "55%", height: "18px" }} />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Main Content Cards Skeleton */}
      <div className="row g-3 g-md-4">
        {[1, 2, 3].map((card) => (
          <div key={card} className="col-12 col-md-6 col-lg-4">
            <div className="card border shadow-sm rounded-4 p-4 bg-white h-100">
              <div className="lms-skeleton rounded-3 mb-3" style={{ width: "48px", height: "48px" }} />
              <div className="lms-skeleton rounded mb-2" style={{ width: "70%", height: "20px" }} />
              <div className="lms-skeleton rounded mb-2" style={{ width: "100%", height: "14px" }} />
              <div className="lms-skeleton rounded mb-4" style={{ width: "85%", height: "14px" }} />
              <div className="lms-skeleton rounded-3 mt-auto" style={{ width: "100%", height: "36px" }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
