import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { FaClock, FaRupeeSign, FaBuilding, FaTimes } from "react-icons/fa";
import dummyAdvertisementRecords from "../data/dhuleAdvertisementData.json";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "https://dmadashboardapi.nagarkaryavalinew.com/api";

const DHULE_OFFICES = [
  "क्षेत्रीय कार्यालय १",
  "क्षेत्रीय कार्यालय २",
  "क्षेत्रीय कार्यालय ३",
  "क्षेत्रीय कार्यालय ४",
];

const MONTHS_ORDER = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function formatApplicationRecord(row, index = 0) {
  return {
    id: row.id || `ADV-${index + 1}`,
    hoardingType: row.hoardingType || "Fix hoarding",
    applicationNo: row.applicationNo || "-",
    applicationDate: row.applicationDate ? String(row.applicationDate).slice(0, 10) : "",
    month: row.month || "",
    year: row.year ? String(row.year) : "",
    officeName: row.officeName || "",
    ward: row.ward || "",
    applicantName: row.applicantName || "-",
    pendingAt: row.pendingAt || "-",
    status: row.status || "Pending",
    amount: Number(row.amount) || 0,
    bannerAddress: row.bannerAddress || "-",
    size: row.size || "-",
    remarks: row.remarks || "-",
  };
}

export default function AdvertisementDrillDown({
  initialFilters = {},
  palette,
  onBack,
}) {
  const selectedTab = initialFilters.hoardingType || "Fix hoarding";
  const [selectedOffice, setSelectedOffice] = useState(initialFilters.officeName || "ALL");
  const [selectedWard, setSelectedWard] = useState(initialFilters.ward || "ALL");
  const [selectedFromDate, setSelectedFromDate] = useState(initialFilters.fromDate || "");
  const [selectedToDate, setSelectedToDate] = useState(initialFilters.toDate || "");
  const [selectedMonth, setSelectedMonth] = useState(initialFilters.month || "ALL");
  const [selectedYear, setSelectedYear] = useState(initialFilters.year || "2026");
  const [searchText, setSearchText] = useState("");

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedRecord, setSelectedRecord] = useState(null);

  // Direct Backend API Call for Pending Application List
  useEffect(() => {
    let isActive = true;
    const fetchPendingApplications = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = {
          ulbId: 1670,
          hoardingType: selectedTab,
          status: "Pending",
        };
        if (selectedOffice !== "ALL") params.officeName = selectedOffice;
        if (selectedWard !== "ALL") params.ward = selectedWard;
        if (selectedFromDate || selectedToDate) {
          if (selectedFromDate) params.fromDate = selectedFromDate;
          if (selectedToDate) params.toDate = selectedToDate;
        } else {
          if (selectedMonth !== "ALL") params.month = selectedMonth;
          if (selectedYear !== "ALL") params.year = selectedYear;
        }

        const res = await axios.get(`${API_BASE_URL}/dashboard/AdvertisementPendingDetails`, { params });
        if (!isActive) return;

        if (res.data?.success && Array.isArray(res.data.data)) {
          setRecords(res.data.data.map(formatApplicationRecord));
          return;
        }
        throw new Error("Invalid API response");
      } catch (err) {
        if (!isActive) return;
        console.warn("AdvertisementPendingDetails API fallback to dummy JSON:", err?.message || err);
        const fallback = dummyAdvertisementRecords
          .filter((item) => {
            if (item.hoardingType !== selectedTab) return false;
            if (item.status !== "Pending") return false;
            if (selectedOffice !== "ALL" && item.officeName !== selectedOffice) return false;
            if (selectedWard !== "ALL" && item.ward !== selectedWard) return false;
            if (selectedFromDate && item.applicationDate < selectedFromDate) return false;
            if (selectedToDate && item.applicationDate > selectedToDate) return false;
            if (!selectedFromDate && !selectedToDate) {
              if (selectedMonth !== "ALL" && item.month !== selectedMonth) return false;
              if (selectedYear !== "ALL" && item.year !== selectedYear) return false;
            }
            return true;
          })
          .map(formatApplicationRecord);
        setRecords(fallback);
      } finally {
        if (isActive) setLoading(false);
      }
    };

    fetchPendingApplications();
    return () => {
      isActive = false;
    };
  }, [selectedTab, selectedOffice, selectedWard, selectedFromDate, selectedToDate, selectedMonth, selectedYear]);

  const wardOptions = useMemo(() => {
    const source = records.length > 0 ? records : dummyAdvertisementRecords;
    const wards = Array.from(new Set(source.map((r) => r.ward).filter(Boolean)));
    return wards.sort((a, b) => {
      const na = parseInt(String(a).replace(/\D/g, ""), 10);
      const nb = parseInt(String(b).replace(/\D/g, ""), 10);
      if (!isNaN(na) && !isNaN(nb)) return na - nb;
      return String(a).localeCompare(String(b));
    });
  }, [records]);

  const yearOptions = useMemo(() => {
    const source = records.length > 0 ? records : dummyAdvertisementRecords;
    return Array.from(new Set(source.map((r) => r.year).filter(Boolean))).sort(
      (a, b) => Number(b) - Number(a)
    );
  }, [records]);

  const monthOptions = useMemo(() => {
    const source = records.length > 0 ? records : dummyAdvertisementRecords;
    return Array.from(new Set(source.map((r) => r.month).filter(Boolean))).sort(
      (a, b) => MONTHS_ORDER.indexOf(a) - MONTHS_ORDER.indexOf(b)
    );
  }, [records]);

  const filteredRecords = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return records;
    return records.filter(
      (item) =>
        item.applicationNo?.toLowerCase().includes(q) ||
        item.applicantName?.toLowerCase().includes(q) ||
        item.ward?.toLowerCase().includes(q) ||
        item.pendingAt?.toLowerCase().includes(q)
    );
  }, [records, searchText]);

  const totals = useMemo(() => {
    return filteredRecords.reduce(
      (acc, r) => ({
        count: acc.count + 1,
        amount: acc.amount + (Number(r.amount) || 0),
      }),
      { count: 0, amount: 0 }
    );
  }, [filteredRecords]);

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
    setSelectedOffice("ALL");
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
            {selectedTab} — Pending Applications Drill-Down
          </p>
        </div>

        <div className="cd-ilh-filters">
          <div className="cd-ilh-filter-group">
            <label htmlFor="adv-dd-office" className="cd-ilh-filter-label">क्षेत्रीय कार्यालय</label>
            <select
              id="adv-dd-office"
              className="cd-ilh-select"
              value={selectedOffice}
              onChange={(e) => setSelectedOffice(e.target.value)}
            >
              <option value="ALL">All Offices</option>
              {DHULE_OFFICES.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          </div>

          <div className="cd-ilh-filter-group">
            <label htmlFor="adv-dd-ward" className="cd-ilh-filter-label">Ward</label>
            <select
              id="adv-dd-ward"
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
              {monthOptions.map((m) => (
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
              placeholder="App No / Name / Employee..."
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
              {totals.count.toLocaleString("en-IN")}
            </div>
            <div className="cd-stat-label">{selectedTab}</div>
          </div>
        </div>

        <div className="cd-stat-card">
          <div className="cd-stat-icon-wrap" style={{ background: "#e8f0ff", color: "#2f6fed" }}>
            <FaBuilding size={20} />
          </div>
          <div className="cd-stat-content">
            <div className="cd-stat-col-tag" style={{ color: "#2f6fed" }}>Regional Office</div>
            <div className="cd-stat-value" style={{ color: "#2f6fed", fontSize: "17px" }}>
              {selectedOffice === "ALL" ? "All Offices" : selectedOffice}
            </div>
            <div className="cd-stat-label">
              {selectedWard === "ALL" ? "All Wards" : selectedWard}
            </div>
          </div>
        </div>

        <div className="cd-stat-card">
          <div className="cd-stat-icon-wrap" style={{ background: "#dcfce7", color: "#16a34a" }}>
            <FaRupeeSign size={20} />
          </div>
          <div className="cd-stat-content">
            <div className="cd-stat-col-tag" style={{ color: "#16a34a" }}>Pending Fee Amount</div>
            <div className="cd-stat-value" style={{ color: "#16a34a" }}>
              ₹ {totals.amount.toLocaleString("en-IN")}
            </div>
            <div className="cd-stat-label">Expected License Fee</div>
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
                  <th>Applicant Name</th>
                  <th>क्षेत्रीय कार्यालय</th>
                  <th>Ward</th>
                  <th>Pending at (Employee Name)</th>
                  <th style={{ textAlign: "right" }}>Amount (₹)</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: "center", padding: "32px 12px", color: "#64748b" }}>
                      No pending applications found for the selected filters.
                    </td>
                  </tr>
                ) : (
                  filteredRecords.map((rec, idx) => (
                    <tr
                      key={rec.id}
                      className="cd-ilh-detail-row"
                      onClick={() => setSelectedRecord(rec)}
                      title="Click for full application details"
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
                      <td style={{ fontWeight: 700, color: "#102a6b" }}>{rec.applicantName}</td>
                      <td>{rec.officeName}</td>
                      <td>{rec.ward}</td>
                      <td>
                        <span className="cd-badge cd-badge--medium">{rec.pendingAt}</span>
                      </td>
                      <td style={{ textAlign: "right", fontWeight: 700 }}>
                        {Number(rec.amount).toLocaleString("en-IN")}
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
                <h3 className="cd-ilh-modal-title">Application Further Details</h3>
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
                  <span className="cd-ilh-detail-label">Applicant Name</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.applicantName}</span>
                </div>
                <div className="cd-ilh-detail-item">
                  <span className="cd-ilh-detail-label">Pending at (Employee Name)</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.pendingAt}</span>
                </div>
                <div className="cd-ilh-detail-item">
                  <span className="cd-ilh-detail-label">क्षेत्रीय कार्यालय</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.officeName}</span>
                </div>
                <div className="cd-ilh-detail-item">
                  <span className="cd-ilh-detail-label">Ward</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.ward}</span>
                </div>
                <div className="cd-ilh-detail-item">
                  <span className="cd-ilh-detail-label">Hoarding Category</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.hoardingType}</span>
                </div>
                <div className="cd-ilh-detail-item">
                  <span className="cd-ilh-detail-label">Size</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.size}</span>
                </div>
                <div className="cd-ilh-detail-item cd-ilh-detail-item--full">
                  <span className="cd-ilh-detail-label">Site / Banner Address</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.bannerAddress}</span>
                </div>
                <div className="cd-ilh-detail-item">
                  <span className="cd-ilh-detail-label">Amount</span>
                  <span className="cd-ilh-detail-value">
                    ₹ {Number(selectedRecord.amount).toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="cd-ilh-detail-item">
                  <span className="cd-ilh-detail-label">Remarks</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.remarks}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
