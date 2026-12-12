import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { FaClock, FaBuilding, FaCheckCircle, FaTimes } from "react-icons/fa";

const DHULE_UAT_API_BASE =
  import.meta.env.VITE_DHULE_API_BASE_URL ||
  "https://dmadashboardapiuat.nagarkaryavalinew.com/api";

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

function getDateRangeParams(fromDate, toDate, month, year) {
  if (fromDate || toDate) {
    return { startdt: fromDate || "", enddt: toDate || "" };
  }
  if (month && month !== "ALL") {
    const y = year && year !== "ALL" ? Number(year) : new Date().getFullYear();
    const mIdx = MONTHS_ORDER.indexOf(month);
    if (mIdx >= 0) {
      const lastDay = new Date(y, mIdx + 1, 0).getDate();
      const mm = String(mIdx + 1).padStart(2, "0");
      return {
        startdt: `${y}-${mm}-01`,
        enddt: `${y}-${mm}-${String(lastDay).padStart(2, "0")}`,
      };
    }
  }
  if (year && year !== "ALL") {
    return { startdt: `${year}-01-01`, enddt: `${year}-12-31` };
  }
  return { startdt: "", enddt: "" };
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
    status: row.pending || "Pending",
  };
}

export default function GrievancesDrillDown({
  initialFilters = {},
  palette,
  onBack,
}) {
  const [selectedDepartment, setSelectedDepartment] = useState(
    initialFilters.department ? normalizeDeptKey(initialFilters.department) : "ALL"
  );
  const [selectedWard, setSelectedWard] = useState(initialFilters.ward || "ALL");
  const [selectedFromDate, setSelectedFromDate] = useState(initialFilters.fromDate || "");
  const [selectedToDate, setSelectedToDate] = useState(initialFilters.toDate || "");
  const [selectedMonth, setSelectedMonth] = useState(initialFilters.month || "ALL");
  const [selectedYear, setSelectedYear] = useState(initialFilters.year || "ALL");
  const [searchText, setSearchText] = useState("");

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedRecord, setSelectedRecord] = useState(null);

  const departmentList = useMemo(() => {
    return initialFilters.departmentList || [];
  }, [initialFilters.departmentList]);

  const deptMap = useMemo(() => {
    const map = { ...DEFAULT_DEPT_STATUS_ID_MAP };
    departmentList.forEach((d) => {
      if (d.statusId) {
        map[normalizeDeptKey(d.department)] = d.statusId;
      }
    });
    return map;
  }, [departmentList]);

  // Direct Backend API Call for Pending Grievances List
  useEffect(() => {
    let isActive = true;
    const fetchPendingComplaints = async () => {
      setLoading(true);
      setError(null);
      try {
        const { startdt, enddt } = getDateRangeParams(
          selectedFromDate,
          selectedToDate,
          selectedMonth,
          selectedYear
        );

        const fetchByStatusId = async (statusId) => {
          const res = await axios.get(`${DHULE_UAT_API_BASE}/dashboard/DhuleDashboardFetch`, {
            params: {
              ulbid: 1670,
              userId: 151,
              flag: "CRMD",
              startdt,
              enddt,
              status: "PENDING",
              statusid: statusId,
            },
          });
          if (res.data?.success && Array.isArray(res.data.data)) {
            return res.data.data;
          }
          return [];
        };

        let rawRows = [];
        if (selectedDepartment !== "ALL") {
          const statusId =
            deptMap[selectedDepartment] ??
            (initialFilters.department &&
            normalizeDeptKey(initialFilters.department) === selectedDepartment
              ? initialFilters.statusId
              : undefined);

          if (statusId) {
            rawRows = await fetchByStatusId(statusId);
          } else {
            rawRows = [];
          }
        } else {
          const uniqueIds = Array.from(new Set(Object.values(deptMap).filter(Boolean)));
          const results = await Promise.all(
            uniqueIds.map((sid) => fetchByStatusId(sid).catch(() => []))
          );
          rawRows = results.flat();
        }

        if (!isActive) return;

        // Filter out closed/resolved rows so only pending complaints are listed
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
  }, [
    selectedDepartment,
    selectedFromDate,
    selectedToDate,
    selectedMonth,
    selectedYear,
    deptMap,
    initialFilters.department,
    initialFilters.statusId,
  ]);

  const departmentOptions = useMemo(() => {
    const items = departmentList.map((d) => ({
      key: normalizeDeptKey(d.department),
      label: d.department,
    }));
    const seen = new Set(items.map((i) => i.key));
    records.forEach((r) => {
      const k = normalizeDeptKey(r.department);
      if (k && !seen.has(k)) {
        seen.add(k);
        items.push({ key: k, label: r.department });
      }
    });
    return items;
  }, [departmentList, records]);

  const wardOptions = useMemo(() => {
    const wards = Array.from(new Set(records.map((r) => r.ward).filter((w) => w && w !== "-")));
    return wards.sort((a, b) => {
      const na = parseInt(String(a), 10);
      const nb = parseInt(String(b), 10);
      if (!isNaN(na) && !isNaN(nb) && String(na) === a && String(nb) === b) return na - nb;
      return String(a).localeCompare(String(b));
    });
  }, [records]);

  const yearOptions = useMemo(() => {
    const years = Array.from(
      new Set(
        records
          .map((r) => (r.complaintDate ? r.complaintDate.slice(0, 4) : ""))
          .filter(Boolean)
      )
    );
    return years.sort((a, b) => Number(b) - Number(a));
  }, [records]);

  const filteredRecords = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return records.filter((item) => {
      if (selectedWard !== "ALL" && item.ward !== selectedWard) return false;
      if (q) {
        const hit =
          item.complaintNo?.toLowerCase().includes(q) ||
          item.name?.toLowerCase().includes(q) ||
          item.ward?.toLowerCase().includes(q) ||
          item.pendingAt?.toLowerCase().includes(q) ||
          item.department?.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [records, selectedWard, searchText]);

  const activeDepartmentLabel = useMemo(() => {
    if (selectedDepartment === "ALL") return "All Departments";
    const found = departmentOptions.find((d) => d.key === selectedDepartment);
    return found ? found.label : selectedDepartment;
  }, [selectedDepartment, departmentOptions]);

  const handleFromDateChange = (val) => {
    setSelectedFromDate(val);
    if (val) {
      setSelectedMonth("ALL");
      setSelectedYear("ALL");
    }
  };

  const handleToDateChange = (val) => {
    setSelectedToDate(val);
    if (val) {
      setSelectedMonth("ALL");
      setSelectedYear("ALL");
    }
  };

  const handleResetFilters = () => {
    setSelectedDepartment("ALL");
    setSelectedWard("ALL");
    setSelectedFromDate("");
    setSelectedToDate("");
    setSelectedMonth("ALL");
    setSelectedYear("ALL");
    setSearchText("");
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

        <div className="cd-ilh-filters">
          <div className="cd-ilh-filter-group">
            <label htmlFor="grv-dd-dept" className="cd-ilh-filter-label">Department</label>
            <select
              id="grv-dd-dept"
              className="cd-ilh-select"
              style={{ maxWidth: "240px" }}
              value={selectedDepartment}
              onChange={(e) => {
                setSelectedDepartment(e.target.value);
                setSelectedWard("ALL");
              }}
            >
              <option value="ALL">All Departments</option>
              {departmentOptions.map((d) => (
                <option key={d.key} value={d.key}>{d.label}</option>
              ))}
            </select>
          </div>

          <div className="cd-ilh-filter-group">
            <label htmlFor="grv-dd-ward" className="cd-ilh-filter-label">Prabhag / Ward</label>
            <select
              id="grv-dd-ward"
              className="cd-ilh-select"
              value={selectedWard}
              onChange={(e) => setSelectedWard(e.target.value)}
            >
              <option value="ALL">All Wards</option>
              {wardOptions.map((w) => (
                <option key={w} value={w}>{w}</option>
              ))}
            </select>
          </div>

          <div className="cd-ilh-filter-group">
            <label htmlFor="grv-dd-from-date" className="cd-ilh-filter-label">From Date</label>
            <input
              id="grv-dd-from-date"
              type="date"
              className="cd-ilh-input"
              value={selectedFromDate}
              onChange={(e) => handleFromDateChange(e.target.value)}
            />
          </div>

          <div className="cd-ilh-filter-group">
            <label htmlFor="grv-dd-to-date" className="cd-ilh-filter-label">To Date</label>
            <input
              id="grv-dd-to-date"
              type="date"
              className="cd-ilh-input"
              value={selectedToDate}
              onChange={(e) => handleToDateChange(e.target.value)}
            />
          </div>

          <div className="cd-ilh-filter-group">
            <label htmlFor="grv-dd-month" className="cd-ilh-filter-label">Month</label>
            <select
              id="grv-dd-month"
              className="cd-ilh-select"
              value={selectedMonth}
              onChange={(e) => {
                setSelectedFromDate("");
                setSelectedToDate("");
                setSelectedMonth(e.target.value);
              }}
            >
              <option value="ALL">All Months</option>
              {MONTHS_ORDER.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>

          <div className="cd-ilh-filter-group">
            <label htmlFor="grv-dd-year" className="cd-ilh-filter-label">Year</label>
            <select
              id="grv-dd-year"
              className="cd-ilh-select"
              value={selectedYear}
              onChange={(e) => {
                setSelectedFromDate("");
                setSelectedToDate("");
                setSelectedYear(e.target.value);
              }}
            >
              <option value="ALL">All Years</option>
              {yearOptions.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>

          <div className="cd-ilh-filter-group">
            <label htmlFor="grv-dd-search" className="cd-ilh-filter-label">Search</label>
            <input
              id="grv-dd-search"
              type="text"
              placeholder="Complaint No / Name / Employee..."
              className="cd-ilh-input"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
          </div>

          <button type="button" className="cd-ilh-reset-btn" onClick={handleResetFilters}>
            Show All
          </button>
        </div>
      </div>

      {/* Summary Stat Cards */}
      <div className="cd-stats-grid">
        <div className="cd-stat-card">
          <div className="cd-stat-icon-wrap" style={{ background: "#fff7ed", color: "#f97316" }}>
            <FaClock size={20} />
          </div>
          <div className="cd-stat-content">
            <div className="cd-stat-col-tag" style={{ color: "#f97316" }}>Pending Complaints</div>
            <div className="cd-stat-value" style={{ color: "#f97316" }}>
              {filteredRecords.length.toLocaleString("en-IN")}
            </div>
            <div className="cd-stat-label">Awaiting Resolution</div>
          </div>
        </div>

        <div className="cd-stat-card">
          <div className="cd-stat-icon-wrap" style={{ background: "#e8f0ff", color: "#2f6fed" }}>
            <FaBuilding size={20} />
          </div>
          <div className="cd-stat-content">
            <div className="cd-stat-col-tag" style={{ color: "#2f6fed" }}>Department</div>
            <div className="cd-stat-value" style={{ color: "#2f6fed", fontSize: "15px" }}>
              {activeDepartmentLabel}
            </div>
            <div className="cd-stat-label">
              {selectedWard === "ALL" ? "All Wards" : `Ward: ${selectedWard}`}
            </div>
          </div>
        </div>

        <div className="cd-stat-card">
          <div className="cd-stat-icon-wrap" style={{ background: "#dcfce7", color: "#16a34a" }}>
            <FaCheckCircle size={20} />
          </div>
          <div className="cd-stat-content">
            <div className="cd-stat-col-tag" style={{ color: "#16a34a" }}>Status</div>
            <div className="cd-stat-value" style={{ color: "#16a34a", fontSize: "18px" }}>
              Pending Action
            </div>
            <div className="cd-stat-label">Click row for full details</div>
          </div>
        </div>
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
              {filteredRecords.length} Complaint{filteredRecords.length !== 1 ? "s" : ""}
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
                  <th>Pending at (Employee Name)</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: "center", padding: "32px 12px", color: "#64748b" }}>
                      No pending complaints found for the selected filters.
                    </td>
                  </tr>
                ) : (
                  filteredRecords.map((rec, idx) => (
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
                <div className="cd-ilh-detail-item cd-ilh-detail-item--full">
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
