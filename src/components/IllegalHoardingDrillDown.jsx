import { useEffect, useState } from "react";
import axios from "axios";
import { FaFileExcel, FaTimes } from "react-icons/fa";

const DHULE_PREPROD_API_BASE =
  import.meta.env.VITE_DHULE_PREPROD_API_BASE_URL ||
  "https://dashboardprepordapi.dhulecorporation.in/api";

  function formatDate(date) {
  if (!date || date === "-") return "-";

  const d = new Date(date);

  if (isNaN(d.getTime())) return "-";

  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();

  return `${day}-${month}-${year}`;
}

function formatRecord(row, index = 0) {
  return {
    id: `${row.panchanma_no || "PN"}-${index}`,
    userName: row.user_nm || "-",
    panchnamaNo: row.panchanma_no || "-",
    panchnama_date: formatDate(row.panchnama_date),
    noticeNo: row.notice_no || "-",
    noticeAmt: Number(row.notice_amt) || 0,
    captureTime: row.capture_time || "-",
    noticedate: formatDate(row.noticedate),
    noticePendingDays: row.notice_no ? "0" : (row.pending_days ?? 0),
  };
}

export default function IllegalHoardingDrillDown({
  initialFilters = {},
  palette,
  onBack,
}) {
  const selectedUser = initialFilters.userName || "ALL";
  const monthCode = initialFilters.month
    ? String(initialFilters.month).trim().slice(0, 3).toUpperCase()
    : "ALL";

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedRecord, setSelectedRecord] = useState(null);

  useEffect(() => {
    let isActive = true;
    const fetchPanchnamaDetails = async () => {
      setLoading(true);
      setError(null);
      try {
        let targetUsers = [];
        if (selectedUser !== "ALL") {
          targetUsers = [selectedUser];
        } else if (Array.isArray(initialFilters.userList) && initialFilters.userList.length > 0) {
          targetUsers = initialFilters.userList.filter(Boolean);
        } else {
          const summaryRes = await axios.get(
            `${DHULE_PREPROD_API_BASE}/dashboard/DhuleDashboardFetch`,
            {
              params: {
                ulbid: 1670,
                userId: 151,
                flag: "ILLGALHORDING",
                startdt: "",
                enddt: "",
                status: "MONTH",
                statusid: monthCode,
              },
            }
          );
          if (!isActive) return;
          if (summaryRes.data?.success && Array.isArray(summaryRes.data.data)) {
            targetUsers = summaryRes.data.data.map((r) => r.user_nm).filter(Boolean);
          }
        }

        if (targetUsers.length === 0) {
          setRecords([]);
          return;
        }

        const responses = await Promise.all(
          targetUsers.map((userNm) =>
            axios.get(`${DHULE_PREPROD_API_BASE}/dashboard/DhuleDashboardFetch`, {
              params: {
                ulbid: 1670,
                userId: 151,
                flag: "ILLGALHORDING",
                startdt: "",
                enddt: "",
                status: "DETAILS",
                statusid: `${userNm}~${monthCode}`,
              },
            })
          )
        );
        if (!isActive) return;

        const allRows = [];
        responses.forEach((res) => {
          if (res.data?.success && Array.isArray(res.data.data)) {
            res.data.data.forEach((row) => allRows.push(row));
          }
        });
        setRecords(allRows.map(formatRecord));
      } catch (err) {
        if (!isActive) return;
        console.error("IllegalHoardingDetails API error:", err?.message || err);
        setError("Failed to load Panchnama details from server.");
        setRecords([]);
      } finally {
        if (isActive) setLoading(false);
      }
    };

    fetchPanchnamaDetails();
    return () => {
      isActive = false;
    };
  }, [selectedUser, monthCode, initialFilters.userList]);

  const handleExportExcel = async () => {
    if (records.length === 0) return;
    const XLSX = await import("xlsx");
    const exportRows = records.map((rec, idx) => ({
      "Sr. No.": idx + 1,
      "Officer Name": rec.userName,
      "Panchnama No.": rec.panchnamaNo,
      "Panchnama Date": rec.panchnama_date,
      "Notice No.": rec.noticeNo,
      "Notice Date": rec.noticedate,
      "Notice Amount (₹)": Number(rec.noticeAmt) || 0,
      "Notice Pending Days": rec.noticePendingDays,
    }));
    const worksheet = XLSX.utils.json_to_sheet(exportRows);
    worksheet["!cols"] = [
      { wch: 8 },
      { wch: 24 },
      { wch: 22 },
      { wch: 22 },
      { wch: 18 },
      { wch: 14 },
    ];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Panchnama Details");
    XLSX.writeFile(workbook, "Illegal_Hoarding_Panchnama_Details.xlsx");
  };

  return (
    <>
      <div className="cd-section-header cd-ilh-section-header">
        <div style={{ display: "flex", alignItems: "center", gap: "16px", flexWrap: "wrap" }}>
          <button type="button" className="cd-back-btn" onClick={onBack}>
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="15 18 9 12 15 6" />
            </svg>
            Back
          </button>
          <p className="cd-section-title" style={{ color: palette?.main || "#102a6b", margin: 0 }}>
            Panchnama Details {selectedUser !== "ALL" ? `— ${selectedUser}` : "(All Officers)"}
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportExcel}
          disabled={loading || records.length === 0}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            padding: "8px 16px",
            borderRadius: "8px",
            border: "none",
            background: loading || records.length === 0 ? "#cbd5e1" : "#16a34a",
            color: "#ffffff",
            fontSize: "13px",
            fontWeight: 600,
            cursor: loading || records.length === 0 ? "not-allowed" : "pointer",
            boxShadow: loading || records.length === 0 ? "none" : "0 2px 6px rgba(22, 163, 74, 0.25)",
          }}
        >
          <FaFileExcel size={15} />
          Export Excel
        </button>
      </div>

      {loading && (
        <div style={{ padding: "20px", textAlign: "center", color: "#64748b" }}>
          Loading Panchnama Details...
        </div>
      )}
      {error && (
        <div style={{ padding: "20px", textAlign: "center", color: "#ef4444" }}>
          {error}
        </div>
      )}

      {/* Drill-down Table */}
      {!loading && !error && (
        <div className="cd-table-card">
          <div className="cd-table-header">
            <h3 className="cd-table-title">
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ marginRight: 6 }}
              >
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <path d="M3 9h18M3 15h18M9 3v18" />
              </svg>
              Panchnama Details
            </h3>
            <span className="cd-table-count">
              {records.length} Record{records.length !== 1 ? "s" : ""}
            </span>
          </div>

          <div className="cd-table-wrap">
            <table className="cd-table cd-ilh-detail-table">
              <thead>
                <tr>
                  <th>Sr. No.</th>
                  <th>Officer Name</th>
                  <th>Panchnama No.</th>
                  <th>Panchnama date</th>
                  <th>Notice No.</th>
                  <th>Notice date</th>
                  <th style={{ textAlign: "right" }}>Notice Amount (₹)</th>
                <th>Notice Pending Days</th>
                </tr>
              </thead>
              <tbody>
                {records.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: "center", padding: "32px 12px", color: "#64748b" }}>
                      No Panchnama records found.
                    </td>
                  </tr>
                ) : (
                  records.map((rec, idx) => (
                    <tr
                      key={rec.id}
                      className="cd-ilh-detail-row"
                      onClick={() => setSelectedRecord(rec)}
                      title="Click for full details"
                    >
                      <td>{idx + 1}</td>
                      <td style={{ fontWeight: 700, color: "#102a6b" }}>{rec.userName}</td>
                      <td>{rec.panchnamaNo}</td>
                      <td>{rec.panchnama_date}</td>
                      <td>{rec.noticeNo}</td>
                      <td>{rec.noticedate}</td>
                      <td style={{ textAlign: "right", fontWeight: 700 }}>
                        {Number(rec.noticeAmt).toLocaleString("en-IN")}
                      </td>
                      <td style={{ textAlign: "center", fontWeight: 700 }}>{rec.noticePendingDays}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {selectedRecord && (
        <div className="cd-ilh-modal-backdrop" onClick={() => setSelectedRecord(null)}>
          <div className="cd-ilh-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cd-ilh-modal-header">
              <div>
                <h3 className="cd-ilh-modal-title">Panchnama Details</h3>
                <p className="cd-ilh-modal-subtitle">{selectedRecord.panchnamaNo}</p>
              </div>
              <button
                type="button"
                className="cd-ilh-modal-close"
                onClick={() => setSelectedRecord(null)}
                aria-label="Close modal"
              >
                <FaTimes size={16} />
              </button>
            </div>

            <div className="cd-ilh-modal-body">
              <div className="cd-ilh-detail-grid">
                <div className="cd-ilh-detail-item">
                  <span className="cd-ilh-detail-label">Officer Name</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.userName}</span>
                </div>
                <div className="cd-ilh-detail-item">
                  <span className="cd-ilh-detail-label">Panchnama No.</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.panchnamaNo}</span>
                </div>
                <div className="cd-ilh-detail-item">
                  <span className="cd-ilh-detail-label">Panchnama Date</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.panchnama_date}</span>
                </div>
                <div className="cd-ilh-detail-item">
                  <span className="cd-ilh-detail-label">Notice No.</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.noticeNo}</span>
                </div>
                <div className="cd-ilh-detail-item">
                  <span className="cd-ilh-detail-label">Notice Date</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.noticedate}</span>
                </div>
                <div className="cd-ilh-detail-item">
                  <span className="cd-ilh-detail-label">Notice Pending Days</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.noticePendingDays}</span>
                </div>
                <div className="cd-ilh-detail-item">
                  <span className="cd-ilh-detail-label">Notice Amount</span>
                  <span className="cd-ilh-detail-value">
                    ₹ {Number(selectedRecord.noticeAmt).toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
