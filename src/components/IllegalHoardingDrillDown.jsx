import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { FaFileAlt, FaBell, FaRupeeSign, FaTimes } from "react-icons/fa";
import dummyHoardingRecords from "../data/dhuleIllegalHoardingData.json";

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

function formatRecord(row, index = 0) {
  return {
    id: row.id || `PN-${index + 1}`,
    panchnamaNo: row.panchnamaNo || "-",
    officeName: row.officeName || "",
    ward: row.ward || "",
    date: row.date ? String(row.date).slice(0, 10) : "",
    month: row.month || "",
    year: row.year ? String(row.year) : "",
    noticeCount: Number(row.noticeCount) || 0,
    noticeNo: row.noticeNo || "-",
    amount: Number(row.amount) || 0,
    advertiserName: row.advertiserName || "-",
    bannerAddress: row.bannerAddress || "-",
    size: row.size || "-",
    hoardingType: row.hoardingType || "-",
    status: row.status || "Notice Issued",
    remarks: row.remarks || "-",
  };
}

export default function IllegalHoardingDrillDown({
  initialFilters = {},
  palette,
  onBack,
}) {
  const [selectedOffice, setSelectedOffice] = useState(initialFilters.officeName || "ALL");
  const [selectedWard, setSelectedWard] = useState(initialFilters.ward || "ALL");
  const [selectedFromDate, setSelectedFromDate] = useState(initialFilters.fromDate || "");
  const [selectedToDate, setSelectedToDate] = useState(initialFilters.toDate || "");
  const [selectedMonth, setSelectedMonth] = useState(initialFilters.month || "Nov");
  const [selectedYear, setSelectedYear] = useState(initialFilters.year || "2026");
  const [searchText, setSearchText] = useState("");

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedRecord, setSelectedRecord] = useState(null);

  // Direct Backend API Call for Panchnama Drill-Down Details
  useEffect(() => {
    let isActive = true;
    const fetchPanchnamaDetails = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = { ulbId: 1670 };
        if (selectedOffice !== "ALL") params.officeName = selectedOffice;
        if (selectedWard !== "ALL") params.ward = selectedWard;
        if (selectedFromDate || selectedToDate) {
          if (selectedFromDate) params.fromDate = selectedFromDate;
          if (selectedToDate) params.toDate = selectedToDate;
        } else {
          if (selectedMonth !== "ALL") params.month = selectedMonth;
          if (selectedYear !== "ALL") params.year = selectedYear;
        }

        const res = await axios.get(`${API_BASE_URL}/dashboard/IllegalHoardingDetails`, { params });
        if (!isActive) return;

        if (res.data?.success && Array.isArray(res.data.data)) {
          setRecords(res.data.data.map(formatRecord));
          return;
        }
        throw new Error("Invalid API response");
      } catch (err) {
        if (!isActive) return;
        console.warn("IllegalHoardingDetails API fallback to dummy JSON:", err?.message || err);
        const fallback = dummyHoardingRecords
          .filter((item) => {
            if (selectedOffice !== "ALL" && item.officeName !== selectedOffice) return false;
            if (selectedWard !== "ALL" && item.ward !== selectedWard) return false;
            if (selectedFromDate && item.date < selectedFromDate) return false;
            if (selectedToDate && item.date > selectedToDate) return false;
            if (!selectedFromDate && !selectedToDate) {
              if (selectedMonth !== "ALL" && item.month !== selectedMonth) return false;
              if (selectedYear !== "ALL" && item.year !== selectedYear) return false;
            }
            return true;
          })
          .map(formatRecord);
        setRecords(fallback);
      } finally {
        if (isActive) setLoading(false);
      }
    };

    fetchPanchnamaDetails();
    return () => {
      isActive = false;
    };
  }, [selectedOffice, selectedWard, selectedFromDate, selectedToDate, selectedMonth, selectedYear]);

  const wardOptions = useMemo(() => {
    const source = records.length > 0 ? records : dummyHoardingRecords;
    const wards = Array.from(new Set(source.map((r) => r.ward).filter(Boolean)));
    return wards.sort((a, b) => {
      const na = parseInt(String(a).replace(/\D/g, ""), 10);
      const nb = parseInt(String(b).replace(/\D/g, ""), 10);
      if (!isNaN(na) && !isNaN(nb)) return na - nb;
      return String(a).localeCompare(String(b));
    });
  }, [records]);

  const yearOptions = useMemo(() => {
    const source = records.length > 0 ? records : dummyHoardingRecords;
    return Array.from(new Set(source.map((r) => r.year).filter(Boolean))).sort(
      (a, b) => Number(b) - Number(a)
    );
  }, [records]);

  const monthOptions = useMemo(() => {
    const source = records.length > 0 ? records : dummyHoardingRecords;
    return Array.from(new Set(source.map((r) => r.month).filter(Boolean))).sort(
      (a, b) => MONTHS_ORDER.indexOf(a) - MONTHS_ORDER.indexOf(b)
    );
  }, [records]);

  const filteredRecords = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return records;
    return records.filter(
      (item) =>
        item.advertiserName?.toLowerCase().includes(q) ||
        item.bannerAddress?.toLowerCase().includes(q) ||
        item.ward?.toLowerCase().includes(q) ||
        item.panchnamaNo?.toLowerCase().includes(q)
    );
  }, [records, searchText]);

  const totals = useMemo(() => {
    return filteredRecords.reduce(
      (acc, r) => ({
        panchnama: acc.panchnama + 1,
        notice: acc.notice + (Number(r.noticeCount) || 0),
        amount: acc.amount + (Number(r.amount) || 0),
      }),
      { panchnama: 0, notice: 0, amount: 0 }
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
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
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
            Panchnama Drill-Down Details
          </p>
        </div>

        <div className="cd-ilh-filters">
          <div className="cd-ilh-filter-group">
            <label htmlFor="dd-office-filter" className="cd-ilh-filter-label">Office</label>
            <select
              id="dd-office-filter"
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
            <label htmlFor="dd-ward-filter" className="cd-ilh-filter-label">Ward</label>
            <select
              id="dd-ward-filter"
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
            <label htmlFor="dd-from-date" className="cd-ilh-filter-label">From Date</label>
            <input
              id="dd-from-date"
              type="date"
              className="cd-ilh-input"
              value={selectedFromDate}
              onChange={(e) => handleFromDateChange(e.target.value)}
            />
          </div>

          <div className="cd-ilh-filter-group">
            <label htmlFor="dd-to-date" className="cd-ilh-filter-label">To Date</label>
            <input
              id="dd-to-date"
              type="date"
              className="cd-ilh-input"
              value={selectedToDate}
              onChange={(e) => handleToDateChange(e.target.value)}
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
              {monthOptions.map((m) => (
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
              placeholder="Advertiser / Address..."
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
          <div className="cd-stat-icon-wrap" style={{ background: "#e8f0ff", color: "#2f6fed" }}>
            <FaFileAlt size={20} />
          </div>
          <div className="cd-stat-content">
            <div className="cd-stat-col-tag" style={{ color: "#2f6fed" }}>Panchnama Count</div>
            <div className="cd-stat-value" style={{ color: "#2f6fed" }}>
              {totals.panchnama.toLocaleString("en-IN")}
            </div>
            <div className="cd-stat-label">
              {selectedOffice === "ALL" ? "All Regional Offices" : selectedOffice}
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
                  <th>Office Name</th>
                  <th>Advertiser Name</th>
                  <th>Banner Address</th>
                  <th>Ward</th>
                  <th>Size</th>
                  <th>Date</th>
                  <th style={{ textAlign: "right" }}>Amount (₹)</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.length === 0 ? (
                  <tr>
                    <td colSpan={9} style={{ textAlign: "center", padding: "32px 12px", color: "#64748b" }}>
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
                      <td>{rec.officeName}</td>
                      <td style={{ fontWeight: 700, color: "#102a6b" }}>{rec.advertiserName}</td>
                      <td>{rec.bannerAddress}</td>
                      <td>{rec.ward}</td>
                      <td>
                        <span className="cd-ilh-size-badge">{rec.size}</span>
                      </td>
                      <td style={{ whiteSpace: "nowrap" }}>{rec.date}</td>
                      <td style={{ textAlign: "right", fontWeight: 700 }}>
                        {Number(rec.amount).toLocaleString("en-IN")}
                      </td>
                      <td>
                        <span
                          className={`cd-badge ${
                            rec.status === "Penalty Paid"
                              ? "cd-badge--high"
                              : rec.status === "Removed"
                              ? "cd-badge--medium"
                              : "cd-badge--low"
                          }`}
                        >
                          {rec.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Further Drill-Down Detail Modal */}
      {selectedRecord && (
        <div className="cd-ilh-modal-backdrop" onClick={() => setSelectedRecord(null)}>
          <div className="cd-ilh-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cd-ilh-modal-header">
              <div>
                <h3 className="cd-ilh-modal-title">Panchnama Further Details</h3>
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
                  <span className="cd-ilh-detail-label">Advertiser Name</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.advertiserName}</span>
                </div>
                <div className="cd-ilh-detail-item">
                  <span className="cd-ilh-detail-label">Ward</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.ward}</span>
                </div>
                <div className="cd-ilh-detail-item cd-ilh-detail-item--full">
                  <span className="cd-ilh-detail-label">Banner Address</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.bannerAddress}</span>
                </div>
                <div className="cd-ilh-detail-item">
                  <span className="cd-ilh-detail-label">Size</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.size}</span>
                </div>
                <div className="cd-ilh-detail-item">
                  <span className="cd-ilh-detail-label">Hoarding Type</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.hoardingType}</span>
                </div>
                <div className="cd-ilh-detail-item">
                  <span className="cd-ilh-detail-label">Office Name</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.officeName}</span>
                </div>
                <div className="cd-ilh-detail-item">
                  <span className="cd-ilh-detail-label">Panchnama Date</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.date}</span>
                </div>
                <div className="cd-ilh-detail-item">
                  <span className="cd-ilh-detail-label">Notice No.</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.noticeNo}</span>
                </div>
                <div className="cd-ilh-detail-item">
                  <span className="cd-ilh-detail-label">Notice Amount</span>
                  <span className="cd-ilh-detail-value">
                    ₹ {Number(selectedRecord.amount).toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="cd-ilh-detail-item">
                  <span className="cd-ilh-detail-label">Status</span>
                  <span className="cd-ilh-detail-value">{selectedRecord.status}</span>
                </div>
                <div className="cd-ilh-detail-item cd-ilh-detail-item--full">
                  <span className="cd-ilh-detail-label">Inspection Remarks</span>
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
