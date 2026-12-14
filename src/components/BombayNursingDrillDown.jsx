import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { FaClock, FaBuilding, FaCalendarAlt, FaTimes } from "react-icons/fa";

const DHULE_PREPROD_API_BASE =
  import.meta.env.VITE_DHULE_PREPROD_API_BASE_URL ||
  "https://dashboardprepordapi.dhulecorporation.in/api";

const MONTHS_ORDER = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function getDateRangeParams(fromDate, toDate, month, year) {
  if (fromDate || toDate) {
    return { startdt: fromDate || "", enddt: toDate || "" };
  }
  if (month !== "ALL") {
    const mIdx = MONTHS_ORDER.indexOf(month);
    if (mIdx >= 0) {
      const targetYear = year !== "ALL" ? Number(year) : new Date().getFullYear();
      const mm = String(mIdx + 1).padStart(2, "0");
      const lastDay = new Date(targetYear, mIdx + 1, 0).getDate();
      return {
        startdt: `${targetYear}-${mm}-01`,
        enddt: `${targetYear}-${mm}-${String(lastDay).padStart(2, "0")}`,
      };
    }
  }
  if (year !== "ALL") {
    return { startdt: `${year}-01-01`, enddt: `${year}-12-31` };
  }
  return { startdt: "", enddt: "" };
}

function formatApplicationRecord(row, index = 0) {
  const rawDate = row.application_date ? String(row.application_date) : "";
  const isoDate = rawDate ? rawDate.slice(0, 10) : "-";
  const monthIdx = isoDate.length >= 7 ? Number(isoDate.slice(5, 7)) - 1 : -1;
  const parsedMonth = monthIdx >= 0 ? MONTHS_ORDER[monthIdx] || "" : "";
  const parsedYear = isoDate.length >= 4 ? isoDate.slice(0, 4) : "";

  return {
    id: `${row.application_no || "BNA"}-${index}`,
    applicationNo: row.application_no || "-",
    applicationDate: isoDate,
    applicantName: String(
      row.aaplicant_name || row.applicant_name || row.applicantName || "-"
    ).trim(),
    ward: row.ward_name || row.ward || "-",
    month: parsedMonth,
    year: parsedYear,
  };
}

export default function BombayNursingDrillDown({
  initialFilters = {},
  palette,
  onBack,
}) {
  const [selectedWard, setSelectedWard] = useState(initialFilters.ward || "ALL");
  const [selectedFromDate, setSelectedFromDate] = useState(initialFilters.fromDate || "");
  const [selectedToDate, setSelectedToDate] = useState(initialFilters.toDate || "");
  const [selectedMonth, setSelectedMonth] = useState(initialFilters.month || "ALL");
  const [selectedYear, setSelectedYear] = useState(initialFilters.year || "ALL");
  const [searchText, setSearchText] = useState("");

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedRecord, setSelectedRecord] = useState(null);

  useEffect(() => {
    let isActive = true;
    const fetchPendingApplications = async () => {
      setLoading(true);
      setError(null);
      try {
        const { startdt, enddt } = getDateRangeParams(
          selectedFromDate,
          selectedToDate,
          selectedMonth,
          selectedYear
        );

        const res = await axios.get(
          `${DHULE_PREPROD_API_BASE}/dashboard/DhuleDashboardFetch`,
          {
            params: {
              ulbid: 1670,
              userId: 151,
              flag: "BNA",
              startdt,
              enddt,
              status: "DETAILS",
              statusid: "",
            },
          }
        );
        if (!isActive) return;

        if (res.data?.success && Array.isArray(res.data.data)) {
          setRecords(res.data.data.map(formatApplicationRecord));
          return;
        }
        setRecords([]);
      } catch (err) {
        if (!isActive) return;
        console.error("BNA Pending Details API error:", err?.message || err);
        setError("Failed to load pending application details from server.");
        setRecords([]);
      } finally {
        if (isActive) setLoading(false);
      }
    };

    fetchPendingApplications();
    return () => {
      isActive = false;
    };
  }, [selectedFromDate, selectedToDate, selectedMonth, selectedYear]);

  const wardOptions = useMemo(() => {
    const wards = Array.from(
      new Set(records.map((r) => r.ward).filter((w) => w && w !== "-"))
    );
    return wards.sort((a, b) => {
      const na = parseInt(String(a).replace(/\D/g, ""), 10);
      const nb = parseInt(String(b).replace(/\D/g, ""), 10);
      if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
      return String(a).localeCompare(String(b));
    });
  }, [records]);

  const yearOptions = useMemo(() => {
    const currentYear = new Date().getFullYear();
    return Array.from({ length: 5 }, (_, idx) => String(currentYear - idx));
  }, []);

  const filteredRecords = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return records.filter((item) => {
      if (selectedWard !== "ALL" && item.ward !== selectedWard) return false;
      if (selectedFromDate && item.applicationDate !== "-" && item.applicationDate < selectedFromDate) {
        return false;
      }
      if (selectedToDate && item.applicationDate !== "-" && item.applicationDate > selectedToDate) {
        return false;
      }
      if (!selectedFromDate && !selectedToDate) {
        if (selectedMonth !== "ALL" && item.month !== selectedMonth) return false;
        if (selectedYear !== "ALL" && item.year !== selectedYear) return false;
      }
      if (!q) return true;
      return (
        item.applicationNo.toLowerCase().includes(q) ||
        item.applicantName.toLowerCase().includes(q) ||
        item.ward.toLowerCase().includes(q) ||
        item.applicationDate.toLowerCase().includes(q)
      );
    });
  }, [records, searchText, selectedWard, selectedFromDate, selectedToDate, selectedMonth, selectedYear]);

  const periodLabel = useMemo(() => {
    if (selectedFromDate || selectedToDate) {
      if (selectedFromDate && selectedToDate) return `${selectedFromDate} to ${selectedToDate}`;
      return selectedFromDate ? `From ${selectedFromDate}` : `Up to ${selectedToDate}`;
    }
    if (selectedMonth === "ALL") {
      return `All Months${selectedYear !== "ALL" ? ` ${selectedYear}` : ""}`;
    }
    return `${selectedMonth}${selectedYear !== "ALL" ? ` ${selectedYear}` : ""}`;
  }, [selectedFromDate, selectedToDate, selectedMonth, selectedYear]);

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
            Bombay Nursing — Pending Applications Drill-Down
          </p>
        </div>

        <div className="cd-ilh-filters">
          <div className="cd-ilh-filter-group">
            <label htmlFor="bna-dd-ward" className="cd-ilh-filter-label">Ward</label>
            <select
              id="bna-dd-ward"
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
            <label htmlFor="bna-dd-from-date" className="cd-ilh-filter-label">From Date</label>
            <input
              id="bna-dd-from-date"
              type="date"
              className="cd-ilh-input"
              value={selectedFromDate}
              onChange={(e) => handleFromDateChange(e.target.value)}
            />
          </div>

          <div className="cd-ilh-filter-group">
            <label htmlFor="bna-dd-to-date" className="cd-ilh-filter-label">To Date</label>
            <input
              id="bna-dd-to-date"
              type="date"
              className="cd-ilh-input"
              value={selectedToDate}
              onChange={(e) => handleToDateChange(e.target.value)}
            />
          </div>

          <div className="cd-ilh-filter-group">
            <label htmlFor="bna-dd-month" className="cd-ilh-filter-label">Month</label>
            <select
              id="bna-dd-month"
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
            <label htmlFor="bna-dd-year" className="cd-ilh-filter-label">Year</label>
            <select
              id="bna-dd-year"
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
            <label htmlFor="bna-dd-search" className="cd-ilh-filter-label">Search</label>
            <input
              id="bna-dd-search"
              type="text"
              placeholder="App No / Applicant / Ward..."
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
            <div className="cd-stat-col-tag" style={{ color: "#f97316" }}>Pending Applications</div>
            <div className="cd-stat-value" style={{ color: "#f97316" }}>
              {filteredRecords.length.toLocaleString("en-IN")}
            </div>
            <div className="cd-stat-label">Bombay Nursing</div>
          </div>
        </div>

        <div className="cd-stat-card">
          <div className="cd-stat-icon-wrap" style={{ background: "#e8f0ff", color: "#2f6fed" }}>
            <FaBuilding size={20} />
          </div>
          <div className="cd-stat-content">
            <div className="cd-stat-col-tag" style={{ color: "#2f6fed" }}>Ward</div>
            <div className="cd-stat-value" style={{ color: "#2f6fed", fontSize: "17px" }}>
              {selectedWard === "ALL" ? "All Wards" : selectedWard}
            </div>
            <div className="cd-stat-label">Selected Ward Filter</div>
          </div>
        </div>

        <div className="cd-stat-card">
          <div className="cd-stat-icon-wrap" style={{ background: "#dcfce7", color: "#16a34a" }}>
            <FaCalendarAlt size={20} />
          </div>
          <div className="cd-stat-content">
            <div className="cd-stat-col-tag" style={{ color: "#16a34a" }}>Selected Period</div>
            <div className="cd-stat-value" style={{ color: "#16a34a", fontSize: "17px" }}>
              {periodLabel}
            </div>
            <div className="cd-stat-label">Filter Range</div>
          </div>
        </div>
      </div>

      {loading && (
        <div style={{ padding: "20px", textAlign: "center", color: "#64748b" }}>
          Loading Pending Applications...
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
              Pending Application List
            </h3>
            <span className="cd-table-count">
              {filteredRecords.length} Application{filteredRecords.length !== 1 ? "s" : ""}
            </span>
          </div>

          <div className="cd-table-wrap">
            <table className="cd-table cd-ilh-detail-table">
              <thead>
                <tr>
                  <th>Sr. No.</th>
                  <th>Application No</th>
                  <th>Application Date</th>
                  <th>Applicant Name</th>
                  <th>Ward</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: "center", padding: "32px 12px", color: "#64748b" }}>
                      No pending applications found for the selected filters.
                    </td>
                  </tr>
                ) : (
                  filteredRecords.map((rec, idx) => (
                    <tr
                      key={rec.id}
                      className="cd-ilh-detail-row"
                      onClick={() => setSelectedRecord(rec)}
                      title="Click for application details"
                    >
                      <td>{idx + 1}</td>
                      <td>
                        <a
                          href="#bna-application-detail"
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
                      <td style={{ fontWeight: 700, color: "#102a6b" }}>{rec.applicantName}</td>
                      <td>{rec.ward}</td>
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
                <h3 className="cd-ilh-modal-title">Application Details</h3>
                <p className="cd-ilh-modal-subtitle">Application No: {selectedRecord.applicationNo}</p>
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
                  <span className="cd-ilh-detail-label">Applicant Name</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.applicantName}</span>
                </div>
                <div className="cd-ilh-detail-item">
                  <span className="cd-ilh-detail-label">Ward</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.ward}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
