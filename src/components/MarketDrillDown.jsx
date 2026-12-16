import { useEffect, useState } from "react";
import axios from "axios";
import { FaFileExcel, FaTimes } from "react-icons/fa";

const DHULE_PREPROD_API_BASE =
  import.meta.env.VITE_DHULE_PREPROD_API_BASE_URL ||
  "https://dashboardprepordapi.dhulecorporation.in/api";

function formatMarketRecord(row, index = 0) {
  const rawDate = row.application_dt
    ? String(row.application_dt)
    : row.applicationDate
    ? String(row.applicationDate)
    : "";
  return {
    id: `${row.applications_no || row.applicationNo || "MRK"}-${index}`,
    applicationNo: row.applications_no || row.application_no || row.applicationNo || "-",
    applicationDate: rawDate ? rawDate.slice(0, 10) : "-",
    ward: row.ward_name || row.ward || "-",
    applicantName: String(row.applicant_name || row.applicantName || "-").trim(),
    natureOfBusiness: String(
      row.business_nature || row.nature_of_business || row.natureOfBusiness || "-"
    ).trim(),
  };
}

export default function MarketDrillDown({
  initialFilters = {},
  palette,
  onBack,
}) {
  const selectedWard = initialFilters.ward || "ALL";
  const selectedWardId =
    initialFilters.wardId != null && initialFilters.wardId !== "ALL"
      ? String(initialFilters.wardId)
      : "";
  const monthCode = initialFilters.month
    ? String(initialFilters.month).trim().slice(0, 3).toUpperCase()
    : "ALL";

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedRecord, setSelectedRecord] = useState(null);

  useEffect(() => {
    let isActive = true;
    const fetchMarketDetails = async () => {
      setLoading(true);
      setError(null);
      try {
        let wardIds = selectedWardId
          ? [selectedWardId]
          : Array.isArray(initialFilters.wardList)
          ? initialFilters.wardList.map((w) => String(w.wardId)).filter(Boolean)
          : [];

        if (wardIds.length === 0) {
          const summaryRes = await axios.get(
            `${DHULE_PREPROD_API_BASE}/dashboard/DhuleDashboardFetch`,
            {
              params: {
                ulbid: 1670,
                userId: 151,
                flag: "MARKET",
                startdt: "",
                enddt: "",
                status: "MONTH",
                statusid: monthCode,
              },
            }
          );
          if (!isActive) return;
          if (summaryRes.data?.success && Array.isArray(summaryRes.data.data)) {
            wardIds = summaryRes.data.data
              .map((r) => (r.wardid != null ? String(r.wardid) : ""))
              .filter(Boolean);
          }
        }

        if (wardIds.length === 0) {
          setRecords([]);
          return;
        }

        const responses = await Promise.all(
          wardIds.map((wid) =>
            axios.get(`${DHULE_PREPROD_API_BASE}/dashboard/DhuleDashboardFetch`, {
              params: {
                ulbid: 1670,
                userId: 151,
                flag: "MARKET",
                startdt: "",
                enddt: "",
                status: "DETAILS",
                statusid: `${monthCode}~${wid}`,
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
        setRecords(allRows.map(formatMarketRecord));
      } catch (err) {
        if (!isActive) return;
        console.error("Market Details API error:", err?.message || err);
        setError("Failed to load market application details from server.");
        setRecords([]);
      } finally {
        if (isActive) setLoading(false);
      }
    };

    fetchMarketDetails();
    return () => {
      isActive = false;
    };
  }, [selectedWardId, monthCode, initialFilters.wardList]);

  const handleExportExcel = async () => {
    if (records.length === 0) return;
    const XLSX = await import("xlsx");
    const exportRows = records.map((rec, idx) => ({
      "Sr. No.": idx + 1,
      "Application No": rec.applicationNo,
      "Application Date": rec.applicationDate,
      Ward: rec.ward,
      "Applicant Name": rec.applicantName,
      "Nature of Business": rec.natureOfBusiness,
    }));
    const worksheet = XLSX.utils.json_to_sheet(exportRows);
    worksheet["!cols"] = [
      { wch: 8 },
      { wch: 18 },
      { wch: 16 },
      { wch: 16 },
      { wch: 30 },
      { wch: 30 },
    ];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Market Applications");
    XLSX.writeFile(workbook, "Market_License_Applications.xlsx");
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
            Market License — Application Details{" "}
            {selectedWard !== "ALL" ? `(${selectedWard})` : "(All Wards)"}
            {monthCode !== "ALL" ? ` — ${monthCode}` : ""}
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
          Loading Market Applications...
        </div>
      )}
      {error && (
        <div style={{ padding: "20px", textAlign: "center", color: "#ef4444" }}>
          {error}
        </div>
      )}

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
              Received Application List
            </h3>
            <span className="cd-table-count">
              {records.length} Application{records.length !== 1 ? "s" : ""}
            </span>
          </div>

          <div className="cd-table-wrap">
            <table className="cd-table cd-ilh-detail-table">
              <thead>
                <tr>
                  <th>Sr. No.</th>
                  <th>Application No</th>
                  <th>Application Date</th>
                  <th>Ward</th>
                  <th>Applicant Name</th>
                  <th>Nature of Business</th>
                </tr>
              </thead>
              <tbody>
                {records.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: "center", padding: "32px 12px", color: "#64748b" }}>
                      No application records found.
                    </td>
                  </tr>
                ) : (
                  records.map((rec, idx) => (
                    <tr
                      key={rec.id}
                      className="cd-ilh-detail-row"
                      onClick={() => setSelectedRecord(rec)}
                      title="Click for application details"
                    >
                      <td>{idx + 1}</td>
                      <td>
                        <a
                          href="#market-application-detail"
                          className="cd-ilh-link"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setSelectedRecord(rec);
                          }}
                        >
                          {rec.applicationNo}
                        </a>
                      </td>
                      <td style={{ whiteSpace: "nowrap" }}>{rec.applicationDate}</td>
                      <td>{rec.ward}</td>
                      <td style={{ fontWeight: 700, color: "#102a6b" }}>{rec.applicantName}</td>
                      <td>{rec.natureOfBusiness}</td>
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
                <h3 className="cd-ilh-modal-title">Market Application Details</h3>
                <p className="cd-ilh-modal-subtitle">
                  Application No: {selectedRecord.applicationNo}
                </p>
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
                  <span className="cd-ilh-detail-label">Application No</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.applicationNo}</span>
                </div>
                <div className="cd-ilh-detail-item">
                  <span className="cd-ilh-detail-label">Application Date</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.applicationDate}</span>
                </div>
                <div className="cd-ilh-detail-item">
                  <span className="cd-ilh-detail-label">Ward</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.ward}</span>
                </div>
                <div className="cd-ilh-detail-item">
                  <span className="cd-ilh-detail-label">Applicant Name</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.applicantName}</span>
                </div>
                <div className="cd-ilh-detail-item cd-ilh-detail-item--full">
                  <span className="cd-ilh-detail-label">Nature of Business</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.natureOfBusiness}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
