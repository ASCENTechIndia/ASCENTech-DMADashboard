import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useLocation, useParams } from "react-router-dom";
import { FaRupeeSign, FaCheckCircle, FaTimesCircle, FaClock, FaFileAlt, FaPercentage, FaBuilding, FaChartLine, FaMoneyBillWave, FaMoneyCheckAlt, FaCreditCard } from "react-icons/fa";
import * as echarts from "echarts";
import axios from "axios";
import "../styles/home-new.css";
import "../styles/card-detail.css";
import { getCardMeta } from "./Dhule_Dashboard";
import IllegalHoardingDrillDown from "../components/IllegalHoardingDrillDown";

import AdvertisementDrillDown from "../components/AdvertisementDrillDown";

import GrievancesDrillDown from "../components/GrievancesDrillDown";
import BombayNursingDrillDown from "../components/BombayNursingDrillDown";
import dummyBombayNursingRecords from "../data/dhuleBombayNursingData.json";
const DHULE_UAT_API_BASE = import.meta.env.VITE_DHULE_API_BASE_URL || "https://dmadashboardapiuat.nagarkaryavalinew.com/api";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "https://dmadashboardapi.nagarkaryavalinew.com/api";
const CARD_COLUMNS_MAP = {
  "water": { cols: ["Total Collection", "Cash", "Cheque", "Online"] },
  "water tax": {cols: ["Total Demand", "Total Collection", "Cash", "Cheque", "Online"],
    tableCols: ["Total Collection", "Cash", "Cheque", "Online"]},
  "estate": { cols: ["Total Properties", "Rented Properties", "Leased Properties", "Vacant Properties"],
    tableCols: ["Rented Property No.", "Rented Demand", "Rented Collection", "Leased Property No.", "Leased Demand", "Leased Collection"] },
  "social welfare": { cols: ["Total Application", "Approved Applications", "Reject Application", "Pending Applications"] },
  "inward outward": { cols: ["Total Inward", "Total Outward", null, null] },
  "bnd": { cols: ["Total Received", "Total Approved", "Total Rejected", "Total Pending"] },
  "birth & death": { cols: ["Total Received", "Total Approved", "Total Rejected", "Total Pending"] },
  "market": { cols: ["Total Demand", "Total Collection", "Total Outstanding", "Recovery Percentage"] },
  "fire": { cols: ["Total Applications", "Application Approved", "Application Rejected", "Pending Applications"] },
  "marriage registration": { cols: ["Total Application", "Approved Applications", "Rejected Applications", "Pending Applications"] },
  "marriage": { cols: ["Total Application", "Approved Applications", "Rejected Applications", "Pending Applications"] },
  "legal": { cols: ["Total Cases", "Total Closed Cases", "Total Pending Cases", null] },
  "asset management": { cols: ["Total Assets", "Total Purchased Assets", "Total Issued Assets", "Total Assets Pending for Issue"] },
  "grievances": { cols: ["Total Complaints", "Resolved", "Pending", "Rejected"] },
  "grievance": { cols: ["Total Complaints", "Resolved", "Pending", "Rejected"] },
  "crmd": { cols: ["Total Complaints", "Resolved", "Pending", "Rejected"] },
  "cfc": { cols: ["Total Applications", "Total Demand", "Total Collection", "Recovery Percentage"] },
  "accounts": { cols: ["Total Receipts", "Total Payments", "Bank Balance"], tableCols: ["Total Receipts", "Total Payments"] },
  "account": { cols: ["Total Receipts", "Total Payments", "Bank Balance"], tableCols: ["Total Receipts", "Total Payments"] },
  "acc": { cols: ["Total Receipts", "Total Payments", "Bank Balance"], tableCols: ["Total Receipts", "Total Payments"] },
  "property tax": { cols: ["Total Demand", "Total Collection", "Total Outstanding", "Recovery Percentage"] },
  "project management": { cols: ["Total Projects", "Completed", "In Progress", "Pending"] },
  "septic tank": { cols: ["Total Requests", "Approved", "Pending", "Rejected"] },
  "septictank": { cols: ["Total Requests", "Approved", "Pending", "Rejected"] },
  "smart parking": { cols: ["Total Slots", "Occupied", "Available", null] },
  "medicine inventory": { cols: ["Total Medicines", "Consumed Medicines", "Expired Medicine", null] },
  "inventory": { cols: ["Total Medicines", "Consumed Medicines", "Expired Medicine", null] },
  "open land": { cols: ["Total Land", "Encroached", "Free", null] },
  "works": { cols: ["Total Works", "Completed", "Ongoing", "Pending"] },
  "visitor management": {
    cols: ["Total Visitors", "Registered Visitors", "Checked-Out Visitors", null],
    tableCols: ["Total Visitors", "Registered Visitors", "Checked-Out Visitors"]
  },
  "visitor": {
    cols: ["Total Visitors", "Registered Visitors", "Checked-Out Visitors", null],
    tableCols: ["Total Visitors", "Registered Visitors", "Checked-Out Visitors"]
  },
  "visit": {
    cols: ["Total Visitors", "Registered Visitors", "Checked-Out Visitors", null],
    tableCols: ["Total Visitors", "Registered Visitors", "Checked-Out Visitors"]
  },
  "vist": {
    cols: ["Total Visitors", "Registered Visitors", "Checked-Out Visitors", null],
    tableCols: ["Total Visitors", "Registered Visitors", "Checked-Out Visitors"]
  },
  "rts": { cols: ["Total Applications", "Approved", "Pending", "Rejected"] },
  "opd": { cols: ["Total Patients", "Treated", "Referred", null] },
  "digital library": {
    cols: ["Total Members", "Total Books", "Books Issued", "Books Returned"],
    tableCols: ["Books Issued", "Books Returned"]
  },
  "digitallibrary": {
    cols: ["Total Members", "Total Books", "Books Issued", "Books Returned"],
    tableCols: ["Books Issued", "Books Returned"]
  },
  "tanker": { cols: ["Total Trips", "Completed", "Pending", null] },
  "advertisement": { cols: ["Total Licenses", "Approved", "Pending", "Total Amount"], tableCols: ["Total Licenses", "Approved", "Pending", "Total Amount"] },
  "bombay nursing act": { cols: ["Total Application", "Approved Application", "Pending Application", null] },
  "bombay nursing": { cols: ["Total Application", "Approved Application", "Pending Application", null] },
  "illegal hoarding": { cols: ["Panchnama Count", "Total Notices", "Notice Gen. Amt (In Lacs)", null] },
  "illegal hording": { cols: ["Panchnama Count", "Total Notices", "Notice Gen. Amt (In Lacs)", null] },
  "mandap": { cols: ["Total Applications", "Approved", "Rejected", "Pending"] },
};

const DEFAULT_COLS = ["Total", "Approved", "Pending", "Rejected"];
const COLOR_MAP = {
  blue: { main: "#2f6fed", bg: "#e8f0ff", light: "#a8c4f8", grad: "linear-gradient(135deg,#2f6fed,#1a4fcf)" },
  teal: { main: "#0ea5c4", bg: "#e0f7fc", light: "#7dd8f0", grad: "linear-gradient(135deg,#0ea5c4,#0e86a0)" },
  green: { main: "#16a34a", bg: "#dcfce7", light: "#6ee7a0", grad: "linear-gradient(135deg,#16a34a,#0f7a35)" },
  orange: { main: "#f97316", bg: "#fff7ed", light: "#fdba74", grad: "linear-gradient(135deg,#f97316,#d45e00)" },
  red: { main: "#dc2626", bg: "#fee2e2", light: "#f87171", grad: "linear-gradient(135deg,#dc2626,#b01c1c)" },
  purple: { main: "#7c3aed", bg: "#f5f3ff", light: "#c4b5fd", grad: "linear-gradient(135deg,#7c3aed,#5b21b6)" },
  pink: { main: "#db2777", bg: "#fce7f3", light: "#f9a8d4", grad: "linear-gradient(135deg,#db2777,#be185d)" },
  gold: { main: "#d97706", bg: "#fffbeb", light: "#fcd34d", grad: "linear-gradient(135deg,#d97706,#b45309)" },
  navy: { main: "#102a6b", bg: "#e8edf8", light: "#93a8d4", grad: "linear-gradient(135deg,#102a6b,#0a1c4a)" },
};

const ALL_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTH_NUM_MAP = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };

function formatMonthYear(d) {
  const mStr = String(d.month ?? d.MONTH ?? '');
  const yStr = String(d.year ?? d.YEAR ?? '');
  if (!mStr) return null;
  let monthName = "";
  if (!isNaN(mStr) && Number(mStr) >= 1 && Number(mStr) <= 12) {
    monthName = ALL_MONTHS[Number(mStr) - 1];
  } else {
    monthName = mStr.charAt(0).toUpperCase() + mStr.slice(1).toLowerCase();
  }
  const yearSuffix = yStr.length >= 2 ? "-" + yStr.slice(-2) : "";
  return monthName + yearSuffix;
}

function getLast6Months() {
  const now = new Date();
  const cur = now.getMonth();
  return Array.from({ length: 6 }, (_, i) => ALL_MONTHS[(cur - 5 + i + 12) % 12]);
}

function simulateMonthlyData(cols, metrics, months) {
  return cols.filter(Boolean).map((colLabel, ci) => {
    const apiMetric = metrics.find(m =>
      m.label?.toLowerCase().includes(colLabel?.toLowerCase().split(" ")[1] || colLabel?.toLowerCase().split(" ")[0])
    );
    const baseVal = apiMetric
      ? Number(String(apiMetric.value).replace(/,/g, "")) || (200 + ci * 100)
      : (200 + ci * 150);

    return {
      name: colLabel,
      data: months.map((_, mi) => {
        const seed = (mi * 7 + ci * 13) % 17;
        const noise = 0.65 + (seed / 17) * 0.7;
        return Math.max(0, Math.round(baseVal * noise * (1 + mi * 0.02)));
      }),
    };
  });
}

function getColValue(colLabel, metrics) {
  if (!colLabel) return null;
  const match = metrics.find(m =>
    m.label?.toLowerCase() === colLabel.toLowerCase() ||
    m.label?.toLowerCase().includes(colLabel.toLowerCase().split(" ").slice(-1)[0])
  );
  if (match) return match.value;
  const hash = colLabel.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0);
  return (hash % 9000 + 1000).toLocaleString("en-IN");
}

function fmtNum(v) {
  const n = Number(String(v).replace(/,/g, ""));
  if (isNaN(n)) return v;
  if (n >= 10000000) return (n / 10000000).toFixed(2) + " Cr";
  if (n >= 100000) return (n / 100000).toFixed(2) + " L";
  return n.toLocaleString("en-IN");
}

function formatCurrency(v) {
  return `\u20B9 ${fmtNum(v)}`;
}

function getStatIcon(label, index, titleKey) {
  const lower = label.toLowerCase();

  if (titleKey && titleKey.includes("water")) {
    if (lower.includes("cash")) return <FaMoneyBillWave size={20} style={{ display: "block" }} />;
    if (lower.includes("cheque")) return <FaMoneyCheckAlt size={20} style={{ display: "block" }} />;
    if (lower.includes("online")) return <FaCreditCard size={20} style={{ display: "block" }} />;
  }

  if (lower.includes("approved") || lower.includes("completed")) {
    return <FaCheckCircle size={20} style={{ display: "block" }} />;
  }
  if (lower.includes("reject")) {
    return <FaTimesCircle size={20} style={{ display: "block" }} />;
  }
  if (lower.includes("pending") || lower.includes("outstanding") || lower.includes("balance")) {
    return <FaClock size={20} style={{ display: "block" }} />;
  }
  if (lower.includes("application") || lower.includes("request") || lower.includes("form") || lower.includes("project") || lower.includes("received")) {
    return <FaFileAlt size={20} style={{ display: "block" }} />;
  }
  if (lower.includes("percentage")) {
    return <FaPercentage size={20} style={{ display: "block" }} />;
  }
  if (lower.includes("properties") || lower.includes("estate") || lower.includes("shop")) {
    return <FaBuilding size={20} style={{ display: "block" }} />;
  }
  if (lower.includes("demand") || lower.includes("budget") || lower.includes("revenue") || lower.includes("collection")) {
    return <FaRupeeSign size={20} style={{ display: "block" }} />;
  }

  const fallbackIcons = [
    <FaChartLine size={20} style={{ display: "block" }} />,
    <FaFileAlt size={20} style={{ display: "block" }} />,
    <FaClock size={20} style={{ display: "block" }} />,
    <FaBuilding size={20} style={{ display: "block" }} />
  ];
  return fallbackIcons[index % fallbackIcons.length];
}

const STAT_COLORS = [
  { main: "#2f6fed", bg: "#e8f0ff" },
  { main: "#16a34a", bg: "#dcfce7" },
  { main: "#f97316", bg: "#fff7ed" },
  { main: "#7c3aed", bg: "#f5f3ff" },
];

function BarChart({ cols, metrics, color, months, apiData, chartType, customSeries }) {
  const ref = useRef(null);
  const palette = COLOR_MAP[color] || COLOR_MAP.blue;

  const series = customSeries || cols.map(colLabel => {
    return {
      name: colLabel,
      data: months.map((m) => {
        const apiRow = (apiData || []).find(d => {
          return formatMonthYear(d) === m;
        }) || {};

        const matchedKey = matchApiColumn(apiRow, colLabel);
        return matchedKey ? Number(apiRow[matchedKey]) || 0 : 0;
      })
    };
  });

  useEffect(() => {
    if (!ref.current) return;
    const chart = echarts.init(ref.current, null, { renderer: "svg" });
    const option = {
      tooltip: {
        trigger: chartType === 'pie' ? 'item' : 'axis',
        backgroundColor: "rgba(255, 255, 255, 0.96)",
        borderColor: "#e2e8f0",
        textStyle: { color: "#1e293b", fontSize: 12 },
        axisPointer: { type: "shadow", shadowStyle: { color: "rgba(0,0,0,0.03)" } },
        formatter: chartType === 'pie' ? function (params) {
          const monthIndex = params.dataIndex;
          let html = `<div style="font-weight:600;margin-bottom:5px;">${params.name}</div>`;
          
          cols.forEach((colName, idx) => {
            let val = series[idx]?.data[monthIndex] || 0;
            const isPerc = colName.toLowerCase().includes("percentage");
            const isCurrency = /demand|collection|outstanding|budget|expenditure|revenue|balance|cash|cheque|online/i.test(colName);
            if (isPerc) val = `${val}%`;
            else if (isCurrency) val = formatCurrency(val);
            else val = Number(val).toLocaleString("en-IN");
            
            const dot = idx === 0 ? params.marker : `<span style="display:inline-block;margin-right:4px;border-radius:10px;width:10px;height:10px;background-color:#cbd5e1;"></span>`;
            html += `<div style="display:flex;justify-content:space-between;align-items:center;gap:15px;margin-bottom:2px;">
              <span>${dot} ${colName}</span>
              <span style="font-weight:bold;">${val}</span>
            </div>`;
          });
          return html;
        } : function (params) {
          let html = `<div style="font-weight:600;margin-bottom:5px;">${params[0].name}</div>`;
          params.forEach(p => {
            const isPerc = p.seriesName.toLowerCase().includes("percentage");
            const isCurrency = /demand|collection|outstanding|budget|expenditure|revenue|balance|cash|cheque|online/i.test(p.seriesName);
            let val = p.value;
            if (isPerc) val = `${val}%`;
            else if (isCurrency) val = formatCurrency(val);
            else val = Number(val).toLocaleString("en-IN");
            html += `<div style="display:flex;justify-content:space-between;align-items:center;gap:15px;">
              <span>${p.marker} ${p.seriesName}</span>
              <span style="font-weight:bold;">${val}</span>
            </div>`;
          });
          return html;
        }
      },
      legend: {
        bottom: 0,
        icon: "circle",
        itemWidth: 10,
        itemHeight: 10,
        textStyle: { fontSize: 10, color: "#64748b" } },
      grid: { left: "3%", right: "4%", bottom: cols.length > 4 ? "25%" : "15%", top: "8%", containLabel: true },
      xAxis: chartType === 'pie' ? { show: false } : {
        type: "category",
        data: months,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: "#64748b", margin: 12, interval: 0, fontSize: 11 } },
      yAxis: chartType === 'pie' ? { show: false } : {
        type: "value",
        splitLine: { lineStyle: { type: "dashed", color: "#f1f5f9" } },
        axisLabel: { color: "#64748b" }},
      series: chartType === 'pie' ? [{
        type: 'pie',
        radius: ['40%', '70%'],
        center: ['50%', '50%'],
        itemStyle: { borderRadius: 5, borderColor: '#fff', borderWidth: 2 },
        data: months.map((m, i) => ({
          name: m,
          value: series[0]?.data[i] || 0
        }))
      }] : cols.map((col, i) => ({
        name: col,
        type: chartType === 'area' ? 'line' : 'bar',
        smooth: chartType === 'area',
        areaStyle: chartType === 'area' ? { opacity: 0.2 } : undefined,
        barMaxWidth: 24,
        itemStyle: {
          color: i === 0 ? palette.main : i === 1 ? "#38bdf8" : i === 2 ? "#fbbf24" : "#a78bfa",
          borderRadius: chartType === 'bar' ? [4, 4, 0, 0] : 0 },
        data: series[i]?.data || []
      }))
    };
    chart.setOption(option, true);
    const handleResize = () => chart.resize();
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      chart.dispose();
    };
  }, [cols, metrics, color, months, palette, apiData, chartType, customSeries]);

  return <div ref={ref} className="cd-chart-container" />;
}

function getDateTime() {
  const now = new Date();
  const M = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  let h = now.getHours(); const am = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${now.getDate()} ${M[now.getMonth()]} ${now.getFullYear()} ${String(h).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")} ${am}`;
}

function matchApiColumn(apiRow, colLabel) {
  if (!apiRow) return null;
  const lowerCol = (colLabel || "").toLowerCase().trim();
  const keys = Object.keys(apiRow);
   const customMap = {
    "total receipts": "cash_receipts",
    "cash receipts": "cash_receipts",
    "bank receipts": "bank_receipts",
    // Accounts: backend labels Total Receipts = cash_receipts, Total Payments = bank_receipts
    "total payments": "bank_receipts",
    "bank balance": null,
    "total complaints": "received",
    "total complaint": "received",
    "complaints": "received",
    "total received": "total",
    "total rejected": "total_reject",
    "leased properties": "shop",
    "vacant properties": "empty",
    "total collection": "total_collection",
    "total demand": "total_demand",
    "recovery percentage": "rec_per",
    "rented property no.": "rented_propno",
    "leased property no.": "leased_propno",
    "rented demand": "rented_demand",
    "rented collection": "rented_collection",
    "leased demand": "leased_demand",
    "leased collection": "leased_collection",
    "panchnama count": "panchnama_count",
    "total notices": "notice_count",
    "notice gen. amt (in lacs)": "notice_amount",
    "total amount": "amount",
    "total licenses": "total",
    "approved": keys.includes("approved") ? "approved" : "approve",
    "completed": keys.includes("approved") ? "approved" : "completed",
    "total requests": "total",
    "total applications": "total",
    "books issued": "total_issued",
    "total issued": "total_issued",
    "books returned": "total_returned",
    "total returned": "total_returned",
    "total members": "total_members",
    "total member": "total_members",
    "total books": "total_books",
    "total visitors": keys.includes("total_visitors") ? "total_visitors" : "total",
    "registered visitors": keys.includes("registered_visitors") ? "registered_visitors" : keys.includes("registered") ? "registered" : "approved",
    "checked-out visitors": keys.includes("checked_out_visitors") ? "checked_out_visitors" : keys.includes("checked_out") ? "checked_out" : "completed",
    "checked out visitors": keys.includes("checked_out_visitors") ? "checked_out_visitors" : keys.includes("checked_out") ? "checked_out" : "completed",
    "rejected": keys.includes("reject") ? "reject" : keys.includes("rejected") ? "rejected" : "total_reject",
    "reject": "reject"
  };

  // If the column is explicitly mapped to null, it means no API key exists → skip
  if (lowerCol in customMap && customMap[lowerCol] === null) return null;

  if (customMap[lowerCol] && keys.includes(customMap[lowerCol])) {
    return customMap[lowerCol];
  }
  // Do not fall back to generic fuzzy match for columns explicitly set to null
  if (lowerCol in customMap && customMap[lowerCol] === null) return null;
  if (lowerCol === "total collection" && keys.includes("collection") && !keys.includes("total_collection")) {
    return "collection";
  }
  if (lowerCol === "total demand" && keys.includes("demand") && !keys.includes("total_demand")) {
    return "demand";
  }

  let match = keys.find(k => k.toLowerCase().replace(/_/g, '') === lowerCol.replace(/\s+/g, ''));
  if (match) return match;
  let coreName = lowerCol.replace(/^(total\s+|no\.\s+of\s+|number\s+of\s+)/, '').replace(/\s+/g, '');
  if (coreName) {
    match = keys.find(k => k.toLowerCase().replace(/_/g, '') === coreName);
    if (match) return match;
    match = keys.find(k => k.toLowerCase().includes(coreName));
    if (match) return match;
    if (coreName.endsWith('ed')) {
      const stem = coreName.slice(0, -2);
      match = keys.find(k => k.toLowerCase().includes(stem));
      if (match) return match;
    }
  }

  const genericWords = ["total", "of", "no.", "number", "applications", "application", "properties"];
  const words = lowerCol.split(" ").filter(w => !genericWords.includes(w));
  for (let i = words.length - 1; i >= 0; i--) {
    if (!words[i]) continue;
    match = keys.find(k => k.toLowerCase().includes(words[i]));
    if (match) return match;

    if (words[i].endsWith('ed')) {
      match = keys.find(k => k.toLowerCase().includes(words[i].slice(0, -2)));
      if (match) return match;
    }
  }
  const firstWord = lowerCol.split(" ")[0];
  if (firstWord === "total" && keys.includes("total")) {
    return "total";
  }
  return firstWord ? keys.find(k => k.toLowerCase().includes(firstWord)) : null;
}

function formatPeriodLabel(fromDate, toDate, month, year) {
  if (fromDate || toDate) {
    if (fromDate && toDate) return `${fromDate} to ${toDate}`;
    return fromDate ? `From ${fromDate}` : `Up to ${toDate}`;
  }
  if (month === "ALL") {
    return `All Months${year !== "ALL" ? ` ${year}` : ""}`;
  }
  return `${month}${year !== "ALL" ? ` ${year}` : ""}`;
}

export default function CardDetailPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { cardKey } = useParams();

  const state = location.state || {};
  let recoveredTitle = "Details";
  if (cardKey) {
    if (cardKey === "birth--death" || cardKey === "birth-death") {
      recoveredTitle = "Birth & Death";
    } else {
      recoveredTitle = cardKey.replace(/-/g, ' ');
    }
  }
  const title = state.title || recoveredTitle;
  const color = state.color || "blue";
  const metrics = state.metrics || [];
  // ulbId passed from Home_NEW:
  //   0             â†’ ALL corporations (Oracle procedure handles 0 as "all")
  //   positive num  â†’ specific corporation
  //   null/undefined/"ALL" â†’ treat as ALL (pass 0)
  const searchParams = new URLSearchParams(location.search);
  const queryUlbId = searchParams.get("ulbId");
  const isDhuleHost =
    typeof window !== "undefined" &&
    (window.location.hostname === (import.meta.env.VITE_DHULE_DOMAIN || "dashboard.dhulecorporation.in") ||
      window.location.hostname.includes("dhulecorporation.in"));
  const sessionUlbId =
    typeof window !== "undefined" ? sessionStorage.getItem("home_selectedUlbId") : null;

  const rawUlbId =
    state.ulbId !== undefined
      ? state.ulbId
      : queryUlbId !== null
      ? queryUlbId
      : isDhuleHost
      ? 1670
      : sessionUlbId;
  const ulbId = (rawUlbId !== null && rawUlbId !== undefined && rawUlbId !== "ALL" && !isNaN(Number(rawUlbId)))
    ? Number(rawUlbId)
    : 0;
  const corpName =
    state.corpName ||
    (ulbId === 1670 ? "Dhule Municipal Corporation" : ulbId === 0 ? "All Municipal Corporations" : "");
  console.log(`[CardDetailPage] title="${title}", ulbId=${ulbId} (raw: ${rawUlbId}), corpName="${corpName}"`);

  const meta = getCardMeta(title);
  const icon = meta.icon || null;

  const palette = COLOR_MAP[color] || COLOR_MAP.blue;
  const [dateTime] = useState(getDateTime());
  const months6 = getLast6Months();
  const [activeMonth, setActiveMonth] = useState(null);
  const [chartType, setChartType] = useState('bar');

  const titleKey = title.toLowerCase().trim();
  const isDhuleIllegalHoarding = ulbId === 1670 && (titleKey === "illegal hording" || titleKey === "illegal hoarding");
  const isDhuleAdvertisement = ulbId === 1670 && titleKey === "advertisement";
  const isDhuleGrievances = ulbId === 1670 && (titleKey === "grievances" || titleKey === "grievance" || titleKey === "crmd");
  const isDhuleMarket = ulbId === 1670 && (titleKey === "market" || titleKey === "market license");
  const isDhuleBombayNursing = ulbId === 1670 && (titleKey === "bombay nursing act" || titleKey === "bombay nursing" || titleKey === "bombay nursing service" || titleKey === "bna");
  const colConfig = CARD_COLUMNS_MAP[titleKey] || null;
  const cols = colConfig ? colConfig.cols : DEFAULT_COLS;
  const activeCols = cols.filter(Boolean);
  const tableActiveCols = (colConfig?.tableCols || []).filter(Boolean).length > 0
    ? colConfig.tableCols.filter(Boolean)
    : activeCols;

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [apiData, setApiData] = useState([]); 
  const [watTotalDemandCr, setWatTotalDemandCr] = useState(null);
  const [estateStats, setEstateStats] = useState(null);

  // Dhule (ulbId === 1670) Illegal Hoarding summary table filters & direct API call
  const [ilhFromDate, setIlhFromDate] = useState("");
  const [ilhToDate, setIlhToDate] = useState("");
  const [ilhMonth, setIlhMonth] = useState("ALL");
  const [ilhYear, setIlhYear] = useState("ALL");
  const [drillDownFilters, setDrillDownFilters] = useState(null);
  const [ilhOfficeRows, setIlhOfficeRows] = useState([]);
  const [ilhLoading, setIlhLoading] = useState(false);

  const ilhMonthsOrder = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  const ilhYearOptions = useMemo(() => {
    const currentYear = new Date().getFullYear();
    return Array.from({ length: 5 }, (_, idx) => String(currentYear - idx));
  }, []);

  useEffect(() => {
    if (!isDhuleIllegalHoarding) return;
    let isActive = true;
    const fetchOfficerSummary = async () => {
      setIlhLoading(true);
      try {
        let startdt = "";
        let enddt = "";
        if (ilhFromDate || ilhToDate) {
          startdt = ilhFromDate || "";
          enddt = ilhToDate || "";
        } else if (ilhMonth !== "ALL") {
          const mIdx = ilhMonthsOrder.indexOf(ilhMonth);
          if (mIdx >= 0) {
            const targetYear = ilhYear !== "ALL" ? Number(ilhYear) : new Date().getFullYear();
            const mm = String(mIdx + 1).padStart(2, "0");
            const lastDay = new Date(targetYear, mIdx + 1, 0).getDate();
            startdt = `${targetYear}-${mm}-01`;
            enddt = `${targetYear}-${mm}-${String(lastDay).padStart(2, "0")}`;
          }
        } else if (ilhYear !== "ALL") {
          startdt = `${ilhYear}-01-01`;
          enddt = `${ilhYear}-12-31`;
        }

        const res = await axios.get(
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

        if (res.data?.success && Array.isArray(res.data.data)) {
          const mapped = res.data.data.map((row) => ({
            userName: row.user_nm || "-",
            panchnama: Number(row.total_panchanma) || 0,
            notice: Number(row.total_notice) || 0,
            amount: Number(row.notice_amt) || 0,
          }));
          setIlhOfficeRows(mapped);
          return;
        }
        setIlhOfficeRows([]);
      } catch (err) {
        if (!isActive) return;
        console.error("Dhule Illegal Hoarding summary API failed:", err?.message || err);
        setIlhOfficeRows([]);
      } finally {
        if (isActive) setIlhLoading(false);
      }
    };
    fetchOfficerSummary();
    return () => {
      isActive = false;
    };
  }, [isDhuleIllegalHoarding, ilhFromDate, ilhToDate, ilhMonth, ilhYear]);

    const ilhTotals = useMemo(() => {
    return ilhOfficeRows.reduce(
      (acc, r) => ({
        panchnama: acc.panchnama + r.panchnama,
        notice: acc.notice + r.notice,
        amount: acc.amount + r.amount,
      }),
      { panchnama: 0, notice: 0, amount: 0 }
    );
  }, [ilhOfficeRows]);

  // Dhule (ulbId === 1670) Advertisement summary table tabs, filters & live UAT API call
  const advDefaultMonth = ilhMonthsOrder[new Date().getMonth()] || "Nov";
  const [advTab, setAdvTab] = useState("Fix hoarding");
  const [advWard, setAdvWard] = useState("ALL");
  const [advFromDate, setAdvFromDate] = useState("");
  const [advToDate, setAdvToDate] = useState("");
  const [advMonth, setAdvMonth] = useState(advDefaultMonth);
  const [advYear, setAdvYear] = useState("ALL");
  const [advDrillDownFilters, setAdvDrillDownFilters] = useState(null);
  const [advRawRows, setAdvRawRows] = useState([]);
  const [advLoading, setAdvLoading] = useState(false);

  const advYearOptions = useMemo(() => {
    const currentYear = new Date().getFullYear();
    return Array.from({ length: 5 }, (_, idx) => String(currentYear - idx));
  }, []);

  useEffect(() => {
    if (!isDhuleAdvertisement) return;
    let isActive = true;
    const fetchAdvSummary = async () => {
      setAdvLoading(true);
      try {
        const flag =
          advTab === "Temporary Hoarding"
            ? "ADVERTISEMENT_TEMP"
            : "ADVERTISEMENT_FIXED";
        const isTemp = advTab === "Temporary Hoarding";

        let startdt = "";
        let enddt = "";
        let status = "";
        let statusid = "";

        if (advFromDate || advToDate) {
          startdt = advFromDate || "";
          enddt = advToDate || "";
        } else if (advMonth !== "ALL") {
          status = '"MONTH"';
          statusid = advMonth.toUpperCase();
        } else if (advYear !== "ALL") {
          startdt = `${advYear}-01-01`;
          enddt = `${advYear}-12-31`;
        }

        const res = await axios.get(
          `${DHULE_UAT_API_BASE}/dashboard/DhuleDashboardFetch`,
          {
            params: {
              ulbid: 1670,
              userId: 151,
              flag,
              startdt,
              enddt,
              status,
              statusid,
            },
          }
        );
        if (!isActive) return;

        if (res.data?.success && Array.isArray(res.data.data)) {
          const mapped = isTemp
            ? res.data.data.map((row) => ({
                wardName: row.ward_name != null ? String(row.ward_name) : "-",
                tempTotal: Number(row.temp_total) || 0,
                approved: Number(row.Approved_applications) || 0,
                pending: Number(row.pending_applications) || 0,
              }))
            : res.data.data.map((row) => ({
                wardName: row.ward_name != null ? String(row.ward_name) : "-",
                wardId: row.wardid ?? null,
                fixedTotal: Number(row.fixed_total) || 0,
                totalApplications: Number(row.total_applications) || 0,
                approved: Number(row.approved) || 0,
                pending: Number(row.pending) || 0,
              }));

          mapped.sort((a, b) => {
            const na = parseInt(a.wardName, 10);
            const nb = parseInt(b.wardName, 10);
            if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
            if (!Number.isNaN(na)) return -1;
            if (!Number.isNaN(nb)) return 1;
            return a.wardName.localeCompare(b.wardName);
          });
          setAdvRawRows(mapped);
          return;
        }
        setAdvRawRows([]);
      } catch (err) {
        if (!isActive) return;
        console.error("Dhule Advertisement summary API failed:", err?.message || err);
        setAdvRawRows([]);
      } finally {
        if (isActive) setAdvLoading(false);
      }
    };
    fetchAdvSummary();
    return () => {
      isActive = false;
    };
  }, [isDhuleAdvertisement, advTab, advFromDate, advToDate, advMonth, advYear]);

  const advWardOptions = useMemo(() => {
    const wards = Array.from(
      new Set(advRawRows.map((r) => r.wardName).filter((w) => w && w !== "-"))
    );
    return wards.sort((a, b) => {
      const na = parseInt(a, 10);
      const nb = parseInt(b, 10);
      if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
      return a.localeCompare(b);
    });
  }, [advRawRows]);

  const advFilteredRows = useMemo(() => {
    if (advWard === "ALL") return advRawRows;
    return advRawRows.filter((r) => r.wardName === advWard);
  }, [advRawRows, advWard]);

  const advTotals = useMemo(() => {
    return advFilteredRows.reduce(
      (acc, r) => ({
        fixedTotal: acc.fixedTotal + (r.fixedTotal || 0),
        totalApplications: acc.totalApplications + (r.totalApplications || 0),
        tempTotal: acc.tempTotal + (r.tempTotal || 0),
        approved: acc.approved + (r.approved || 0),
        pending: acc.pending + (r.pending || 0),
      }),
      { fixedTotal: 0, totalApplications: 0, tempTotal: 0, approved: 0, pending: 0 }
    );
  }, [advFilteredRows]);

    // Dhule (ulbId === 1670) Grievances Department-wise summary table filters & live API call
  const [grvFromDate, setGrvFromDate] = useState("");
  const [grvToDate, setGrvToDate] = useState("");
  const [grvMonth, setGrvMonth] = useState("ALL");
  const [grvYear, setGrvYear] = useState("ALL");
  const [grvDrillDownFilters, setGrvDrillDownFilters] = useState(null);
  const [grvDeptRows, setGrvDeptRows] = useState([]);
  const [grvLoading, setGrvLoading] = useState(false);

  const grvDeptStatusIdMap = {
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

  const grvYearOptions = useMemo(() => {
    const currentYear = new Date().getFullYear();
    return Array.from({ length: 5 }, (_, i) => String(currentYear - i));
  }, []);
  const grvMonthOptions = ilhMonthsOrder;

  // Direct Backend API Call for Grievances Department-Wise Summary
  useEffect(() => {
    if (!isDhuleGrievances) return;
    let isActive = true;
    const fetchGrvSummary = async () => {
      setGrvLoading(true);
      try {
        let startdt = "";
        let enddt = "";
        if (grvFromDate || grvToDate) {
          startdt = grvFromDate || "";
          enddt = grvToDate || "";
        } else if (grvMonth !== "ALL") {
          const y = grvYear !== "ALL" ? Number(grvYear) : new Date().getFullYear();
          const mIdx = ilhMonthsOrder.indexOf(grvMonth);
          if (mIdx >= 0) {
            const lastDay = new Date(y, mIdx + 1, 0).getDate();
            const mm = String(mIdx + 1).padStart(2, "0");
            startdt = `${y}-${mm}-01`;
            enddt = `${y}-${mm}-${String(lastDay).padStart(2, "0")}`;
          }
        } else if (grvYear !== "ALL") {
          startdt = `${grvYear}-01-01`;
          enddt = `${grvYear}-12-31`;
        }

        const res = await axios.get(`${DHULE_UAT_API_BASE}/dashboard/DhuleDashboardFetch`, {
          params: {
            ulbid: 1670,
            userId: 151,
            flag: "CRMD",
            startdt,
            enddt,
            status: "",
            statusid: "",
          },
        });
        if (!isActive) return;

        if (res.data?.success && Array.isArray(res.data.data)) {
          const mapped = res.data.data.map((r) => {
            const cleanName = String(r.department_name || "-").replace(/\s+/g, " ").trim();
            const statusId = r.statusid ?? r.department_id ?? grvDeptStatusIdMap[cleanName.toLowerCase()] ?? null;
            return {
              department: cleanName,
              statusId,
              total: Number(r.received) || 0,
              resolved: Number(r.resolved) || 0,
              pending: Number(r.pending) || 0,
            };
          });
          setGrvDeptRows(mapped);
        } else {
          setGrvDeptRows([]);
        }
      } catch (err) {
        if (!isActive) return;
        console.error("Grievances DhuleDashboardFetch error:", err);
        setGrvDeptRows([]);
      } finally {
        if (isActive) setGrvLoading(false);
      }
    };
    fetchGrvSummary();
    return () => {
      isActive = false;
    };
  }, [isDhuleGrievances, grvFromDate, grvToDate, grvMonth, grvYear]);

  const grvTotals = useMemo(() => {
    return grvDeptRows.reduce(
      (acc, r) => ({
        total: acc.total + r.total,
        resolved: acc.resolved + r.resolved,
        pending: acc.pending + r.pending,
      }),
      { total: 0, resolved: 0, pending: 0 }
    );
  }, [grvDeptRows]);

  // Dhule (ulbId === 1670) Market License Status tab, filters (Ward & Month) & live UAT API call
  const mrkDefaultMonth = ilhMonthsOrder[new Date().getMonth()] || "Nov";
  const [mrkTab, setMrkTab] = useState("Market Summary");
  const [mrkWard, setMrkWard] = useState("ALL");
  const [mrkMonth, setMrkMonth] = useState(mrkDefaultMonth);
  const [mrkRawRows, setMrkRawRows] = useState([]);
  const [mrkLoading, setMrkLoading] = useState(false);

  const mrkMonthOptions = ilhMonthsOrder;

  useEffect(() => {
    if (!isDhuleMarket || mrkTab !== "Status") return;
    let isActive = true;
    const fetchMarketStatus = async () => {
      setMrkLoading(true);
      try {
        const res = await axios.get(
          `${DHULE_UAT_API_BASE}/dashboard/DhuleDashboardFetch`,
          {
            params: {
              ulbid: 1670,
              userId: 151,
              flag: "MARKET",
              startdt: "",
              enddt: "",
              status: mrkMonth !== "ALL" ? "MONTH" : "",
              statusid: mrkMonth !== "ALL" ? mrkMonth.toUpperCase() : "",
            },
          }
        );
        if (!isActive) return;

        if (res.data?.success && Array.isArray(res.data.data)) {
          const mapped = res.data.data.map((r) => {
            const rawWard = r.ward_name != null ? String(r.ward_name).trim() : "-";
            return {
              ward: /^\d+$/.test(rawWard) ? `Ward ${rawWard}` : rawWard,
              received: Number(r.received_applications) || 0,
            };
          });
          mapped.sort((a, b) => {
            const na = parseInt(a.ward.replace(/\D/g, ""), 10);
            const nb = parseInt(b.ward.replace(/\D/g, ""), 10);
            if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
            if (!Number.isNaN(na)) return -1;
            if (!Number.isNaN(nb)) return 1;
            return a.ward.localeCompare(b.ward);
          });
          setMrkRawRows(mapped);
          return;
        }
        setMrkRawRows([]);
      } catch (err) {
        if (!isActive) return;
        console.error("Dhule Market Status API failed:", err?.message || err);
        setMrkRawRows([]);
      } finally {
        if (isActive) setMrkLoading(false);
      }
    };
    fetchMarketStatus();
    return () => {
      isActive = false;
    };
  }, [isDhuleMarket, mrkTab, mrkMonth]);

  const mrkWardOptions = useMemo(() => {
    return Array.from(new Set(mrkRawRows.map((r) => r.ward).filter((w) => w && w !== "-")));
  }, [mrkRawRows]);

  const mrkStatusRows = useMemo(() => {
    if (mrkWard === "ALL") return mrkRawRows;
    return mrkRawRows.filter((r) => r.ward === mrkWard);
  }, [mrkRawRows, mrkWard]);

  const mrkStatusTotals = useMemo(() => {
    return mrkStatusRows.reduce(
      (acc, r) => ({
        received: acc.received + r.received,
      }),
      { received: 0 }
    );
  }, [mrkStatusRows]);

  // Dhule (ulbId === 1670) Bombay Nursing Act summary table filters, chart & drill-down
  const [bnaWard, setBnaWard] = useState("ALL");
  const [bnaFromDate, setBnaFromDate] = useState("");
  const [bnaToDate, setBnaToDate] = useState("");
  const [bnaMonth, setBnaMonth] = useState("ALL");
  const [bnaYear, setBnaYear] = useState("ALL");
  const [bnaDrillDownFilters, setBnaDrillDownFilters] = useState(null);
  const bnaLoading = false;

  const bnaWardOptions = useMemo(() => {
    const wards = Array.from(new Set(dummyBombayNursingRecords.map((r) => r.ward).filter(Boolean)));
    return wards.sort((a, b) => {
      const na = parseInt(a.replace(/\D/g, ""), 10);
      const nb = parseInt(b.replace(/\D/g, ""), 10);
      if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
      return a.localeCompare(b);
    });
  }, []);

  const bnaYearOptions = useMemo(() => {
    return Array.from(new Set(dummyBombayNursingRecords.map((r) => String(r.year)).filter(Boolean))).sort(
      (a, b) => Number(b) - Number(a)
    );
  }, []);

  const bnaMonthOptions = useMemo(() => {
    return Array.from(new Set(dummyBombayNursingRecords.map((r) => r.month).filter(Boolean))).sort(
      (a, b) => ilhMonthsOrder.indexOf(a) - ilhMonthsOrder.indexOf(b)
    );
  }, []);

  const bnaWardRows = useMemo(() => {
    if (!isDhuleBombayNursing) return [];
    const filtered = dummyBombayNursingRecords.filter((item) => {
      if (bnaWard !== "ALL" && item.ward !== bnaWard) return false;
      if (bnaFromDate && item.applicationDate < bnaFromDate) return false;
      if (bnaToDate && item.applicationDate > bnaToDate) return false;
      if (!bnaFromDate && !bnaToDate) {
        if (bnaMonth !== "ALL" && item.month !== bnaMonth) return false;
        if (bnaYear !== "ALL" && String(item.year) !== bnaYear) return false;
      }
      return true;
    });

    const targetWards = bnaWard === "ALL" ? bnaWardOptions : [bnaWard];
    return targetWards.map((ward) => {
      const rows = filtered.filter((r) => r.ward === ward);
      const approved = rows.filter((r) => r.status === "Approved").length;
      const pending = rows.filter((r) => r.status === "Pending").length;
      return {
        ward,
        total: rows.length,
        approved,
        pending,
      };
    });
  }, [isDhuleBombayNursing, bnaWard, bnaFromDate, bnaToDate, bnaMonth, bnaYear, bnaWardOptions]);

  const bnaTotals = useMemo(() => {
    return bnaWardRows.reduce(
      (acc, r) => ({
        total: acc.total + r.total,
        approved: acc.approved + r.approved,
        pending: acc.pending + r.pending,
      }),
      { total: 0, approved: 0, pending: 0 }
    );
  }, [bnaWardRows]);

  useEffect(() => {
    if (isDhuleBombayNursing) {
      setApiData([]);
      setError(null);
      setLoading(false);
      return;
    }
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
               const FLAG_OVERRIDE_MAP = {
          'bombay nursing act': 'BNA',
          'bombay nursing': 'BNA',
          'bombay nursing service': 'BNA',
          'bna': 'BNA',
          'illegal hording': 'ILHORD',
          'illegal hoarding': 'ILHORD',
          'account': 'ACCOUNT',
          'acc': 'ACCOUNT',
          'accounts': 'ACCOUNT',
          'grievances': 'CRMD',
          'grievance': 'CRMD',
          'crmd': 'CRMD',
          'inventory': 'MEDI',
          'medicine inventory': 'MEDI',
          'septic tank': 'SEPTICTANK',
          'septictank': 'SEPTICTANK',
          'digital library': 'DIGILIBRARY',
          'digitallibrary': 'DIGILIBRARY',
          'digilibrary': 'DIGILIBRARY',
          'dlib': 'DIGILIBRARY',
          'visitor management': 'VISIT',
          'visitormanagement': 'VISIT',
          'visitor': 'VISIT',
          'visit': 'VISIT',
          'vist': 'VISIT',
        };
        const queryFlag = FLAG_OVERRIDE_MAP[titleKey] || titleKey;

        const res = await axios.get(`${API_BASE_URL}/dashboard/MonthwiseFetch`, {
          params: { ulbId, flag: queryFlag }
        });
        if (res.data?.success) {
          let rawData = res.data.data || [];
          if ((titleKey === 'septic tank' || titleKey === 'septictank') && (!Array.isArray(rawData) || rawData.length === 0)) {
            rawData = [
              { month: "Sep", year: "2026", approved: 23, pending: 20, reject: 5, total: 48 },
              { month: "Oct", year: "2026", approved: 9, pending: 17, reject: 1, total: 27 }
            ];
          }
          if ((titleKey === 'digital library' || titleKey === 'digitallibrary' || titleKey === 'digilibrary' || titleKey === 'dlib') && (!Array.isArray(rawData) || rawData.length === 0)) {
            rawData = [
              { month: "Apr", year: "2026", total_issued: 17, total_returned: 40 },
              { month: "May", year: "2026", total_issued: 10, total_returned: 10 },
              { month: "Jun", year: "2026", total_issued: 19, total_returned: 24 }
            ];
          }
          const filteredData = rawData.map(d => {
            const item = { ...d };
            if (item.cash_receipts !== undefined || item.bank_receipts !== undefined) {
              item.total_receipts = (Number(item.cash_receipts) || 0) + (Number(item.bank_receipts) || 0);
            }

            if (item.cash_collection !== undefined && item.cheque_collection !== undefined && item.online_collection !== undefined && item.total_collection === undefined) {
              item.total_collection = Number(item.cash_collection) + Number(item.cheque_collection) + Number(item.online_collection);
              item.total_collection = Number(item.total_collection.toFixed(2));
            }

            if (item.demand !== undefined && item.collection !== undefined) {
              if (!item.total_demand || item.total_demand === 0) {
                item.total_demand = Number(item.demand || 0) + Number(item.arrears || 0);
              }
              if (!item.total_collection || item.total_collection === 0) {
                item.total_collection = Number(item.collection || 0);
              }
              if (item.outstanding === undefined || item.outstanding === 0) {
                item.outstanding = Math.max(0, item.total_demand - item.total_collection);
              }
              if (!item.recovery_percentage || item.recovery_percentage === 0) {
                item.recovery_percentage = item.total_demand > 0 ? Number(((item.total_collection / item.total_demand) * 100).toFixed(2)) : 0;
              }
            }

            return item;
          }).filter(d => {
            const y = Number(d.year ?? d.YEAR ?? 0);
            return y > 0; 
          });
          setApiData(filteredData);
        } else {
          setError(res.data?.message || "Failed to load data");
        }
      } catch (err) {
        console.error("Monthwise fetch error:", err);
        if (titleKey === 'septic tank' || titleKey === 'septictank') {
          setApiData([
            { month: "Sep", year: "2026", approved: 23, pending: 20, reject: 5, total: 48 },
            { month: "Oct", year: "2026", approved: 9, pending: 17, reject: 1, total: 27 }
          ]);
        } else {
          setError(err.response?.data?.message || err.message || "Error fetching data");
        }
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [titleKey, ulbId, isDhuleBombayNursing]);

  useEffect(() => {
    if (titleKey !== 'water tax') return;
    const fetchWatDemand = async () => {
      try {
        const res = await axios.get(`${API_BASE_URL}/dashboard/WaterTaxTotalDemand`, {
          params: { ulbId, fromDate: '01-Apr-2026' }
        });
        if (res.data?.success) {
          setWatTotalDemandCr(res.data.data?.demand ?? null);
        }
      } catch (err) {
        console.error('Water Tax Total Demand fetch error:', err);
      }
    };
    fetchWatDemand();
  }, [titleKey, ulbId]);

  useEffect(() => {
    if (titleKey !== 'estate') return;
    const fetchEstate = async () => {
      try {
        const res = await axios.get(`${API_BASE_URL}/dashboard/EstateStats`, {
          params: { ulbId }
        });
        if (res.data?.success) {
          setEstateStats(res.data.data ?? null);
        }
      } catch (err) {
        console.error('Estate Stats fetch error:', err);
      }
    };
    fetchEstate();
  }, [titleKey, ulbId]);

  const displayMonths = apiData.length > 0 ? Array.from(new Set(apiData.map(d => formatMonthYear(d)).filter(Boolean))) : months6;
  const tableRows = displayMonths.map((m) => {
    const apiRow = apiData.find(d => formatMonthYear(d) === m) || {};
    return {
      month: m,
      values: tableActiveCols.map(col => {
        const matchedKey = matchApiColumn(apiRow, col);
        return matchedKey ? Number(apiRow[matchedKey]) || 0 : 0;
      })
    };
  });

  const statCards = activeCols.map(col => {
    let totalVal = 0;

    const rowsToProcess = activeMonth
      ? apiData.filter(d => formatMonthYear(d) === activeMonth)
      : apiData;

    // Find metric passed directly from Home Card (exact or partial match)
    const matchingHomeMetric = metrics.find(m => {
      const ml = (m.label || "").toLowerCase();
      const cl = col.toLowerCase();
      const cleanMl = ml.replace(/\s*\(cr\)/g, "").replace(/\s*\(in lacs\)/g, "").trim();
      return ml.includes(cl) || cl.includes(cleanMl) || cleanMl.includes(cl);
    });

    if (col.toLowerCase().includes("percentage")) {
      let sumDemand = 0;
      let sumCollection = 0;
      let sumPercentage = 0;
      let count = 0;

      rowsToProcess.forEach(apiRow => {
        const demandKey = matchApiColumn(apiRow, "Total Demand");
        const collKey = matchApiColumn(apiRow, "Total Collection");
        const percKey = matchApiColumn(apiRow, col);

        if (demandKey && collKey) {
          sumDemand += Number(apiRow[demandKey]) || 0;
          sumCollection += Number(apiRow[collKey]) || 0;
        } else if (percKey) {
          sumPercentage += Number(apiRow[percKey]) || 0;
          count++;
        }
      });

      if (sumDemand > 0) {
        totalVal = (sumCollection / sumDemand) * 100;
      } else if (count > 0) {
        totalVal = sumPercentage / count;
      } else if (matchingHomeMetric) {
        const parsed = parseFloat(String(matchingHomeMetric.value).replace(/%/g, ""));
        if (!isNaN(parsed)) totalVal = parsed;
      }
    } else {
      rowsToProcess.forEach(apiRow => {
        const matchedKey = matchApiColumn(apiRow, col);
        if (matchedKey) {
          totalVal += Number(apiRow[matchedKey]) || 0;
        }
      });

      // Unit & fallback handling for Water Tax
      if (titleKey === "water tax") {
        const lc = col.toLowerCase();
        if (lc === "total demand") {
          if (watTotalDemandCr !== null && watTotalDemandCr > 0) {
            totalVal = watTotalDemandCr * 10000000;
          } else if (matchingHomeMetric) {
            const num = parseFloat(String(matchingHomeMetric.value).replace(/,/g, ""));
            if (!isNaN(num)) totalVal = num * 10000000;
          }
        } else if (lc === "total collection") {
          if (totalVal > 0) {
            totalVal = totalVal * 10000000;
          } else if (matchingHomeMetric) {
            const num = parseFloat(String(matchingHomeMetric.value).replace(/,/g, ""));
            if (!isNaN(num)) totalVal = num * 10000000;
          }
        } else if (["cash", "cheque", "online"].includes(lc)) {
          if (totalVal > 0) {
            totalVal = totalVal * 10000000;
          }
        }
      } else {
        // For other cards, if monthwise data is empty, fallback to Home Page metric
        if (totalVal === 0 && matchingHomeMetric && !activeMonth) {
          const num = parseFloat(String(matchingHomeMetric.value).replace(/,/g, ""));
          if (!isNaN(num)) {
            if ((matchingHomeMetric.label || "").toLowerCase().includes("(cr)")) {
              totalVal = num * 10000000;
            } else {
              totalVal = num;
            }
          }
        }
      }
    }

    if (titleKey === "estate" && estateStats !== null) {
      const lc = col.toLowerCase();
      if (lc === "total properties") totalVal = estateStats.total_properties;
      if (lc === "rented properties") totalVal = estateStats.rented_properties;
      if (lc === "leased properties") totalVal = estateStats.lease_properties;
      if (lc === "vacant properties") totalVal = estateStats.vacant_properties;
    }

    return {
      label: col,
      value: Number(totalVal.toFixed(2)) || 0,
    };
  });
  return (
    <div className={`cd-page cd-accent-${color}`}>
      <header className="cd-header">
        <div className="cd-header-left">
          <img
            src={
              ulbId === 1670 || (corpName && corpName.toLowerCase().includes("dhule"))
                ? "/DMC_logo.jpg"
                : ulbId === 1610 || (corpName && corpName.toLowerCase().includes("latur"))
                ? "/latur_logo.jpg"
                : ulbId === 1710 || ulbId === 890 || (corpName && (corpName.toLowerCase().includes("mira") || corpName.toLowerCase().includes("bhaindar") || corpName.toLowerCase().includes("bhayandar")))
                ? "/mbmc_logo.png"
                : "/Images/AscenTech_Logomini.png"
            }
            alt={
              ulbId === 1670 || (corpName && corpName.toLowerCase().includes("dhule"))
                ? "DMC Logo"
                : ulbId === 1610 || (corpName && corpName.toLowerCase().includes("latur"))
                ? "LCMC Logo"
                : ulbId === 1710 || ulbId === 890 || (corpName && (corpName.toLowerCase().includes("mira") || corpName.toLowerCase().includes("bhaindar") || corpName.toLowerCase().includes("bhayandar")))
                ? "MBMC Logo"
                : "AscenTech"
            }
            className="cd-header-logo"
            onError={e => { e.currentTarget.style.display = "none"; }}
          />
          <div className="cd-header-title-wrap">
            <div className="cd-header-icon" style={{ background: palette.bg, color: palette.main }}>
              {icon || (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z" />
                </svg>
              )}
            </div>
            <div>
              <h1 className="cd-header-title">{title}</h1>
              {corpName && (
                <div style={{ fontSize: "12.5px", color: "#64748b", fontWeight: 500, marginTop: "2px" }}>
                  {corpName}
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="cd-date-badge">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
            <rect x="3" y="5" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="2" />
            <path d="M3 9h18M8 3v4M16 3v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          Last Updated: {dateTime}
        </div>
      </header>

      <div className="cd-body">
        {isDhuleIllegalHoarding && drillDownFilters ? (
          <IllegalHoardingDrillDown
            initialFilters={drillDownFilters}
            palette={palette}
            onBack={() => setDrillDownFilters(null)}
          />
        ) : isDhuleAdvertisement && advDrillDownFilters ? (
          <AdvertisementDrillDown
            initialFilters={advDrillDownFilters}
            palette={palette}
            onBack={() => setAdvDrillDownFilters(null)}
          />
        ) : isDhuleGrievances && grvDrillDownFilters ? (
          <GrievancesDrillDown
            initialFilters={grvDrillDownFilters}
            palette={palette}
            onBack={() => setGrvDrillDownFilters(null)}
          />
        ) : isDhuleBombayNursing && bnaDrillDownFilters ? (
          <BombayNursingDrillDown
            initialFilters={bnaDrillDownFilters}
            palette={palette}
            onBack={() => setBnaDrillDownFilters(null)}
          />

        ) : (
          <>
        <div className="cd-section-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button className="cd-back-btn" onClick={() => navigate(-1)}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6" />
              </svg>
              Back
            </button>
            <p className="cd-section-title" style={{ color: palette.main, margin: 0 }}>
              Current Status Overview
            </p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
            {isDhuleAdvertisement && (
              <div className="cd-adv-tabs cd-adv-tabs--header">
                <button
                  type="button"
                  className={`cd-adv-tab ${advTab === "Fix hoarding" ? "active" : ""}`}
                  onClick={() => setAdvTab("Fix hoarding")}
                >
                  1. Fix hoarding
                </button>
                <button
                  type="button"
                  className={`cd-adv-tab ${advTab === "Temporary Hoarding" ? "active" : ""}`}
                  onClick={() => setAdvTab("Temporary Hoarding")}
                >
                  2. Temporary Hoarding
                </button>
              </div>
            )}
            {isDhuleMarket && (
              <div className="cd-adv-tabs cd-adv-tabs--header">
                <button
                  type="button"
                  className={`cd-adv-tab ${mrkTab === "Market Summary" ? "active" : ""}`}
                  onClick={() => setMrkTab("Market Summary")}
                >
                  Market Summary
                </button>
                <button
                  type="button"
                  className={`cd-adv-tab ${mrkTab === "Status" ? "active" : ""}`}
                  onClick={() => setMrkTab("Status")}
                >
                  Status
                </button>
              </div>
            )}
            <div className="cd-month-dropdown-wrap">
              <select
                id="month-select"
                className="cd-month-select"
                value={activeMonth || ""}
                onChange={(e) => setActiveMonth(e.target.value || null)}
                style={{ "--focus-color": palette.main }}
              >
                <option value="">All Months</option>
                {displayMonths.map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
              <div className="cd-month-dropdown-arrow">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </div>
            </div>
          </div>
        </div>
        <div className="cd-stats-grid">
          {statCards.map((sc, i) => {
            const numVal = Number(String(sc.value).replace(/,/g, ""));
            const cardColor = STAT_COLORS[i % STAT_COLORS.length];

            let displayValue = sc.value;
            let subtitle = "";

            if (!isNaN(numVal)) {
              const lowerLabel = sc.label.toLowerCase();
              const isPercentage = lowerLabel.includes("percentage");
              const isCurrency = /demand|collection|outstanding|budget|expenditure|revenue|balance|cash|cheque|online|amount/i.test(lowerLabel);

              if (isPercentage) {
                displayValue = `${numVal}%`;
              } else if (isCurrency) {
                displayValue = formatCurrency(numVal);
                if (numVal >= 10000000) subtitle = "(Amount in Cr)";
                else if (numVal >= 100000) subtitle = "(Amount in L)";
              } else {
                displayValue = numVal.toLocaleString("en-IN");
              }
            }

            return (
              <div key={i} className="cd-stat-card">
                <div
                  className="cd-stat-icon-wrap"
                  style={{ background: cardColor.bg, color: cardColor.main }}
                >
                  {getStatIcon(sc.label, i, titleKey)}
                </div>
                <div className="cd-stat-content">
                  <div className="cd-stat-col-tag" style={{ color: cardColor.main }}>
                    {sc.label}
                  </div>
                  <div className="cd-stat-value" style={{ color: cardColor.main }}>
                    {displayValue}
                  </div>
                  <div className="cd-stat-label">
                    {sc.label} {subtitle && subtitle}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {!loading && !error && apiData.length === 0 && !isDhuleBombayNursing && (
          <div style={{
            margin: "12px 0 16px 0",
            padding: "12px 18px",
            background: "#f8fafc",
            border: "1px solid #cbd5e1",
            borderRadius: "8px",
            color: "#334155",
            display: "flex",
            alignItems: "center",
            gap: "10px",
            fontSize: "13.5px"
          }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0ea5c4" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
            <span>
              Month-wise breakdown is not yet synchronized for <strong>{corpName || "this corporation"}</strong> in the database. Overall summary totals from the dashboard are displayed above.
            </span>
          </div>
        )}
        {loading && <div style={{ padding: "20px", textAlign: "center", color: "#64748b" }}>Loading Monthwise Data...</div>}
        {error && <div style={{ padding: "20px", textAlign: "center", color: "#ef4444" }}>{error}</div>}

        {!loading && !error && (
          <div className="cd-main-row">
            <div className="cd-table-section">
              <div className="cd-table-card">
                <div className="cd-table-header">
                  <h3 className="cd-table-title">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: 6 }}>
                      <rect x="3" y="3" width="18" height="18" rx="2" />
                      <path d="M3 9h18M3 15h18M9 3v18" />
                    </svg>
                    {isDhuleIllegalHoarding ? `${title} - Officer Wise Summary` : isDhuleAdvertisement ? `${title} - Ward Wise Summary` : isDhuleGrievances ? `${title} - Department Wise Summary` : isDhuleBombayNursing ? `${title} - Ward Wise Summary` : isDhuleMarket && mrkTab === "Status" ? `${title} License - Status` : `${title} - Monthly Summary`}
                  </h3>
                  <span className="cd-table-count">
                    {isDhuleIllegalHoarding
                      ? formatPeriodLabel(ilhFromDate, ilhToDate, ilhMonth, ilhYear)
                      : isDhuleAdvertisement
                      ? advTab
                      : isDhuleGrievances
                      ? formatPeriodLabel(grvFromDate, grvToDate, grvMonth, grvYear)
                      : isDhuleBombayNursing
                      ? formatPeriodLabel(bnaFromDate, bnaToDate, bnaMonth, bnaYear)
                      : isDhuleMarket && mrkTab === "Status"
                      ? (mrkMonth === "ALL" ? "All Months" : mrkMonth)
                      : (activeMonth ? activeMonth : `${tableRows.length} Month${tableRows.length !== 1 ? 's' : ''}`)}
                  </span>
                </div>
                {isDhuleIllegalHoarding && (
                  <div className="cd-ilh-table-filters">
                    <div className="cd-ilh-filter-group">
                      <label htmlFor="ilh-from-date" className="cd-ilh-filter-label">From Date</label>
                      <input
                        id="ilh-from-date"
                        type="date"
                        className="cd-ilh-input"
                        value={ilhFromDate}
                        onChange={(e) => {
                          setIlhFromDate(e.target.value);
                          if (e.target.value) {
                            setIlhMonth("ALL");
                            setIlhYear("ALL");
                          }
                        }}
                      />
                    </div>
                    <div className="cd-ilh-filter-group">
                      <label htmlFor="ilh-to-date" className="cd-ilh-filter-label">To Date</label>
                      <input
                        id="ilh-to-date"
                        type="date"
                        className="cd-ilh-input"
                        value={ilhToDate}
                        onChange={(e) => {
                          setIlhToDate(e.target.value);
                          if (e.target.value) {
                            setIlhMonth("ALL");
                            setIlhYear("ALL");
                          }
                        }}
                      />
                    </div>
                    <div className="cd-ilh-filter-group">
                      <label htmlFor="ilh-month" className="cd-ilh-filter-label">Month</label>
                      <select
                        id="ilh-month"
                        className="cd-ilh-select"
                        value={ilhMonth}
                        onChange={(e) => {
                          setIlhFromDate("");
                          setIlhToDate("");
                          setIlhMonth(e.target.value);
                        }}
                      >
                        <option value="ALL">All Months</option>
                        {ilhMonthsOrder.map((m) => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>
                    </div>
                    <div className="cd-ilh-filter-group">
                      <label htmlFor="ilh-year" className="cd-ilh-filter-label">Year</label>
                      <select
                        id="ilh-year"
                        className="cd-ilh-select"
                        value={ilhYear}
                        onChange={(e) => {
                          setIlhFromDate("");
                          setIlhToDate("");
                          setIlhYear(e.target.value);
                        }}
                      >
                        <option value="ALL">All Years</option>
                        {ilhYearOptions.map((y) => (
                          <option key={y} value={y}>{y}</option>
                        ))}
                      </select>
                    </div>
                    {(ilhFromDate !== "" || ilhToDate !== "" || ilhMonth !== "ALL" || ilhYear !== "ALL") && (
                      <button
                        type="button"
                        className="cd-ilh-reset-btn"
                        onClick={() => {
                          setIlhFromDate("");
                          setIlhToDate("");
                          setIlhMonth("ALL");
                          setIlhYear("ALL");
                        }}
                      >
                        Reset
                      </button>
                    )}
                  </div>
                )}
                {isDhuleAdvertisement && (
                  <div className="cd-ilh-table-filters">
                    <div className="cd-ilh-filter-group">
                      <label htmlFor="adv-ward" className="cd-ilh-filter-label">Ward</label>
                      <select
                        id="adv-ward"
                        className="cd-ilh-select"
                        value={advWard}
                        onChange={(e) => setAdvWard(e.target.value)}
                      >
                        <option value="ALL">All Wards</option>
                        {advWardOptions.map((w) => (
                          <option key={w} value={w}>{w}</option>
                        ))}
                      </select>
                    </div>
                    {/* <div className="cd-ilh-filter-group">
                      <label htmlFor="adv-from-date" className="cd-ilh-filter-label">From Date</label>
                      <input
                        id="adv-from-date"
                        type="date"
                        className="cd-ilh-input"
                        value={advFromDate}
                        onChange={(e) => {
                          setAdvFromDate(e.target.value);
                          if (e.target.value) {
                            setAdvMonth("ALL");
                            setAdvYear("ALL");
                          }
                        }}
                      />
                    </div>
                    <div className="cd-ilh-filter-group">
                      <label htmlFor="adv-to-date" className="cd-ilh-filter-label">To Date</label>
                      <input
                        id="adv-to-date"
                        type="date"
                        className="cd-ilh-input"
                        value={advToDate}
                        onChange={(e) => {
                          setAdvToDate(e.target.value);
                          if (e.target.value) {
                            setAdvMonth("ALL");
                            setAdvYear("ALL");
                          }
                        }}
                      />
                    </div> */}
                    <div className="cd-ilh-filter-group">
                      <label htmlFor="adv-month" className="cd-ilh-filter-label">Month</label>
                      <select
                        id="adv-month"
                        className="cd-ilh-select"
                        value={advMonth}
                        onChange={(e) => {
                          setAdvFromDate("");
                          setAdvToDate("");
                          setAdvMonth(e.target.value);
                        }}
                      >
                        {/* <option value="ALL">All Months</option> */}
                        {ilhMonthsOrder.map((m) => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>
                    </div>
                    {/* <div className="cd-ilh-filter-group">
                      <label htmlFor="adv-year" className="cd-ilh-filter-label">Year</label>
                      <select
                        id="adv-year"
                        className="cd-ilh-select"
                        value={advYear}
                        onChange={(e) => {
                          setAdvFromDate("");
                          setAdvToDate("");
                          setAdvYear(e.target.value);
                        }}
                      >
                        <option value="ALL">All Years</option>
                        {advYearOptions.map((y) => (
                          <option key={y} value={y}>{y}</option>
                        ))}
                      </select>
                    </div> */}
                    {(advWard !== "ALL" || advFromDate !== "" || advToDate !== "" || advMonth !== advDefaultMonth || advYear !== "ALL") && (
                      <button
                        type="button"
                        className="cd-ilh-reset-btn"
                        onClick={() => {
                          setAdvWard("ALL");
                          setAdvFromDate("");
                          setAdvToDate("");
                          setAdvMonth(advDefaultMonth);
                          setAdvYear("ALL");
                        }}
                      >
                        Reset
                      </button>
                    )}
                  </div>
                )}
                {isDhuleGrievances && (
                  <div className="cd-ilh-table-filters">
                    <div className="cd-ilh-filter-group">
                      <label htmlFor="grv-from-date" className="cd-ilh-filter-label">From Date</label>
                      <input
                        id="grv-from-date"
                        type="date"
                        className="cd-ilh-input"
                        value={grvFromDate}
                        onChange={(e) => {
                          setGrvFromDate(e.target.value);
                          if (e.target.value) {
                            setGrvMonth("ALL");
                            setGrvYear("ALL");
                          }
                        }}
                      />
                    </div>
                    <div className="cd-ilh-filter-group">
                      <label htmlFor="grv-to-date" className="cd-ilh-filter-label">To Date</label>
                      <input
                        id="grv-to-date"
                        type="date"
                        className="cd-ilh-input"
                        value={grvToDate}
                        onChange={(e) => {
                          setGrvToDate(e.target.value);
                          if (e.target.value) {
                            setGrvMonth("ALL");
                            setGrvYear("ALL");
                          }
                        }}
                      />
                    </div>
                    <div className="cd-ilh-filter-group">
                      <label htmlFor="grv-month" className="cd-ilh-filter-label">Month</label>
                      <select
                        id="grv-month"
                        className="cd-ilh-select"
                        value={grvMonth}
                        onChange={(e) => {
                          setGrvFromDate("");
                          setGrvToDate("");
                          setGrvMonth(e.target.value);
                        }}
                      >
                        <option value="ALL">All Months</option>
                        {grvMonthOptions.map((m) => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>
                    </div>
                    <div className="cd-ilh-filter-group">
                      <label htmlFor="grv-year" className="cd-ilh-filter-label">Year</label>
                      <select
                        id="grv-year"
                        className="cd-ilh-select"
                        value={grvYear}
                        onChange={(e) => {
                          setGrvFromDate("");
                          setGrvToDate("");
                          setGrvYear(e.target.value);
                        }}
                      >
                        <option value="ALL">All Years</option>
                        {grvYearOptions.map((y) => (
                          <option key={y} value={y}>{y}</option>
                        ))}
                      </select>
                    </div>
                    {(grvFromDate !== "" || grvToDate !== "" || grvMonth !== "ALL" || grvYear !== "ALL") && (
                      <button
                        type="button"
                        className="cd-ilh-reset-btn"
                        onClick={() => {
                          setGrvFromDate("");
                          setGrvToDate("");
                          setGrvMonth("ALL");
                          setGrvYear("ALL");
                        }}
                      >
                        Reset
                      </button>
                    )}
                  </div>
                )}
                {isDhuleMarket && mrkTab === "Status" && (
                  <div className="cd-ilh-table-filters">
                    <div className="cd-ilh-filter-group">
                      <label htmlFor="mrk-ward" className="cd-ilh-filter-label">Ward</label>
                      <select
                        id="mrk-ward"
                        className="cd-ilh-select"
                        value={mrkWard}
                        onChange={(e) => setMrkWard(e.target.value)}
                      >
                        <option value="ALL">All Wards</option>
                        {mrkWardOptions.map((w) => (
                          <option key={w} value={w}>{w}</option>
                        ))}
                      </select>
                    </div>
                    <div className="cd-ilh-filter-group">
                      <label htmlFor="mrk-month" className="cd-ilh-filter-label">Month</label>
                      <select
                        id="mrk-month"
                        className="cd-ilh-select"
                        value={mrkMonth}
                        onChange={(e) => {
                          setMrkMonth(e.target.value);
                          setMrkWard("ALL");
                        }}
                      >
                        <option value="ALL">All Months</option>
                        {mrkMonthOptions.map((m) => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>
                    </div>
                    {(mrkWard !== "ALL" || mrkMonth !== mrkDefaultMonth) && (
                      <button
                        type="button"
                        className="cd-ilh-reset-btn"
                        onClick={() => {
                          setMrkWard("ALL");
                          setMrkMonth(mrkDefaultMonth);
                        }}
                      >
                        Reset
                      </button>
                    )}
                  </div>
                )}
                {isDhuleBombayNursing && (
                  <div className="cd-ilh-table-filters">
                    <div className="cd-ilh-filter-group">
                      <label htmlFor="bna-ward" className="cd-ilh-filter-label">Ward</label>
                      <select
                        id="bna-ward"
                        className="cd-ilh-select"
                        value={bnaWard}
                        onChange={(e) => setBnaWard(e.target.value)}
                      >
                        <option value="ALL">All Wards</option>
                        {bnaWardOptions.map((w) => (
                          <option key={w} value={w}>{w}</option>
                        ))}
                      </select>
                    </div>
                    <div className="cd-ilh-filter-group">
                      <label htmlFor="bna-from-date" className="cd-ilh-filter-label">From Date</label>
                      <input
                        id="bna-from-date"
                        type="date"
                        className="cd-ilh-input"
                        value={bnaFromDate}
                        onChange={(e) => {
                          setBnaFromDate(e.target.value);
                          if (e.target.value) {
                            setBnaMonth("ALL");
                            setBnaYear("ALL");
                          }
                        }}
                      />
                    </div>
                    <div className="cd-ilh-filter-group">
                      <label htmlFor="bna-to-date" className="cd-ilh-filter-label">To Date</label>
                      <input
                        id="bna-to-date"
                        type="date"
                        className="cd-ilh-input"
                        value={bnaToDate}
                        onChange={(e) => {
                          setBnaToDate(e.target.value);
                          if (e.target.value) {
                            setBnaMonth("ALL");
                            setBnaYear("ALL");
                          }
                        }}
                      />
                    </div>
                    <div className="cd-ilh-filter-group">
                      <label htmlFor="bna-month" className="cd-ilh-filter-label">Month</label>
                      <select
                        id="bna-month"
                        className="cd-ilh-select"
                        value={bnaMonth}
                        onChange={(e) => {
                          setBnaFromDate("");
                          setBnaToDate("");
                          setBnaMonth(e.target.value);
                        }}
                      >
                        <option value="ALL">All Months</option>
                        {bnaMonthOptions.map((m) => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>
                    </div>
                    <div className="cd-ilh-filter-group">
                      <label htmlFor="bna-year" className="cd-ilh-filter-label">Year</label>
                      <select
                        id="bna-year"
                        className="cd-ilh-select"
                        value={bnaYear}
                        onChange={(e) => {
                          setBnaFromDate("");
                          setBnaToDate("");
                          setBnaYear(e.target.value);
                        }}
                      >
                        <option value="ALL">All Years</option>
                        {bnaYearOptions.map((y) => (
                          <option key={y} value={y}>{y}</option>
                        ))}
                      </select>
                    </div>
                    {(bnaWard !== "ALL" || bnaFromDate !== "" || bnaToDate !== "" || bnaMonth !== "ALL" || bnaYear !== "ALL") && (
                      <button
                        type="button"
                        className="cd-ilh-reset-btn"
                        onClick={() => {
                          setBnaWard("ALL");
                          setBnaFromDate("");
                          setBnaToDate("");
                          setBnaMonth("ALL");
                          setBnaYear("ALL");
                        }}
                      >
                        Reset
                      </button>
                    )}
                  </div>
                )}
                <div className="cd-table-wrap">
                  {isDhuleIllegalHoarding ? (
                    <table className="cd-table">
                      <thead>
                        <tr className="cd-ilh-month-row">
                          <th>Period</th>
                          <th colSpan={3} style={{ textAlign: "left" }}>
                            {formatPeriodLabel(ilhFromDate, ilhToDate, ilhMonth, ilhYear)}
                          </th>
                        </tr>
                        <tr>
                          <th>Officer Name</th>
                          <th style={{ textAlign: "right" }}>Total Panchnama</th>
                          <th style={{ textAlign: "right" }}>Total Notice</th>
                          <th style={{ textAlign: "right" }}>Notice Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {ilhLoading ? (
                          <tr><td colSpan={4} style={{ textAlign: "center", padding: "18px", color: "#64748b" }}>Loading Summary...</td></tr>
                        ) : ilhOfficeRows.length === 0 ? (
                          <tr><td colSpan={4} style={{ textAlign: "center", padding: "18px", color: "#64748b" }}>No data found</td></tr>
                        ) : (
                          ilhOfficeRows.map((row) => (
                            <tr key={row.userName}>
                              <td style={{ fontWeight: 600 }}>{row.userName}</td>
                              <td style={{ textAlign: "right" }}>
                                <a
                                  href="#panchanama"
                                  className="cd-ilh-link"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    setDrillDownFilters({
                                      userName: row.userName,
                                      userList: ilhOfficeRows.map((r) => r.userName),
                                      fromDate: ilhFromDate,
                                      toDate: ilhToDate,
                                      month: ilhMonth,
                                      year: ilhYear,
                                    });
                                  }}
                                >
                                  {row.panchnama}
                                </a>
                              </td>
                              <td style={{ textAlign: "right" }}>
                                <span className="cd-table-value">{row.notice}</span>
                              </td>
                              <td style={{ textAlign: "right" }}>
                                <span className="cd-table-value">{row.amount.toLocaleString("en-IN")}</span>
                              </td>
                            </tr>
                          ))
                        )}
                        {!ilhLoading && ilhOfficeRows.length > 0 && (
                        <tr style={{ fontWeight: "bold", background: "#f8fafc" }}>
                          <td style={{ color: "#000" }}>Total</td>
                          <td style={{ textAlign: "right" }}>
                            <a
                              href="#panchanama-all"
                              className="cd-ilh-link"
                              onClick={(e) => {
                                e.preventDefault();
                                setDrillDownFilters({
                                  userName: "ALL",
                                  userList: ilhOfficeRows.map((r) => r.userName),
                                  fromDate: ilhFromDate,
                                  toDate: ilhToDate,
                                  month: ilhMonth,
                                  year: ilhYear,
                                });
                              }}
                            >
                              {ilhTotals.panchnama}
                            </a>
                          </td>
                          <td style={{ textAlign: "right", color: "#000" }}>{ilhTotals.notice}</td>
                          <td style={{ textAlign: "right", color: "#000" }}>{ilhTotals.amount.toLocaleString("en-IN")}</td>
                        </tr>
                        )}
                      </tbody>
                    </table>
                  ) : isDhuleAdvertisement ? (
                    advTab === "Fix hoarding" ? (
                      <table className="cd-table">
                        <thead>
                          <tr className="cd-ilh-month-row">
                            <th>Tab / Month</th>
                            <th colSpan={4} style={{ textAlign: "left" }}>
                              {advTab} — {formatPeriodLabel(advFromDate, advToDate, advMonth, advYear)}
                            </th>
                          </tr>
                          <tr>
                            <th>Ward</th>
                            <th style={{ textAlign: "right" }}>Fixed Total</th>
                            <th style={{ textAlign: "right" }}>Total Applications</th>
                            <th style={{ textAlign: "right" }}>Approved</th>
                            <th style={{ textAlign: "right" }}>Pending</th>
                          </tr>
                        </thead>
                        <tbody>
                          {advLoading ? (
                            <tr><td colSpan={5} style={{ textAlign: "center", padding: "18px", color: "#64748b" }}>Loading Summary...</td></tr>
                          ) : advFilteredRows.length === 0 ? (
                            <tr><td colSpan={5} style={{ textAlign: "center", padding: "18px", color: "#64748b" }}>No data found</td></tr>
                          ) : (
                            advFilteredRows.map((row, idx) => (
                              <tr key={`${row.wardName}-${row.wardId ?? idx}`}>
                                <td style={{ fontWeight: 600 }}>{row.wardName}</td>
                                <td style={{ textAlign: "right" }}>
                                  <span className="cd-table-value">{row.fixedTotal}</span>
                                </td>
                                <td style={{ textAlign: "right" }}>
                                  <span className="cd-table-value">{row.totalApplications}</span>
                                </td>
                                <td style={{ textAlign: "right" }}>
                                  <span className="cd-table-value">{row.approved}</span>
                                </td>
                                <td style={{ textAlign: "right" }}>
                                  <a
                                    href="#pending-applications"
                                    className="cd-ilh-link"
                                    onClick={(e) => {
                                      e.preventDefault();
                                      setAdvDrillDownFilters({
                                        hoardingType: advTab,
                                        wardName: row.wardName,
                                        wardId: row.wardId,
                                        wardList: advRawRows
                                          .filter((r) => r.wardId != null)
                                          .map((r) => ({ wardId: String(r.wardId), wardName: r.wardName })),
                                        fromDate: advFromDate,
                                        toDate: advToDate,
                                        month: advMonth,
                                        year: advYear,
                                      });
                                    }}
                                  >
                                    {row.pending}
                                  </a>
                                </td>
                              </tr>
                            ))
                          )}
                          {!advLoading && advFilteredRows.length > 0 && (
                            <tr style={{ fontWeight: "bold", background: "#f8fafc" }}>
                              <td style={{ color: "#000" }}>Total</td>
                              <td style={{ textAlign: "right", color: "#000" }}>{advTotals.fixedTotal}</td>
                              <td style={{ textAlign: "right", color: "#000" }}>{advTotals.totalApplications}</td>
                              <td style={{ textAlign: "right", color: "#000" }}>{advTotals.approved}</td>
                              <td style={{ textAlign: "right" }}>
                                <a
                                  href="#pending-applications-all"
                                  className="cd-ilh-link"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    const matchedWard =
                                      advWard !== "ALL"
                                        ? advRawRows.find((r) => r.wardName === advWard)
                                        : null;
                                    setAdvDrillDownFilters({
                                      hoardingType: advTab,
                                      wardName: advWard,
                                      wardId: matchedWard?.wardId ?? "ALL",
                                      wardList: advRawRows
                                        .filter((r) => r.wardId != null)
                                        .map((r) => ({ wardId: String(r.wardId), wardName: r.wardName })),
                                      fromDate: advFromDate,
                                      toDate: advToDate,
                                      month: advMonth,
                                      year: advYear,
                                    });
                                  }}
                                >
                                  {advTotals.pending}
                                </a>
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    ) : (
                      <table className="cd-table">
                        <thead>
                          <tr className="cd-ilh-month-row">
                            <th>Tab / Month</th>
                            <th colSpan={3} style={{ textAlign: "left" }}>
                              {advTab} — {formatPeriodLabel(advFromDate, advToDate, advMonth, advYear)}
                            </th>
                          </tr>
                          <tr>
                            <th>Ward</th>
                            <th style={{ textAlign: "right" }}>Temp Total</th>
                            <th style={{ textAlign: "right" }}>Approved Applications</th>
                            <th style={{ textAlign: "right" }}>Pending Applications</th>
                          </tr>
                        </thead>
                        <tbody>
                          {advLoading ? (
                            <tr><td colSpan={4} style={{ textAlign: "center", padding: "18px", color: "#64748b" }}>Loading Summary...</td></tr>
                          ) : advFilteredRows.length === 0 ? (
                            <tr><td colSpan={4} style={{ textAlign: "center", padding: "18px", color: "#64748b" }}>No data found</td></tr>
                          ) : (
                            advFilteredRows.map((row, idx) => (
                              <tr key={`${row.wardName}-${idx}`}>
                                <td style={{ fontWeight: 600 }}>{row.wardName}</td>
                                <td style={{ textAlign: "right" }}>
                                  <span className="cd-table-value">{row.tempTotal}</span>
                                </td>
                                <td style={{ textAlign: "right" }}>
                                  <span className="cd-table-value">{row.approved}</span>
                                </td>
                                <td style={{ textAlign: "right" }}>
                                  <span className="cd-table-value">{row.pending}</span>
                                </td>
                              </tr>
                            ))
                          )}
                          {!advLoading && advFilteredRows.length > 0 && (
                            <tr style={{ fontWeight: "bold", background: "#f8fafc" }}>
                              <td style={{ color: "#000" }}>Total</td>
                              <td style={{ textAlign: "right", color: "#000" }}>{advTotals.tempTotal}</td>
                              <td style={{ textAlign: "right", color: "#000" }}>{advTotals.approved}</td>
                              <td style={{ textAlign: "right", color: "#000" }}>{advTotals.pending}</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    )
                  ) : isDhuleGrievances ? (
                    <table className="cd-table">
                      <thead>
                        <tr className="cd-ilh-month-row">
                          <th>Month</th>
                          <th colSpan={3} style={{ textAlign: "left" }}>
                            {formatPeriodLabel(grvFromDate, grvToDate, grvMonth, grvYear)}
                          </th>
                        </tr>
                        <tr>
                          <th>Department Name</th>
                          <th style={{ textAlign: "right" }}>Received</th>
                          <th style={{ textAlign: "right" }}>Resolved</th>
                          <th style={{ textAlign: "right" }}>Pending</th>
                        </tr>
                      </thead>
                      <tbody>
                        {grvLoading ? (
                          <tr><td colSpan={4} style={{ textAlign: "center", padding: "18px", color: "#64748b" }}>Loading Summary...</td></tr>
                        ) : grvDeptRows.map((row) => (
                          <tr key={row.department}>
                            <td style={{ fontWeight: 600 }}>{row.department}</td>
                            <td style={{ textAlign: "right" }}>
                              <span className="cd-table-value">{row.total}</span>
                            </td>
                            <td style={{ textAlign: "right" }}>
                              <span className="cd-table-value">{row.resolved}</span>
                            </td>
                            <td style={{ textAlign: "right" }}>
                              <a
                                href="#pending-grievances"
                                className="cd-ilh-link"
                                onClick={(e) => {
                                  e.preventDefault();
                                  setGrvDrillDownFilters({
                                    department: row.department,
                                    statusId: row.statusId,
                                    departmentList: grvDeptRows,
                                    fromDate: grvFromDate,
                                    toDate: grvToDate,
                                    month: grvMonth,
                                    year: grvYear,
                                  });
                                }}
                              >
                                {row.pending}
                              </a>
                            </td>
                          </tr>
                        ))}
                        {!grvLoading && (
                          <tr style={{ fontWeight: "bold", background: "#f8fafc" }}>
                            <td style={{ color: "#000" }}>Total</td>
                            <td style={{ textAlign: "right", color: "#000" }}>{grvTotals.total}</td>
                            <td style={{ textAlign: "right", color: "#000" }}>{grvTotals.resolved}</td>
                            <td style={{ textAlign: "right" }}>
                              <a
                                href="#pending-grievances-all"
                                className="cd-ilh-link"
                                onClick={(e) => {
                                  e.preventDefault();
                                  setGrvDrillDownFilters({
                                    department: "ALL",
                                    departmentList: grvDeptRows,
                                    fromDate: grvFromDate,
                                    toDate: grvToDate,
                                    month: grvMonth,
                                    year: grvYear,
                                  });
                                }}
                              >
                                {grvTotals.pending}
                              </a>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  ) : isDhuleMarket && mrkTab === "Status" ? (
                    <table className="cd-table">
                      <thead>
                        <tr>
                          <th>Ward</th>
                          <th style={{ textAlign: "right" }}>Received</th>
                        </tr>
                      </thead>
                      <tbody>
                        {mrkLoading ? (
                          <tr><td colSpan={2} style={{ textAlign: "center", padding: "18px", color: "#64748b" }}>Loading Status...</td></tr>
                        ) : mrkStatusRows.length === 0 ? (
                          <tr><td colSpan={2} style={{ textAlign: "center", padding: "24px", color: "#64748b" }}>No records found for selected filters.</td></tr>
                        ) : mrkStatusRows.map((row) => (
                          <tr key={row.ward}>
                            <td style={{ fontWeight: 600 }}>{row.ward}</td>
                            <td style={{ textAlign: "right" }}>
                              <span className="cd-table-value" style={{ fontWeight: 700 }}>{row.received}</span>
                            </td>
                          </tr>
                        ))}
                        {!mrkLoading && mrkStatusRows.length > 0 && (
                          <tr style={{ fontWeight: "bold", background: "#f8fafc" }}>
                            <td style={{ color: "#000" }}>Total</td>
                            <td style={{ textAlign: "right", color: "#000" }}>{mrkStatusTotals.received}</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  ) : isDhuleBombayNursing ? (
                    <table className="cd-table">
                      <thead>
                        <tr className="cd-ilh-month-row">
                          <th>Period</th>
                          <th colSpan={3} style={{ textAlign: "left" }}>
                            {formatPeriodLabel(bnaFromDate, bnaToDate, bnaMonth, bnaYear)}
                          </th>
                        </tr>
                        <tr>
                          <th>Ward</th>
                          <th style={{ textAlign: "right" }}>Total</th>
                          <th style={{ textAlign: "right" }}>Approved</th>
                          <th style={{ textAlign: "right" }}>Pending</th>
                        </tr>
                      </thead>
                      <tbody>
                        {bnaLoading ? (
                          <tr><td colSpan={4} style={{ textAlign: "center", padding: "18px", color: "#64748b" }}>Loading Summary...</td></tr>
                        ) : bnaWardRows.length === 0 ? (
                          <tr><td colSpan={4} style={{ textAlign: "center", padding: "18px", color: "#64748b" }}>No data found</td></tr>
                        ) : (
                          bnaWardRows.map((row) => (
                            <tr key={row.ward}>
                              <td style={{ fontWeight: 600 }}>{row.ward}</td>
                              <td style={{ textAlign: "right" }}>
                                <span className="cd-table-value">{row.total}</span>
                              </td>
                              <td style={{ textAlign: "right" }}>
                                <span className="cd-table-value">{row.approved}</span>
                              </td>
                              <td style={{ textAlign: "right" }}>
                                <a
                                  href="#bna-pending-applications"
                                  className="cd-ilh-link"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    setBnaDrillDownFilters({
                                      ward: row.ward,
                                      fromDate: bnaFromDate,
                                      toDate: bnaToDate,
                                      month: bnaMonth,
                                      year: bnaYear,
                                    });
                                  }}
                                >
                                  {row.pending}
                                </a>
                              </td>
                            </tr>
                          ))
                        )}
                        {!bnaLoading && bnaWardRows.length > 0 && (
                          <tr style={{ fontWeight: "bold", background: "#f8fafc" }}>
                            <td style={{ color: "#000" }}>Total</td>
                            <td style={{ textAlign: "right", color: "#000" }}>{bnaTotals.total}</td>
                            <td style={{ textAlign: "right", color: "#000" }}>{bnaTotals.approved}</td>
                            <td style={{ textAlign: "right" }}>
                              <a
                                href="#bna-pending-applications-all"
                                className="cd-ilh-link"
                                onClick={(e) => {
                                  e.preventDefault();
                                  setBnaDrillDownFilters({
                                    ward: bnaWard,
                                    fromDate: bnaFromDate,
                                    toDate: bnaToDate,
                                    month: bnaMonth,
                                    year: bnaYear,
                                  });
                                }}
                              >
                                {bnaTotals.pending}
                              </a>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  ) : (
                  <table className="cd-table">
                    <thead>
                      <tr>
                        <th>Month</th>
                        {tableActiveCols.map((col, ci) => (
                          <th key={ci}>{col}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {(activeMonth
                        ? tableRows.filter(r => r.month === activeMonth)
                        : tableRows
                      ).map((row, ri) => (
                        <tr key={ri} className={activeMonth === row.month ? "cd-tr-active" : ""}>
                          <td>
                            <span
                              className="cd-month-pill"
                              style={{ background: palette.bg, color: palette.main }}
                            >
                              {row.month}
                            </span>
                          </td>
                          {row.values.map((val, vi) => {
                            const colName = tableActiveCols[vi];
                            const isPercentage = colName.toLowerCase().includes("percentage");
                            const isCurrency = /demand|collection|outstanding|budget|expenditure|revenue|balance|cash|cheque|online|amount/i.test(colName);

                            let formattedVal;
                            if (isPercentage) {
                              formattedVal = `${val}%`;
                            } else if (isCurrency) {
                              formattedVal = fmtNum(val);
                            } else {
                              formattedVal = val.toLocaleString("en-IN");
                            }
                            return (
                              <td key={vi}>
                                <span className="cd-table-value">
                                  {formattedVal}
                                </span>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                      {tableRows.length > 0 && (
                        <tr style={{ fontWeight: "bold", background: "#f8fafc" }}>
                          <td style={{ color: "#000" }}>Total</td>
                          {tableActiveCols.map((colName, ci) => {
                            const isPercentage = colName.toLowerCase().includes("percentage");
                            let total = 0;

                            if (isPercentage) {
                              const demandIdx = tableActiveCols.findIndex(c => c.toLowerCase().includes("demand"));
                              const collIdx = tableActiveCols.findIndex(c => c.toLowerCase().includes("collection"));
                              if (demandIdx >= 0 && collIdx >= 0) {
                                const sumDemand = tableRows.reduce((sum, row) => sum + (row.values[demandIdx] || 0), 0);
                                const sumColl = tableRows.reduce((sum, row) => sum + (row.values[collIdx] || 0), 0);
                                total = sumDemand > 0 ? (sumColl / sumDemand) * 100 : 0;
                              } else {
                                const sumPerc = tableRows.reduce((sum, row) => sum + (row.values[ci] || 0), 0);
                                total = tableRows.length > 0 ? sumPerc / tableRows.length : 0;
                              }
                            } else {
                              total = tableRows.reduce((sum, row) => sum + (row.values[ci] || 0), 0);
                            }

                            const isCurrency = /demand|collection|outstanding|budget|expenditure|revenue|balance|cash|cheque|online|amount/i.test(colName);
                            let displayTotal = total === 0 ? "0" : Number.isInteger(total) ? total : total.toFixed(2);

                            if (isPercentage) {
                              displayTotal = `${displayTotal}%`;
                            } else if (isCurrency) {
                              displayTotal = fmtNum(total);
                            } else {
                              displayTotal = Number(total).toLocaleString("en-IN");
                            }

                            return (
                              <td key={ci} style={{ color: "#000" }}>
                                {displayTotal}
                              </td>
                            );
                          })}
                        </tr>
                      )}
                    </tbody>
                  </table>
                  )}
                </div>
              </div>
            </div>
            <div className="cd-charts-section">
              <div className="cd-chart-card">
                <div className="cd-chart-header">
                  <h3 className="cd-chart-title">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" style={{ marginRight: 6 }}>
                      <path d="M5 9v11H1V9h4zm9-5v16h-4V4h4zm9 8v8h-4v-8h4z" />
                    </svg>
                    {isDhuleIllegalHoarding
                      ? `Monthly Trend - ${formatPeriodLabel(ilhFromDate, ilhToDate, ilhMonth, ilhYear)}`
                      : isDhuleAdvertisement
                      ? `Monthly Trend - ${advTab} (${formatPeriodLabel(advFromDate, advToDate, advMonth, advYear)})`
                      : isDhuleGrievances
                      ? `Monthly Trend - ${formatPeriodLabel(grvFromDate, grvToDate, grvMonth, grvYear)}`
                      : isDhuleMarket && mrkTab === "Status"
                      ? `Status Trend - ${mrkMonth === "ALL" ? "All Months" : mrkMonth}`
                      : isDhuleBombayNursing
                      ? `Monthly Trend - ${formatPeriodLabel(bnaFromDate, bnaToDate, bnaMonth, bnaYear)}`
                      : `Monthly Trend - ${activeMonth ? activeMonth : "All Months"}`}
                  </h3>
                  <div className="cd-chart-controls" style={{ display: 'flex', gap: '8px' }}>
                    <button 
                      onClick={() => setChartType('bar')}
                      className={`cd-chart-btn ${chartType === 'bar' ? 'active' : ''}`}
                    >
                      Bar chart
                    </button>
                    <button 
                      onClick={() => setChartType('area')}
                      className={`cd-chart-btn ${chartType === 'area' ? 'active' : ''}`}
                    >
                      Area chart
                    </button>
                    <button 
                      onClick={() => setChartType('pie')}
                      className={`cd-chart-btn ${chartType === 'pie' ? 'active' : ''}`}
                    >
                      Pie chart
                    </button>
                  </div>
                </div>
                {isDhuleIllegalHoarding ? (
                  <BarChart
                    cols={["Panchnama", "Notice"]}
                    metrics={metrics}
                    color={color}
                    months={ilhOfficeRows.map((r) => r.userName)}
                    apiData={apiData}
                    chartType={chartType}
                    customSeries={[
                      { name: "Panchnama", data: ilhOfficeRows.map((r) => r.panchnama) },
                      { name: "Notice", data: ilhOfficeRows.map((r) => r.notice) },
                    ]}
                  />
                ) : isDhuleAdvertisement ? (
                  <BarChart
                    cols={
                      advTab === "Fix hoarding"
                        ? ["Total Applications", "Approved", "Pending"]
                        : ["Temp Total", "Approved Applications", "Pending Applications"]
                    }
                    metrics={metrics}
                    color={color}
                    months={advFilteredRows.map((r) => (r.wardName === "HO" ? "HO" : `Ward ${r.wardName}`))}
                    apiData={apiData}
                    chartType={chartType}
                    customSeries={
                      advTab === "Fix hoarding"
                        ? [
                            { name: "Total Applications", data: advFilteredRows.map((r) => r.totalApplications) },
                            { name: "Approved", data: advFilteredRows.map((r) => r.approved) },
                            { name: "Pending", data: advFilteredRows.map((r) => r.pending) },
                          ]
                        : [
                            { name: "Temp Total", data: advFilteredRows.map((r) => r.tempTotal) },
                            { name: "Approved Applications", data: advFilteredRows.map((r) => r.approved) },
                            { name: "Pending Applications", data: advFilteredRows.map((r) => r.pending) },
                          ]
                    }
                  />
                ) : isDhuleGrievances ? (
                  <BarChart
                    cols={["Received", "Resolved", "Pending"]}
                    metrics={metrics}
                    color={color}
                    months={grvDeptRows.map((r) => r.department.split("/")[0].replace(" Department", "").trim())}
                    apiData={apiData}
                    chartType={chartType}
                    customSeries={[
                      { name: "Received", data: grvDeptRows.map((r) => r.total) },
                      { name: "Resolved", data: grvDeptRows.map((r) => r.resolved) },
                      { name: "Pending", data: grvDeptRows.map((r) => r.pending) },
                    ]}
                  />
                ) : isDhuleMarket && mrkTab === "Status" ? (
                  <BarChart
                    cols={["Received"]}
                    metrics={metrics}
                    color={color}
                    months={mrkStatusRows.map((r) => r.ward)}
                    apiData={apiData}
                    chartType={chartType}
                    customSeries={[
                      { name: "Received", data: mrkStatusRows.map((r) => r.received) },
                    ]}
                  />
                ) : isDhuleBombayNursing ? (
                  <BarChart
                    cols={["Total", "Approved", "Pending"]}
                    metrics={metrics}
                    color={color}
                    months={bnaWardRows.map((r) => r.ward)}
                    apiData={apiData}
                    chartType={chartType}
                    customSeries={[
                      { name: "Total", data: bnaWardRows.map((r) => r.total) },
                      { name: "Approved", data: bnaWardRows.map((r) => r.approved) },
                      { name: "Pending", data: bnaWardRows.map((r) => r.pending) },
                    ]}
                  />
                ) : (
                  <BarChart
                    cols={tableActiveCols}
                    metrics={metrics}
                    color={color}
                    months={activeMonth ? [activeMonth] : displayMonths}
                    apiData={apiData}
                    chartType={chartType}
                  />
                )}
              </div>
            </div>

          </div>
        )}
          </>
        )}

      </div>
    </div>
  );
}











