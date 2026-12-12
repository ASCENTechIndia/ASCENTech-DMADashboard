import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { FaFileAlt, FaBell, FaRupeeSign, FaTimes } from "react-icons/fa";

const DHULE_UAT_API_BASE =
  import.meta.env.VITE_DHULE_API_BASE_URL ||
  "https://dmadashboardapiuat.nagarkaryavalinew.com/api";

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

function formatRecord(row, index = 0) {
  return {
    id: `${row.panchanma_no || "PN"}-${index}`,
    userName: row.user_nm || "-",
    panchnamaNo: row.panchanma_no || "-",
    noticeNo: row.notice_no || "-",
    noticeAmt: Number(row.notice_amt) || 0,
    captureTime: row.capture_time || "-",
  };
}

export default function IllegalHoardingDrillDown({
  initialFilters = {},
  palette,
  onBack,
}) {
  const [selectedUser, setSelectedUser] = useState(initialFilters.userName || "ALL");
  const [selectedFromDate, setSelectedFromDate] = useState(initialFilters.fromDate || "");
  const [selectedToDate, setSelectedToDate] = useState(initialFilters.toDate || "");
  const [selectedMonth, setSelectedMonth] = useState(initialFilters.month || "ALL");
  const [selectedYear, setSelectedYear] = useState(initialFilters.year || "ALL");
  const [searchText, setSearchText] = useState("");
  const [records, setRecords] = useState([]);
  const [knownUsers, setKnownUsers] = useState(
    () => (Array.isArray(initialFilters.userList) ? initialFilters.userList.filter(Boolean) : [])
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedRecord, setSelectedRecord] = useState(null);

  useEffect(() => {
    let isActive = true;
    const fetchPanchnamaDetails = async () => {
      setLoading(true);
      setError(null);
      try {
        const { startdt, enddt } = getDateRangeParams(
          selectedFromDate,
          selectedToDate,
          selectedMonth,
          selectedYear
        );

        let targetUsers = [];
        if (selectedUser !== "ALL") {
          targetUsers = [selectedUser];
        } else if (knownUsers.length > 0) {
          targetUsers = knownUsers;
        } else {
          const summaryRes = await axios.get(
            `${DHULE_UAT_API_BASE}/dashboard/DhuleDashboardFetch`,
            {
              params: {
                ulbid: 1670,
                userId: 151,
                flag: "ILLGALHORDING",
                startdt,
                enddt,
                status: "",
                statusid: "",
              },
            }
          );
          if (!isActive) return;
          if (summaryRes.data?.success && Array.isArray(summaryRes.data.data)) {
            targetUsers = summaryRes.data.data.map((r) => r.user_nm).filter(Boolean);
            setKnownUsers(targetUsers);
          }
        }

        if (targetUsers.length === 0) {
          setRecords([]);
          return;
        }

        const responses = await Promise.all(
          targetUsers.map((userNm) =>
            axios.get(`${DHULE_UAT_API_BASE}/dashboard/DhuleDashboardFetch`, {
              params: {
                ulbid: 1670,
                userId: 151,
                flag: "ILLGALHORDING",
                startdt,
                enddt,
                status: "DETAILS",
                statusid: userNm,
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
  }, [selectedUser, selectedFromDate, selectedToDate, selectedMonth, selectedYear, knownUsers]);

  const userOptions = useMemo(() => {
    const names = new Set([
      ...knownUsers,
      ...records.map((r) => r.userName).filter((n) => n && n !== "-"),
    ]);
    if (selectedUser !== "ALL") names.add(selectedUser);
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [knownUsers, records, selectedUser]);

  const yearOptions = useMemo(() => {
    const currentYear = new Date().getFullYear();
    return Array.from({ length: 5 }, (_, idx) => String(currentYear - idx));
  }, []);

  const filteredRecords = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return records;
    return records.filter(
      (item) =>
        item.userName.toLowerCase().includes(q) ||
        item.panchnamaNo.toLowerCase().includes(q) ||
        item.noticeNo.toLowerCase().includes(q) ||
        item.captureTime.toLowerCase().includes(q)
    );
  }, [records, searchText]);

  const totals = useMemo(() => {
    return filteredRecords.reduce(
      (acc, r) => ({
        panchnama: acc.panchnama + 1,
        notice: acc.notice + (r.noticeNo && r.noticeNo !== "-" ? 1 : 0),
        amount: acc.amount + (Number(r.noticeAmt) || 0),
      }),
      { panchnama: 0, notice: 0, amount: 0 }
    );
  }, [filteredRecords]);

  const handleResetFilters = () => {
    setSelectedUser("ALL");
    setSelectedFromDate("");
    setSelectedToDate("");
    setSelectedMonth("ALL");
    setSelectedYear("ALL");
    setSearchText("");
  };

  return (
    <>
      <div className="cd-section-header">
        <h2 className="cd-section-title" style={{ color: palette.main }}>
          Panchnama Details {selectedUser !== "ALL" ? `— ${selectedUser}` : "(All Officers)"}
        </h2>
        <div className="cd-ilh-drilldown-actions">
          <button type="button" className="cd-back-btn" onClick={onBack}>
            ← Back to Office Summary
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div
        className="cd-ilh-filters"
        style={{
          marginBottom: 16,
          padding: "12px 16px",
          background: "#f8fafc",
          border: "1px solid #e2e8f0",
          borderRadius: 12,
        }}
      >
          <div className="cd-ilh-filter-group">
            <label htmlFor="dd-user-filter" className="cd-ilh-filter-label">Officer Name</label>
            <select
              id="dd-user-filter"
              className="cd-ilh-select"
              value={selectedUser}
              onChange={(e) => setSelectedUser(e.target.value)}
            >
              <option value="ALL">All Officers</option>
              {userOptions.map((u) => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
          </div>

          <div className="cd-ilh-filter-group">
            <label htmlFor="dd-from-date-filter" className="cd-ilh-filter-label">From Date</label>
            <input
              id="dd-from-date-filter"
              type="date"
              className="cd-ilh-input"
              value={selectedFromDate}
              onChange={(e) => {
                setSelectedFromDate(e.target.value);
                if (e.target.value) {
                  setSelectedMonth("ALL");
                  setSelectedYear("ALL");
                }
              }}
            />
          </div>

          <div className="cd-ilh-filter-group">
            <label htmlFor="dd-to-date-filter" className="cd-ilh-filter-label">To Date</label>
            <input
              id="dd-to-date-filter"
              type="date"
              className="cd-ilh-input"
              value={selectedToDate}
              onChange={(e) => {
                setSelectedToDate(e.target.value);
                if (e.target.value) {
                  setSelectedMonth("ALL");
                  setSelectedYear("ALL");
                }
              }}
            />
          </div>

          <div className="cd-ilh-filter-group">
            <label htmlFor="dd-month-filter" className="cd-ilh-filter-label">Month</label>
            <select
              id="dd-month-filter"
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
            <label htmlFor="dd-year-filter" className="cd-ilh-filter-label">Year</label>
            <select
              id="dd-year-filter"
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
            <label htmlFor="dd-search-filter" className="cd-ilh-filter-label">Search</label>
            <input
              id="dd-search-filter"
              type="text"
              placeholder="Officer / Panchnama / Notice..."
              className="cd-ilh-input"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
          </div>

          <button type="button" className="cd-ilh-reset-btn" onClick={handleResetFilters}>
            Show All
          </button>
      </div>

      {/* Summary Stat Cards */}
      <div className="cd-stats-grid">
        <div className="cd-stat-card">
          <div className="cd-stat-icon-wrap" style={{ background: "#e8f0ff", color: "#2f6fed" }}>
            <FaFileAlt size={20} />
          </div>
          <div className="cd-stat-content">
            <div className="cd-stat-col-tag" style={{ color: "#2f6fed" }}>Panchnama Count</div>
            <div className="cd-stat-value" style={{ color: "#2f6fed" }}>
              {totals.panchnama.toLocaleString("en-IN")}
            </div>
            <div className="cd-stat-label">
              {selectedUser === "ALL" ? "All Officers" : selectedUser}
            </div>
          </div>
        </div>

        <div className="cd-stat-card">
          <div className="cd-stat-icon-wrap" style={{ background: "#dcfce7", color: "#16a34a" }}>
            <FaBell size={20} />
          </div>
          <div className="cd-stat-content">
            <div className="cd-stat-col-tag" style={{ color: "#16a34a" }}>Total Notices</div>
            <div className="cd-stat-value" style={{ color: "#16a34a" }}>
              {totals.notice.toLocaleString("en-IN")}
            </div>
            <div className="cd-stat-label">Issued Notices</div>
          </div>
        </div>

        <div className="cd-stat-card">
          <div className="cd-stat-icon-wrap" style={{ background: "#fff7ed", color: "#f97316" }}>
            <FaRupeeSign size={20} />
          </div>
          <div className="cd-stat-content">
            <div className="cd-stat-col-tag" style={{ color: "#f97316" }}>Total Amount</div>
            <div className="cd-stat-value" style={{ color: "#f97316" }}>
              ₹ {totals.amount.toLocaleString("en-IN")}
            </div>
            <div className="cd-stat-label">Notice Penalty Amount</div>
          </div>
        </div>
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
              {filteredRecords.length} Record{filteredRecords.length !== 1 ? "s" : ""}
            </span>
          </div>

          <div className="cd-table-wrap">
            <table className="cd-table cd-ilh-detail-table">
              <thead>
                <tr>
                  <th>Sr. No.</th>
                  <th>Officer Name</th>
                  <th>Panchnama No.</th>
                  <th>Notice No.</th>
                  <th style={{ textAlign: "right" }}>Notice Amount (₹)</th>
                  <th>Capture Time</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: "center", padding: "32px 12px", color: "#64748b" }}>
                      No Panchnama records found for the selected filters.
                    </td>
                  </tr>
                ) : (
                  filteredRecords.map((rec, idx) => (
                    <tr
                      key={rec.id}
                      className="cd-ilh-detail-row"
                      onClick={() => setSelectedRecord(rec)}
                      title="Click for full details"
                    >
                      <td>{idx + 1}</td>
                      <td style={{ fontWeight: 700, color: "#102a6b" }}>{rec.userName}</td>
                      <td>{rec.panchnamaNo}</td>
                      <td>{rec.noticeNo}</td>
                      <td style={{ textAlign: "right", fontWeight: 700 }}>
                        {Number(rec.noticeAmt).toLocaleString("en-IN")}
                      </td>
                      <td style={{ whiteSpace: "nowrap" }}>{rec.captureTime}</td>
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
                  <span className="cd-ilh-detail-label">Notice No.</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.noticeNo}</span>
                </div>
                <div className="cd-ilh-detail-item">
                  <span className="cd-ilh-detail-label">Notice Amount</span>
                  <span className="cd-ilh-detail-value">
                    ₹ {Number(selectedRecord.noticeAmt).toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="cd-ilh-detail-item">
                  <span className="cd-ilh-detail-label">Capture Time</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.captureTime}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
