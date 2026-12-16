import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { FaFileExcel, FaTimes } from "react-icons/fa";

const DHULE_PREPROD_API_BASE =
  import.meta.env.VITE_DHULE_PREPROD_API_BASE_URL ||
  "https://dashboardprepordapi.dhulecorporation.in/api";

const MONTHS_ORDER = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const DEFAULT_DEPT_STATUS_ID_MAP = {
  "birth and death department / जन्म-मृत्यू विभाग": 1,
  "admin department / प्रशासन विभाग": 2,
  "property tax department (घरपट्टी विभाग)": 7,
  "fire department / अग्निशमन विभाग": 10,
  "encroachment department (अतिक्रमण विभाग).": 19,
  "town planning department / नगररचना विभाग": 23,
  "water supply department / पाणीपुरवठा विभाग": 24,
  "construction department / pwd / बांधकाम विभाग (pwd)": 26,
  "health administration & management department": 40,
  "environment department/ पर्यावरण विभाग": 42,
  "electrical department / विद्युत विभाग": 44,
};

function normalizeDeptKey(name) {
  return String(name || "").replace(/\s+/g, " ").trim().toLowerCase();
}

function getMonthDateRange(activeMonth) {
  if (!activeMonth) return { startdt: "", enddt: "" };
  const parts = String(activeMonth).trim().split(/\s+/);
  const mStr = parts[0] || "";
  const yNum = Number(parts[1]) || new Date().getFullYear();
  const mIdx = MONTHS_ORDER.findIndex(
    (m) => m.toLowerCase() === mStr.slice(0, 3).toLowerCase()
  );
  if (mIdx < 0) return { startdt: "", enddt: "" };
  const lastDay = new Date(yNum, mIdx + 1, 0).getDate();
  const mm = String(mIdx + 1).padStart(2, "0");
  return {
    startdt: `${yNum}-${mm}-01`,
    enddt: `${yNum}-${mm}-${String(lastDay).padStart(2, "0")}`,
  };
}

function formatComplaintRecord(row, index = 0) {
  const rawDate = row.received ? String(row.received).slice(0, 10) : "";
  return {
    id: `${row.resolved || "CMP"}-${index}`,
    complaintNo: row.resolved || "-",
    complaintDate: rawDate,
    department: String(row.department_name || "-").replace(/\s+/g, " ").trim(),
    ward: row.prabhag_name || "-",
    name: row.complName || "-",
    pendingAt: row.user || "-",
    pending_days: row.pending_days || "-",
    status: row.pending || "Pending",
  };
}

export default function GrievancesDrillDown({
  initialFilters = {},
  palette,
  onBack,
}) {
  const selectedDepartment =
    initialFilters.department &&
    String(initialFilters.department).trim().toUpperCase() !== "ALL"
      ? normalizeDeptKey(initialFilters.department)
      : "ALL";

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedRecord, setSelectedRecord] = useState(null);

  const deptMap = useMemo(() => {
    const map = { ...DEFAULT_DEPT_STATUS_ID_MAP };
    (initialFilters.departmentList || []).forEach((d) => {
      if (d.statusId) {
        map[normalizeDeptKey(d.department)] = d.statusId;
      }
    });
    return map;
  }, [initialFilters.departmentList]);

  useEffect(() => {
    let isActive = true;
    const fetchPendingComplaints = async () => {
      setLoading(true);
      setError(null);
      try {
        const { startdt, enddt } = getMonthDateRange(initialFilters.activeMonth);

        const fetchByStatusId = async (statusId) => {
          const res = await axios.get(
            `${DHULE_PREPROD_API_BASE}/dashboard/DhuleDashboardFetch`,
            {
              params: {
                ulbid: 1670,
                userId: 151,
                flag: "CRMD",
                startdt,
                enddt,
                status: "PENDING",
                statusid: statusId,
              },
            }
          );
          if (res.data?.success && Array.isArray(res.data.data)) {
            return res.data.data;
          }
          return [];
        };

        let rawRows = [];
        if (selectedDepartment !== "ALL") {
          const statusId = deptMap[selectedDepartment] ?? initialFilters.statusId;
          if (statusId) {
            rawRows = await fetchByStatusId(statusId);
          } else {
            const allRows = await fetchByStatusId("");
            rawRows = allRows.filter(
              (r) => normalizeDeptKey(r.department_name) === selectedDepartment
            );
          }
        } else {
          rawRows = await fetchByStatusId("");
        }

        if (!isActive) return;

        const pendingRows = rawRows
          .filter((r) => {
            const st = String(r.pending || "").trim().toLowerCase();
            return st !== "close" && st !== "closed" && st !== "resolved";
          })
          .map(formatComplaintRecord);

        setRecords(pendingRows);
      } catch (err) {
        if (!isActive) return;
        console.error("DhuleDashboardFetch Page 2 error:", err);
        setError(err?.response?.data?.message || err?.message || "Failed to load pending complaints");
        setRecords([]);
      } finally {
        if (isActive) setLoading(false);
      }
    };

    fetchPendingComplaints();
    return () => {
      isActive = false;
    };
  }, [selectedDepartment, deptMap, initialFilters.statusId, initialFilters.activeMonth]);

  const handleExportExcel = async () => {
    if (records.length === 0) return;
    const XLSX = await import("xlsx");
    const exportRows = records.map((rec, idx) => ({
      "Sr. No.": idx + 1,
      "Complaint No": rec.complaintNo,
      "Complaint Date": rec.complaintDate,
      "Complaint Name": rec.name,
      "Department Name": rec.department,
      "Prabhag / Ward": rec.ward,
      "Pending Days": rec.pending_days,
      "Pending at (Employee Name)": rec.pendingAt,
      Status: rec.status,
    }));
    const worksheet = XLSX.utils.json_to_sheet(exportRows);
    worksheet["!cols"] = [
      { wch: 8 },
      { wch: 18 },
      { wch: 14 },
      { wch: 42 },
      { wch: 36 },
      { wch: 16 },
      { wch: 24 },
      { wch: 22 },
    ];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Pending Complaints");
    XLSX.writeFile(workbook, "Grievances_Pending_Complaints.xlsx");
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
            Grievances — Pending Complaints Drill-Down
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
          Loading Pending Complaints...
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
              Pending Grievances List
            </h3>
            <span className="cd-table-count">
              {records.length} Complaint{records.length !== 1 ? "s" : ""}
            </span>
          </div>

          <div className="cd-table-wrap">
            <table className="cd-table cd-ilh-detail-table">
              <thead>
                <tr>
                  <th>Sr. No.</th>
                  <th>Complaint No</th>
                  <th>Complaint Date</th>
                  <th>Complaint Name</th>
                  <th>Department Name</th>
                  <th>Prabhag / Ward</th>
                  <th>Pending Days</th>
                  <th>Pending at (Employee Name)</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {records.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: "center", padding: "32px 12px", color: "#64748b" }}>
                      No pending complaints found.
                    </td>
                  </tr>
                ) : (
                  records.map((rec, idx) => (
                    <tr
                      key={rec.id}
                      className="cd-ilh-detail-row"
                      onClick={() => setSelectedRecord(rec)}
                      title="Click for full complaint details"
                    >
                      <td>{idx + 1}</td>
                      <td>
                        <a
                          href="#complaint-detail"
                          className="cd-ilh-link"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setSelectedRecord(rec);
                          }}
                        >
                          {rec.complaintNo}
                        </a>
                      </td>
                      <td style={{ whiteSpace: "nowrap" }}>{rec.complaintDate}</td>
                      <td style={{ fontWeight: 700, color: "#102a6b", maxWidth: "280px" }}>{rec.name}</td>
                      <td>{rec.department}</td>
                      <td>{rec.ward}</td>
                      <td>
                        <span className="cd-badge cd-badge--low">{rec.pending_days || "-"}</span>
                      </td>
                      
                      <td>
                        <span className="cd-badge cd-badge--medium">{rec.pendingAt}</span>
                      </td>
                      <td>
                        <span className="cd-badge cd-badge--low">{rec.status}</span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Further Drill-Down Modal */}
      {selectedRecord && (
        <div className="cd-ilh-modal-backdrop" onClick={() => setSelectedRecord(null)}>
          <div className="cd-ilh-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cd-ilh-modal-header">
              <div>
                <h3 className="cd-ilh-modal-title">Complaint Further Details</h3>
                <p className="cd-ilh-modal-subtitle">{selectedRecord.complaintNo}</p>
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
                  <span className="cd-ilh-detail-label">Complaint No</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.complaintNo}</span>
                </div>
                <div className="cd-ilh-detail-item">
                  <span className="cd-ilh-detail-label">Complaint Date</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.complaintDate}</span>
                </div>
                <div className="cd-ilh-detail-item">
                  <span className="cd-ilh-detail-label">Department Name</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.department}</span>
                </div>
                <div className="cd-ilh-detail-item">
                  <span className="cd-ilh-detail-label">Prabhag / Ward</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.ward}</span>
                </div>
                <div className="cd-ilh-detail-item">
                  <span className="cd-ilh-detail-label">Pending at (Employee Name)</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.pendingAt}</span>
                </div>
                <div className="cd-ilh-detail-item">
                  <span className="cd-ilh-detail-label">Status</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.status}</span>
                </div>
                <div className="cd-ilh-detail-item">
                  <span className="cd-ilh-detail-label">Pending Days</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.pending_days || "-"}</span>
                </div>
                <div className="cd-ilh-detail-item">
                  <span className="cd-ilh-detail-label">Complaint Name</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.name}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
