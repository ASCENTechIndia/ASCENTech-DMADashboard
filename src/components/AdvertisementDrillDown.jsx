import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { FaClock, FaBuilding, FaCalendarAlt, FaTimes } from "react-icons/fa";

const DHULE_UAT_API_BASE =
  import.meta.env.VITE_DHULE_API_BASE_URL ||
  "https://dmadashboardapiuat.nagarkaryavalinew.com/api";

const MONTHS_ORDER = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function formatApplicationRecord(row, index = 0, wardMap = {}) {
  const rawWard = row.ward != null ? String(row.ward) : "-";
  const rawDate = row.application_date ? String(row.application_date) : "";
  const isoDate = rawDate ? rawDate.slice(0, 10) : "-";
  const parsedMonth =
    isoDate.length >= 7 ? MONTHS_ORDER[Number(isoDate.slice(5, 7)) - 1] || "" : "";
  const parsedYear = isoDate.length >= 4 ? isoDate.slice(0, 4) : "";

  return {
    id: `${row.application_no || "ADV"}-${index}`,
    applicationNo: row.application_no || "-",
    applicationDate: isoDate,
    month: parsedMonth,
    year: parsedYear,
    wardId: rawWard,
    ward: wardMap[rawWard] ? wardMap[rawWard] : rawWard,
    assignBy: row.assign_by || "-",
  };
}

export default function AdvertisementDrillDown({
  initialFilters = {},
  palette,
  onBack,
}) {
  const selectedTab = initialFilters.hoardingType || "Fix hoarding";
  const [selectedWardId, setSelectedWardId] = useState(
    initialFilters.wardId != null && initialFilters.wardId !== "ALL"
      ? String(initialFilters.wardId)
      : "ALL"
  );
  const [selectedFromDate, setSelectedFromDate] = useState(initialFilters.fromDate || "");
  const [selectedToDate, setSelectedToDate] = useState(initialFilters.toDate || "");
  const [selectedMonth, setSelectedMonth] = useState(initialFilters.month || "ALL");
  const [selectedYear, setSelectedYear] = useState(initialFilters.year || "ALL");
  const [searchText, setSearchText] = useState("");

  const knownWards = useMemo(
    () => (Array.isArray(initialFilters.wardList) ? initialFilters.wardList : []),
    [initialFilters.wardList]
  );
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedRecord, setSelectedRecord] = useState(null);

  const wardNameMap = useMemo(() => {
    const map = {};
    knownWards.forEach((w) => {
      if (w.wardId != null) {
        map[String(w.wardId)] = w.wardName || String(w.wardId);
      }
    });
    return map;
  }, [knownWards]);

  const yearOptions = useMemo(() => {
    const currentYear = new Date().getFullYear();
    return Array.from({ length: 5 }, (_, idx) => String(currentYear - idx));
  }, []);

  useEffect(() => {
    let isActive = true;
    const fetchPendingApplications = async () => {
      setLoading(true);
      setError(null);
      try {
        let status = "";
        let statusid = "";
        let startdt = "";
        let enddt = "";

        if (selectedFromDate || selectedToDate) {
          startdt = selectedFromDate || "";
          enddt = selectedToDate || "";
        }

        if (selectedMonth !== "ALL" && selectedWardId !== "ALL") {
          status = '"MONTH-WARDID"';
          statusid = `${selectedMonth.toUpperCase()}~${selectedWardId}`;
        } else if (selectedMonth !== "ALL") {
          status = '"MONTH-WARDID"';
          statusid = `${selectedMonth.toUpperCase()}~ALL`;
        } else if (selectedWardId !== "ALL") {
          status = '"MONTH-WARDID"';
          statusid = `ALL~${selectedWardId}`;
        }

        const res = await axios.get(
          `${DHULE_UAT_API_BASE}/dashboard/DhuleDashboardFetch`,
          {
            params: {
              ulbid: 1670,
              userId: 151,
              flag: "ADVERTISEMENT_FIXED",
              startdt,
              enddt,
              status,
              statusid,
            },
          }
        );
        if (!isActive) return;

        if (res.data?.success && Array.isArray(res.data.data)) {
          setRecords(
            res.data.data.map((row, idx) =>
              formatApplicationRecord(row, idx, wardNameMap)
            )
          );
          return;
        }
        setRecords([]);
      } catch (err) {
        if (!isActive) return;
        console.error("Advertisement Fixed DrillDown API error:", err?.message || err);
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
  }, [selectedWardId, selectedMonth, selectedFromDate, selectedToDate, wardNameMap]);

  const wardOptions = useMemo(() => {
    const map = new Map();
    knownWards.forEach((w) => {
      if (w.wardId != null) map.set(String(w.wardId), w.wardName || String(w.wardId));
    });
    records.forEach((r) => {
      if (r.wardId && r.wardId !== "-" && !map.has(r.wardId)) {
        map.set(r.wardId, r.ward || r.wardId);
      }
    });
    return Array.from(map.entries())
      .map(([wardId, wardName]) => ({ wardId, wardName }))
      .sort((a, b) => {
        const na = parseInt(a.wardName, 10);
        const nb = parseInt(b.wardName, 10);
        if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
        return a.wardName.localeCompare(b.wardName);
      });
  }, [knownWards, records]);

  const filteredRecords = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return records.filter((item) => {
      if (selectedFromDate && item.applicationDate !== "-" && item.applicationDate < selectedFromDate) {
        return false;
      }
      if (selectedToDate && item.applicationDate !== "-" && item.applicationDate > selectedToDate) {
        return false;
      }
      if (!selectedFromDate && !selectedToDate && selectedYear !== "ALL") {
        if (item.year && item.year !== selectedYear) return false;
      }
      if (!q) return true;
      return (
        item.applicationNo.toLowerCase().includes(q) ||
        item.ward.toLowerCase().includes(q) ||
        item.assignBy.toLowerCase().includes(q) ||
        item.applicationDate.toLowerCase().includes(q)
      );
    });
  }, [records, searchText, selectedFromDate, selectedToDate, selectedYear]);

  const selectedWardLabel =
    selectedWardId === "ALL"
      ? "All Wards"
      : wardNameMap[selectedWardId] || `Ward ${selectedWardId}`;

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
    setSelectedWardId("ALL");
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
            {selectedTab} — Pending Applications Drill-Down
          </p>
        </div>

        <div className="cd-ilh-filters">
          <div className="cd-ilh-filter-group">
            <label htmlFor="adv-dd-ward" className="cd-ilh-filter-label">Ward</label>
            <select
              id="adv-dd-ward"
              className="cd-ilh-select"
              value={selectedWardId}
              onChange={(e) => setSelectedWardId(e.target.value)}
            >
              <option value="ALL">All Wards</option>
              {wardOptions.map((w) => (
                <option key={w.wardId} value={w.wardId}>
                  {w.wardName}
                </option>
              ))}
            </select>
          </div>

          <div className="cd-ilh-filter-group">
            <label htmlFor="adv-dd-from-date" className="cd-ilh-filter-label">From Date</label>
            <input
              id="adv-dd-from-date"
              type="date"
              className="cd-ilh-input"
              value={selectedFromDate}
              onChange={(e) => handleFromDateChange(e.target.value)}
            />
          </div>

          <div className="cd-ilh-filter-group">
            <label htmlFor="adv-dd-to-date" className="cd-ilh-filter-label">To Date</label>
            <input
              id="adv-dd-to-date"
              type="date"
              className="cd-ilh-input"
              value={selectedToDate}
              onChange={(e) => handleToDateChange(e.target.value)}
            />
          </div>

          <div className="cd-ilh-filter-group">
            <label htmlFor="adv-dd-month" className="cd-ilh-filter-label">Month</label>
            <select
              id="adv-dd-month"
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
            <label htmlFor="adv-dd-year" className="cd-ilh-filter-label">Year</label>
            <select
              id="adv-dd-year"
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
            <label htmlFor="adv-dd-search" className="cd-ilh-filter-label">Search</label>
            <input
              id="adv-dd-search"
              type="text"
              placeholder="App No / Ward / Assign By..."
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
            <div className="cd-stat-label">{selectedTab}</div>
          </div>
        </div>

        <div className="cd-stat-card">
          <div className="cd-stat-icon-wrap" style={{ background: "#e8f0ff", color: "#2f6fed" }}>
            <FaBuilding size={20} />
          </div>
          <div className="cd-stat-content">
            <div className="cd-stat-col-tag" style={{ color: "#2f6fed" }}>Ward</div>
            <div className="cd-stat-value" style={{ color: "#2f6fed", fontSize: "17px" }}>
              {selectedWardLabel}
            </div>
            <div className="cd-stat-label">
              {selectedWardId === "ALL" ? "Across All Wards" : `Ward ID: ${selectedWardId}`}
            </div>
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
              Pending Application List ({selectedTab})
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
                  <th>Ward</th>
                  <th>Assign By</th>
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
                          href="#application-detail"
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
                      <td>
                        <span className="cd-badge cd-badge--medium">{rec.assignBy}</span>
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
                <h3 className="cd-ilh-modal-title">Application Details</h3>
                <p className="cd-ilh-modal-subtitle">{selectedRecord.applicationNo}</p>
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
                  <span className="cd-ilh-detail-label">Assign By</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.assignBy}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
