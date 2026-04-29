import React, { useState, useEffect, useCallback, useContext, useMemo } from "react";
import styled, { keyframes } from "styled-components";
import { SidebarContext } from "../../shared/context/SidebarContext";
import api from "../../config/axiosInstance";
import { apiConfig } from "../../config/apiConfig";
import Header from "../../shared/layout/Header/Header";
import Sidebar from "../../shared/layout/Sidebar/Sidebar";
import Footer from "../../shared/layout/Footer/Footer";
import TableSkeleton from "../../shared/components/TableSkeleton/TableSkeleton";
import { Input, Empty, Select, DatePicker, Checkbox, message, Tooltip } from "antd";
import {
  FileExcelOutlined,
  SearchOutlined,
  DownOutlined,
  LeftOutlined,
  RightOutlined,
  FilterOutlined,
  CloseCircleFilled,
} from "@ant-design/icons";
import * as XLSX from "xlsx";
import dayjs from "dayjs";

const { RangePicker } = DatePicker;

const ALL_STATUSES = [
  "draft", "waiting", "manager_approved", "manager_rejected",
  "accounts_approved", "accounts_rejected", "paid",
  "approved", "POCreated", "PostedToSAP", "pending", "rejected",
];

const DATE_PRESETS = [
  { label: "1M", value: 1 },
  { label: "2M", value: 2 },
  { label: "3M", value: 3 },
  { label: "6M", value: 6 },
];

// ── Animations ────────────────────────────────────────────────────────────────
const fadeIn = keyframes`from { opacity: 0; } to { opacity: 1; }`;
const slideUp = keyframes`from { transform: translateY(40px); opacity: 0; } to { transform: translateY(0); opacity: 1; }`;
const shimmer = keyframes`0% { background-position: -200% 0; } 100% { background-position: 200% 0; }`;

// ── Layout ────────────────────────────────────────────────────────────────────

const PageWrapper = styled.div`
  margin-left: ${({ $isPinned }) => ($isPinned ? "210px" : "48px")};
  width: ${({ $isPinned }) => ($isPinned ? "calc(100% - 210px)" : "calc(100% - 48px)")};
  transition: margin-left 0.25s cubic-bezier(0.4, 0, 0.2, 1), width 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  min-height: 100vh;
  background: linear-gradient(180deg, #f0f2f8 0%, #f8f9fb 100%);
  padding: 84px 28px 28px;

  @media (max-width: 992px) {
    margin-left: 0;
    width: 100%;
    padding: 80px 16px 16px;
  }
`;

// ── Page Header ───────────────────────────────────────────────────────────────

const PageHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  flex-wrap: wrap;
  gap: 12px;
`;

const PageTitle = styled.h2`
  font-size: 22px;
  font-weight: 800;
  color: #0f172a;
  margin: 0;
  display: flex;
  align-items: center;
  gap: 12px;
  letter-spacing: -0.3px;
`;

const TitleIcon = styled.div`
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: linear-gradient(135deg, #4f46e5, #7c3aed);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  font-weight: 700;
  box-shadow: 0 2px 8px rgba(79, 70, 229, 0.3);
`;

const HeaderActions = styled.div`
  display: flex;
  gap: 8px;
  align-items: center;
`;

const ActionBtn = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 500;
  color: #475569;
  cursor: pointer;
  transition: all 0.2s;
  background: white;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);

  &:hover {
    border-color: #4f46e5;
    color: #4f46e5;
    box-shadow: 0 2px 8px rgba(79, 70, 229, 0.1);
    transform: translateY(-1px);
  }
  &:active { transform: translateY(0); }
`;

const PrimaryBtn = styled(ActionBtn)`
  background: linear-gradient(135deg, #4f46e5, #6366f1);
  color: white;
  border: none;
  box-shadow: 0 2px 8px rgba(79, 70, 229, 0.25);

  &:hover {
    color: white;
    box-shadow: 0 4px 16px rgba(79, 70, 229, 0.35);
  }
`;



// ── Stat Cards ────────────────────────────────────────────────────────────────

const StatsRow = styled.div`
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 14px;
  margin-bottom: 18px;

  @media (max-width: 1200px) { grid-template-columns: repeat(3, 1fr); }
  @media (max-width: 768px) { grid-template-columns: repeat(2, 1fr); }
  @media (max-width: 480px) { grid-template-columns: 1fr; }
`;

const StatCard = styled.div`
  background: white;
  border: 1px solid #e8ecf1;
  border-radius: 12px;
  padding: 18px 20px;
  position: relative;
  overflow: hidden;
  transition: all 0.2s;

  &:hover {
    border-color: ${({ $accent }) => $accent || "#e8ecf1"};
    box-shadow: 0 4px 16px ${({ $accent }) => $accent ? `${$accent}18` : "rgba(0,0,0,0.04)"};
    transform: translateY(-1px);
  }

  &::before {
    content: "";
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 3px;
    background: ${({ $accent }) => $accent || "#e8ecf1"};
    border-radius: 12px 12px 0 0;
    opacity: 0;
    transition: opacity 0.2s;
  }
  &:hover::before { opacity: 1; }

  .stat-label {
    font-size: 11px;
    font-weight: 600;
    color: #94a3b8;
    text-transform: uppercase;
    letter-spacing: 0.6px;
    margin-bottom: 6px;
  }
  .stat-value {
    font-size: 22px;
    font-weight: 800;
    color: ${({ $accent }) => $accent || "#0f172a"};
    letter-spacing: -0.5px;
  }
  .stat-sub {
    font-size: 11px;
    color: #94a3b8;
    margin-top: 4px;
  }
`;

// ── Filter Bar ────────────────────────────────────────────────────────────────

const FiltersBar = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 16px;
  background: white;
  border: 1px solid #e8ecf1;
  border-radius: 12px;
  margin-bottom: 0;
  flex-wrap: wrap;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);

  .filter-group {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .divider {
    width: 1px;
    height: 28px;
    background: #e8ecf1;
    margin: 0 2px;
  }
`;

const SourceTab = styled.button`
  padding: 5px 14px;
  border-radius: 6px;
  border: 1px solid ${({ $active }) => $active ? "#4f46e5" : "transparent"};
  background: ${({ $active }) => $active ? "#eef2ff" : "transparent"};
  color: ${({ $active }) => $active ? "#4f46e5" : "#64748b"};
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;

  &:hover { color: #4f46e5; background: #f8fafc; }
`;

const DateChip = styled.button`
  padding: 4px 10px;
  border-radius: 6px;
  border: 1px solid ${({ $active }) => $active ? "#4f46e5" : "#e2e8f0"};
  background: ${({ $active }) => $active ? "#eef2ff" : "white"};
  color: ${({ $active }) => $active ? "#4f46e5" : "#64748b"};
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;

  &:hover { border-color: #4f46e5; color: #4f46e5; }
`;

const ActiveFiltersBar = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 0;
  flex-wrap: wrap;
  font-size: 12px;
  color: #64748b;
`;

const FilterTag = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 10px;
  border-radius: 6px;
  background: #eef2ff;
  color: #4f46e5;
  font-size: 11px;
  font-weight: 500;

  .remove {
    cursor: pointer;
    opacity: 0.6;
    transition: opacity 0.15s;
    &:hover { opacity: 1; }
  }
`;

// ── Table ─────────────────────────────────────────────────────────────────────

const TableCard = styled.div`
  background: white;
  border: 1px solid #e8ecf1;
  border-radius: 12px;
  overflow: hidden;
  margin-top: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);

  table {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
  }

  thead th {
    background: #f8fafc;
    border-bottom: 1px solid #e8ecf1;
    padding: 11px 14px;
    font-size: 11px;
    font-weight: 700;
    color: #64748b;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    text-align: left;
    white-space: nowrap;
    position: sticky;
    top: 0;
    z-index: 5;
    user-select: none;

    &.sortable {
      cursor: pointer;
      transition: all 0.15s;
      &:hover { color: #0f172a; background: #f1f5f9; }
    }
    &.sortable.asc::after { content: " \\2191"; color: #4f46e5; font-weight: 800; }
    &.sortable.desc::after { content: " \\2193"; color: #4f46e5; font-weight: 800; }
  }

  tbody tr {
    border-bottom: 1px solid #f1f5f9;
    transition: all 0.1s;
    &:hover { background: #f8faff; }
    &:last-child { border-bottom: none; }
  }

  tbody td {
    padding: 10px 14px;
    font-size: 13px;
    color: #334155;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    vertical-align: middle;
  }
`;

const SourceBadge = styled.span`
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.3px;
  text-transform: uppercase;
  background: ${({ $type }) => $type === "TADA" ? "#eef2ff" : "#ecfdf5"};
  color: ${({ $type }) => $type === "TADA" ? "#4f46e5" : "#059669"};
  border: 1px solid ${({ $type }) => $type === "TADA" ? "#c7d2fe" : "#a7f3d0"};
`;

const StatusPill = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  font-weight: 600;
  padding: 3px 10px;
  border-radius: 20px;
  background: ${({ $bg }) => $bg || "#f1f5f9"};
  color: ${({ $color }) => $color || "#64748b"};
`;

const AmountCell = styled.span`
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: #0f172a;
  font-size: 13px;
`;

const IdCell = styled.span`
  font-weight: 600;
  color: #4f46e5;
  font-size: 12px;
  cursor: default;
`;

const AgeBadge = styled.span`
  font-size: 11px;
  font-weight: 600;
  padding: 2px 6px;
  border-radius: 4px;
  background: ${({ $level }) =>
    $level === "new" ? "#ecfdf5" :
    $level === "week" ? "#eff6ff" :
    $level === "month" ? "#fffbeb" : "#fef2f2"};
  color: ${({ $level }) =>
    $level === "new" ? "#059669" :
    $level === "week" ? "#2563eb" :
    $level === "month" ? "#d97706" : "#dc2626"};
`;

// ── Pagination ────────────────────────────────────────────────────────────────

const PaginationBar = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  border-top: 1px solid #f1f5f9;
  font-size: 13px;
  color: #64748b;

  .page-info {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .selected-badge {
    background: #eef2ff;
    color: #4f46e5;
    font-weight: 600;
    padding: 2px 8px;
    border-radius: 4px;
    font-size: 12px;
  }
  .page-controls {
    display: flex;
    align-items: center;
    gap: 4px;
  }
  button {
    width: 32px;
    height: 32px;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    background: white;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #475569;
    font-size: 12px;
    font-weight: 500;
    transition: all 0.15s;

    &:hover:not(:disabled) { border-color: #4f46e5; color: #4f46e5; background: #f8faff; }
    &:disabled { opacity: 0.35; cursor: default; }
    &.active { background: #4f46e5; color: white; border-color: #4f46e5; font-weight: 700; }
  }
`;

// ── Export Modal ──────────────────────────────────────────────────────────────

const ModalOverlay = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.5);
  backdrop-filter: blur(6px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 3000;
  padding: 24px 16px;
  overflow-y: auto;
  animation: ${fadeIn} 0.2s ease;
`;

const ModalCard = styled.div`
  background: white;
  border-radius: 20px;
  width: 440px;
  max-width: 92vw;
  max-height: calc(100vh - 48px);
  display: flex;
  flex-direction: column;
  box-shadow: 0 25px 60px rgba(0, 0, 0, 0.2), 0 0 0 1px rgba(0,0,0,0.05);
  overflow: hidden;
  margin: auto;
  animation: ${slideUp} 0.3s cubic-bezier(0.16, 1, 0.3, 1);
`;

const ModalHeader = styled.div`
  background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
  padding: 28px 28px 24px;
  color: white;
  position: relative;
  flex-shrink: 0;

  h3 { font-size: 18px; font-weight: 700; margin: 0 0 4px; }
  p { font-size: 13px; opacity: 0.8; margin: 0; }
  .close-btn {
    position: absolute; top: 16px; right: 16px;
    width: 30px; height: 30px; border-radius: 50%;
    background: rgba(255,255,255,0.15); border: none;
    color: white; font-size: 16px; cursor: pointer;
    display: flex; align-items: center; justify-content: center;
    transition: background 0.15s;
    &:hover { background: rgba(255,255,255,0.3); }
  }
`;

const ModalBody = styled.div`
  padding: 24px 28px 20px;
  overflow-y: auto;
  flex: 1;
`;

const SectionLabel = styled.div`
  font-size: 11px; font-weight: 700; color: #94a3b8;
  text-transform: uppercase; letter-spacing: 0.6px; margin-bottom: 10px;
`;

const PeriodGrid = styled.div`
  display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 20px;
`;

const PeriodChip = styled.button`
  padding: 10px 0; border-radius: 10px;
  border: 1.5px solid ${({ $active }) => $active ? "#4f46e5" : "#e8ecf1"};
  background: ${({ $active }) => $active ? "#eef2ff" : "white"};
  color: ${({ $active }) => $active ? "#4f46e5" : "#475569"};
  font-size: 13px; font-weight: 600; cursor: pointer; transition: all 0.15s;
  &:hover { border-color: #4f46e5; background: #f8f7ff; }
  .sub { display: block; font-size: 10px; font-weight: 400; color: #94a3b8; margin-top: 2px; }
`;

const CustomDateRow = styled.div`
  display: flex; gap: 8px; align-items: center; margin-bottom: 20px;
  .date-input {
    flex: 1; padding: 10px 12px; border: 1.5px solid #e8ecf1; border-radius: 10px;
    font-size: 13px; color: #374151; outline: none; transition: border-color 0.15s; background: #fafbfc;
    &:focus { border-color: #4f46e5; background: white; }
  }
  .date-separator { font-size: 12px; color: #94a3b8; font-weight: 500; }
`;

const StatusFilterRow = styled.div`
  display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 20px;
`;

const StatusChip = styled.button`
  padding: 6px 14px; border-radius: 20px;
  border: 1.5px solid ${({ $active }) => $active ? "#4f46e5" : "#e8ecf1"};
  background: ${({ $active }) => $active ? "#eef2ff" : "white"};
  color: ${({ $active }) => $active ? "#4f46e5" : "#64748b"};
  font-size: 12px; font-weight: 500; cursor: pointer; transition: all 0.15s;
  &:hover { border-color: #c7d2fe; background: #f8f7ff; }
`;

const SourceRow = styled.div`
  display: flex; gap: 8px; margin-bottom: 24px;
`;

const SourceChip = styled.button`
  flex: 1; padding: 10px 0; border-radius: 10px;
  border: 1.5px solid ${({ $active }) => $active ? "#4f46e5" : "#e8ecf1"};
  background: ${({ $active }) => $active ? "#eef2ff" : "white"};
  color: ${({ $active }) => $active ? "#4f46e5" : "#475569"};
  font-size: 13px; font-weight: 600; cursor: pointer; transition: all 0.15s;
  &:hover { border-color: #4f46e5; background: #f8f7ff; }
`;

const PreviewBar = styled.div`
  background: linear-gradient(135deg, #f8fafc, #f1f5f9);
  border: 1px solid #e2e8f0; border-radius: 12px;
  padding: 16px 20px; margin-bottom: 20px;
  display: flex; justify-content: space-between; align-items: center;
  .preview-label { font-size: 12px; color: #94a3b8; }
  .preview-value { font-size: 18px; font-weight: 800; color: #0f172a; letter-spacing: -0.3px; }
  .preview-amount { text-align: right; }
`;

const DownloadBtn = styled.button`
  width: 100%; padding: 14px; border: none; border-radius: 12px;
  background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
  color: white; font-size: 15px; font-weight: 600; cursor: pointer;
  transition: all 0.2s; display: flex; align-items: center; justify-content: center; gap: 8px;
  box-shadow: 0 2px 8px rgba(79, 70, 229, 0.25);
  &:hover { transform: translateY(-1px); box-shadow: 0 6px 20px rgba(79, 70, 229, 0.35); }
  &:active { transform: translateY(0); }
  &:disabled { opacity: 0.5; cursor: default; transform: none; box-shadow: none; }
`;

const ModalFooter = styled.div`
  padding: 0 28px 24px; flex-shrink: 0;
`;

const EXPORT_STATUSES = ["All", "paid", "accounts_approved", "manager_approved", "waiting", "pending", "rejected"];
const EXPORT_PERIODS = [
  { label: "Today", sub: "Current day", months: 0 },
  { label: "1 Week", sub: "Last 7 days", months: 0.25 },
  { label: "1 Month", sub: "Last 30 days", months: 1 },
  { label: "2 Months", sub: "Last 60 days", months: 2 },
  { label: "3 Months", sub: "Last 90 days", months: 3 },
  { label: "6 Months", sub: "Last 180 days", months: 6 },
];

// ── Status styling map ────────────────────────────────────────────────────────
const STATUS_STYLES = {
  paid:               { bg: "#ecfdf5", color: "#059669" },
  draft:              { bg: "#fefce8", color: "#ca8a04" },
  waiting:            { bg: "#fffbeb", color: "#d97706" },
  pending:            { bg: "#fffbeb", color: "#d97706" },
  manager_approved:   { bg: "#eff6ff", color: "#2563eb" },
  accounts_approved:  { bg: "#f0fdfa", color: "#0d9488" },
  approved:           { bg: "#eff6ff", color: "#2563eb" },
  manager_rejected:   { bg: "#fef2f2", color: "#dc2626" },
  accounts_rejected:  { bg: "#fef2f2", color: "#dc2626" },
  rejected:           { bg: "#fef2f2", color: "#dc2626" },
  POCreated:          { bg: "#ecfeff", color: "#0891b2" },
  PostedToSAP:        { bg: "#eef2ff", color: "#4f46e5" },
};
const defaultStatus = { bg: "#f1f5f9", color: "#64748b" };

// ── Export Modal ──────────────────────────────────────────────────────────────

const ExportModal = ({ open, onClose, allData }) => {
  const [dateFilterEnabled, setDateFilterEnabled] = useState(false);
  const [period, setPeriod] = useState(1);
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [isCustom, setIsCustom] = useState(false);
  const [exportStatus, setExportStatus] = useState("All");
  const [exportSource, setExportSource] = useState("All");

  useEffect(() => {
    if (open) { setDateFilterEnabled(false); setPeriod(1); setCustomFrom(""); setCustomTo(""); setIsCustom(false); setExportStatus("All"); setExportSource("All"); }
  }, [open]);

  if (!open) return null;

  const getFilteredData = () => {
    let data = allData.filter((item) => {
      if (exportSource !== "All" && item.source !== exportSource) return false;
      if (exportStatus !== "All" && item.status !== exportStatus) return false;
      return true;
    });

    if (dateFilterEnabled) {
      let from, to;
      if (isCustom) {
        from = customFrom ? dayjs(customFrom).startOf("day") : dayjs(0);
        to = customTo ? dayjs(customTo).endOf("day") : dayjs().endOf("day");
        if (from.isAfter(to)) { [from, to] = [to, from]; }
      } else if (period === 0) {
        from = dayjs().startOf("day"); to = dayjs().endOf("day");
      } else if (period < 1) {
        from = dayjs().subtract(7, "day").startOf("day"); to = dayjs().endOf("day");
      } else {
        from = dayjs().subtract(period, "month").startOf("day"); to = dayjs().endOf("day");
      }
      data = data.filter((item) => {
        const d = dayjs(item.date);
        return d.isValid() && !d.isBefore(from) && !d.isAfter(to);
      });
    }

    return data;
  };

  const previewData = getFilteredData();
  const previewAmount = previewData.reduce((s, d) => s + d.amount, 0);

  const handleDownload = () => {
    if (!previewData.length) { message.warning("No records match the selected filters"); return; }
    const rows = previewData.map((d) => ({
      Source: d.source, ID: d.id, Category: d.category, Description: d.description,
      "Technician / Vendor": d.party, Amount: d.amount, Status: d.status,
      "Created At": d.date ? dayjs(d.date).format("DD MMM YYYY") : "-", "GL Code": d.glCode, "SAP Doc": d.sapDoc,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    ws["!cols"] = Object.keys(rows[0]).map((k) => ({ wch: Math.max(k.length, ...rows.map((r) => String(r[k] || "").length)) + 2 }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Expenses");
    const today = dayjs().format("DDMMYYYY");
    let fileName;
    if (!dateFilterEnabled) {
      fileName = `Expenses_All_${today}.xlsx`;
    } else if (isCustom) {
      const fromStr = customFrom ? dayjs(customFrom).format("DDMMYY") : "start";
      const toStr = customTo ? dayjs(customTo).format("DDMMYY") : today;
      fileName = `Expenses_${fromStr}_to_${toStr}.xlsx`;
    } else if (period === 0) {
      fileName = `Expenses_Today_${today}.xlsx`;
    } else if (period < 1) {
      fileName = `Expenses_Last7Days_${today}.xlsx`;
    } else {
      fileName = `Expenses_Last${period}M_${today}.xlsx`;
    }
    XLSX.writeFile(wb, fileName);
    message.success(`Downloaded ${previewData.length} records`);
    onClose();
  };

  const getDateLabel = () => {
    if (isCustom) {
      const fromLabel = customFrom ? dayjs(customFrom).format("DD MMM") : "Start";
      const toLabel = customTo ? dayjs(customTo).format("DD MMM YYYY") : dayjs().format("DD MMM YYYY");
      return `${fromLabel} \u2013 ${toLabel}`;
    }
    if (period === 0) return `Today \u2013 ${dayjs().format("DD MMM YYYY")}`;
    if (period < 1) return `${dayjs().subtract(7, "day").format("DD MMM")} \u2013 ${dayjs().format("DD MMM YYYY")}`;
    return `${dayjs().subtract(period, "month").format("DD MMM")} \u2013 ${dayjs().format("DD MMM YYYY")}`;
  };

  return (
    <ModalOverlay onClick={onClose}>
      <ModalCard onClick={(e) => e.stopPropagation()}>
        <ModalHeader>
          <h3>Download Statement</h3>
          <p>Export expense records to Excel</p>
          <button className="close-btn" onClick={onClose}>&times;</button>
        </ModalHeader>
        <ModalBody>
          {/* Date Filter Toggle */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: dateFilterEnabled ? 12 : 20 }}>
            <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 13, fontWeight: 600, color: "#475569" }}>
              <input
                type="checkbox"
                checked={dateFilterEnabled}
                onChange={(e) => setDateFilterEnabled(e.target.checked)}
                style={{ width: 16, height: 16, accentColor: "#4f46e5", cursor: "pointer" }}
              />
              Filter by Date Range
            </label>
            {!dateFilterEnabled
              ? <span style={{ fontSize: 11, color: "#94a3b8" }}>All dates included</span>
              : <span style={{ fontSize: 11, color: "#94a3b8" }}>Based on created date</span>
            }
          </div>

          {dateFilterEnabled && (
            <>
              <SectionLabel>Select Period</SectionLabel>
              <PeriodGrid>
                {EXPORT_PERIODS.map((p) => (
                  <PeriodChip key={p.months} $active={!isCustom && period === p.months} onClick={() => { setPeriod(p.months); setIsCustom(false); }}>
                    {p.label}<span className="sub">{p.sub}</span>
                  </PeriodChip>
                ))}
              </PeriodGrid>
              <SectionLabel>Or Custom Date Range</SectionLabel>
              <CustomDateRow>
                <input type="date" className="date-input" value={customFrom} onChange={(e) => { setCustomFrom(e.target.value); setIsCustom(true); }} />
                <span className="date-separator">to</span>
                <input type="date" className="date-input" value={customTo} onChange={(e) => { setCustomTo(e.target.value); setIsCustom(true); }} />
              </CustomDateRow>
            </>
          )}
          <SectionLabel>Source</SectionLabel>
          <SourceRow>
            {["All", "TADA", "Production"].map((s) => (
              <SourceChip key={s} $active={exportSource === s} onClick={() => setExportSource(s)}>{s}</SourceChip>
            ))}
          </SourceRow>
          <SectionLabel>Status</SectionLabel>
          <StatusFilterRow>
            {EXPORT_STATUSES.map((s) => (
              <StatusChip key={s} $active={exportStatus === s} onClick={() => setExportStatus(s)}>
                {s === "All" ? "All Statuses" : s.replace(/_/g, " ")}
              </StatusChip>
            ))}
          </StatusFilterRow>
          <PreviewBar>
            <div>
              <div className="preview-label">{dateFilterEnabled ? getDateLabel() : "All dates"}</div>
              <div className="preview-value">{previewData.length} records</div>
            </div>
            <div className="preview-amount">
              <div className="preview-label">Total Amount</div>
              <div className="preview-value">{`\u20B9${previewAmount.toLocaleString("en-IN")}`}</div>
            </div>
          </PreviewBar>
        </ModalBody>
        <ModalFooter>
          <DownloadBtn onClick={handleDownload} disabled={previewData.length === 0}>
            <FileExcelOutlined /> Download Excel {previewData.length > 0 && `(${previewData.length})`}
          </DownloadBtn>
        </ModalFooter>
      </ModalCard>
    </ModalOverlay>
  );
};

// ── Normalize ─────────────────────────────────────────────────────────────────
const normalizeTada = (c) => ({
  _key: `T-${c.TadaID || c.tada_claim_id || c.id}`,
  source: "TADA",
  id: c.TadaID || c.tada_claim_id || c.id,
  category: c.StationType === "outStation" ? "Out Station" : c.StationType === "inStation" ? "In Station" : c.StationType || "-",
  description: c.Remarks || c.remarks || "-",
  party: c.TechnicianName || c.technician_name || "-",
  amount: parseFloat(c.TotalAmount || c.value || 0),
  status: c.ClaimStatus || c.claim_status || "-",
  date: c.CreatedAt || c.created_date || c.VisitDate || c.visit_date,
  glCode: c.GLCode || c.gl_code || "-",
  sapDoc: c.SAPDocNumber || c.sap_doc_number || "-",
});

const normalizeProduction = (e) => ({
  _key: `P-${e.id}`,
  source: "Production",
  id: e.id,
  category: e.category || "-",
  description: e.bill_description || "-",
  party: e.vendor || "-",
  amount: parseFloat(e.amount || 0),
  status: e.status || "-",
  date: e.created_at || e.bill_date,
  glCode: e.gl_code || "-",
  sapDoc: e.sap_doc_number || e.sapDocNumber || "-",
});

// ── Component ─────────────────────────────────────────────────────────────────
const GlobalExpenses = () => {
  const { isPinned } = useContext(SidebarContext);

  const [allData, setAllData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [sourceFilter, setSourceFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState([]);
  const [dateRange, setDateRange] = useState([null, null]);
  const [sortConfig, setSortConfig] = useState({ key: "date", direction: "desc" });
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const itemsPerPage = 25;

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [tadaRes, prodRes] = await Promise.all([
        api.get(apiConfig.endpoints.getTadaClaims).catch(() => ({ data: [] })),
        api.get(apiConfig.endpoints.getProductionExpenses, { params: { limit: 500 } }).catch(() => ({ data: { data: [] } })),
      ]);
      const tada = (Array.isArray(tadaRes.data) ? tadaRes.data : []).map(normalizeTada);
      const prod = (Array.isArray(prodRes.data?.data) ? prodRes.data.data : Array.isArray(prodRes.data) ? prodRes.data : []).map(normalizeProduction);
      setAllData([...tada, ...prod]);
      setSelectedIds(new Set());
      setCurrentPage(1);
    } catch (err) {
      console.error("Failed to fetch:", err);
      message.error("Failed to fetch data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // ── Filter ──
  const filteredData = useMemo(() => allData.filter((item) => {
    if (sourceFilter !== "All" && item.source !== sourceFilter) return false;
    if (statusFilter.length > 0 && !statusFilter.includes(item.status)) return false;
    if (dateRange[0] && dateRange[1]) {
      const d = dayjs(item.date);
      if (!d.isValid() || d.isBefore(dateRange[0], "day") || d.isAfter(dateRange[1], "day")) return false;
    }
    if (searchText) {
      const s = searchText.toLowerCase();
      return [item.id, item.party, item.category, item.description, item.status, item.glCode, item.sapDoc]
        .filter(Boolean).some((v) => String(v).toLowerCase().includes(s));
    }
    return true;
  }), [allData, sourceFilter, statusFilter, dateRange, searchText]);

  // ── Sort ──
  const getDaysAgo = (d) => {
    if (!d) return null;
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const then = new Date(d); then.setHours(0, 0, 0, 0);
    return Math.round((today - then) / 864e5);
  };
  const handleSort = (key) => setSortConfig((p) => ({ key, direction: p.key === key && p.direction === "asc" ? "desc" : "asc" }));
  const sc = (key) => sortConfig.key !== key ? "sortable" : `sortable ${sortConfig.direction}`;

  const sortedData = useMemo(() => [...filteredData].sort((a, b) => {
    if (!sortConfig.key) return 0;
    const k = sortConfig.key;
    let av, bv;
    if (k === "age") { av = getDaysAgo(a.date) ?? 9999; bv = getDaysAgo(b.date) ?? 9999; }
    else if (k === "date") { av = a.date ? new Date(a.date).getTime() : 0; bv = b.date ? new Date(b.date).getTime() : 0; }
    else if (k === "amount") { av = a.amount; bv = b.amount; }
    else if (k === "id") { av = parseInt(a.id) || 0; bv = parseInt(b.id) || 0; }
    else { av = String(a[k] ?? "").toLowerCase(); bv = String(b[k] ?? "").toLowerCase(); }
    if (av < bv) return sortConfig.direction === "asc" ? -1 : 1;
    if (av > bv) return sortConfig.direction === "asc" ? 1 : -1;
    return 0;
  }), [filteredData, sortConfig]);

  // ── Paginate ──
  const totalPages = Math.ceil(sortedData.length / itemsPerPage);
  const pageData = sortedData.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  // ── Select ──
  const toggleSelect = (k) => setSelectedIds((p) => { const n = new Set(p); n.has(k) ? n.delete(k) : n.add(k); return n; });
  const toggleAll = () => selectedIds.size === sortedData.length ? setSelectedIds(new Set()) : setSelectedIds(new Set(sortedData.map((d) => d._key)));
  const hasSelection = selectedIds.size > 0;

  // ── Stats ──
  const totalAmt = filteredData.reduce((s, d) => s + d.amount, 0);
  const paidAmt = filteredData.filter((d) => d.status === "paid").reduce((s, d) => s + d.amount, 0);
  const pendingAmt = totalAmt - paidAmt;
  const tadaCount = filteredData.filter((d) => d.source === "TADA").length;
  const prodCount = filteredData.filter((d) => d.source === "Production").length;

  // ── Active filter count ──
  const activeFilterCount = [sourceFilter !== "All", statusFilter.length > 0, dateRange[0] && dateRange[1], searchText].filter(Boolean).length;

  const COLS = [
    { key: "source", label: "Source", w: "80px" },
    { key: "id", label: "ID", w: "65px" },
    { key: "category", label: "Category", w: "110px" },
    { key: "description", label: "Description", w: "1fr" },
    { key: "party", label: "Tech / Vendor", w: "140px" },
    { key: "amount", label: "Amount", w: "110px" },
    { key: "status", label: "Status", w: "130px" },
    { key: "date", label: "Created At", w: "95px" },
    { key: "age", label: "Age", w: "60px" },
  ];

  const getAgeLevel = (days) => days === null ? null : days === 0 ? "new" : days <= 7 ? "week" : days <= 30 ? "month" : "old";
  const getAgeLabel = (days) => days === null ? "-" : days === 0 ? "Today" : `${days}d`;

  return (
    <>
      <Header />
      <Sidebar />
      <PageWrapper $isPinned={isPinned}>

        {/* ── Page Header ── */}
        <PageHeader>
          <PageTitle>
            <TitleIcon>$</TitleIcon>
            <div>
              <div>Global Expenses</div>
              {filteredData.length > 0 && (
                <div style={{ fontSize: 12, fontWeight: 500, color: "#94a3b8", marginTop: 1 }}>
                  {filteredData.length} records {hasSelection && <span style={{ color: "#4f46e5" }}>&middot; {selectedIds.size} selected</span>}
                </div>
              )}
            </div>
          </PageTitle>
          <HeaderActions>
            <PrimaryBtn onClick={() => setExportModalOpen(true)}>
              <FileExcelOutlined /> Export
            </PrimaryBtn>
            <PrimaryBtn onClick={fetchData}>
              Refresh
            </PrimaryBtn>
          </HeaderActions>
        </PageHeader>

        {/* ── Stat Cards ── */}
        <StatsRow>
          <StatCard $accent="#4f46e5">
            <div className="stat-label">Total Records</div>
            <div className="stat-value">{filteredData.length}</div>
            <div className="stat-sub">TADA {tadaCount} &middot; Prod {prodCount}</div>
          </StatCard>
          <StatCard $accent="#6366f1">
            <div className="stat-label">Total Amount</div>
            <div className="stat-value">{`\u20B9${totalAmt.toLocaleString("en-IN")}`}</div>
          </StatCard>
          <StatCard $accent="#10b981">
            <div className="stat-label">Paid</div>
            <div className="stat-value">{`\u20B9${paidAmt.toLocaleString("en-IN")}`}</div>
          </StatCard>
          <StatCard $accent="#f59e0b">
            <div className="stat-label">Pending</div>
            <div className="stat-value">{`\u20B9${pendingAmt.toLocaleString("en-IN")}`}</div>
          </StatCard>
          <StatCard $accent="#3b82f6">
            <div className="stat-label">TADA Claims</div>
            <div className="stat-value">{tadaCount}</div>
            <div className="stat-sub">{prodCount} production</div>
          </StatCard>
        </StatsRow>

        {/* ── Filters ── */}
        <FiltersBar>
          <div className="filter-group">
            {["All", "TADA", "Production"].map((s) => (
              <SourceTab key={s} $active={sourceFilter === s} onClick={() => { setSourceFilter(s); setCurrentPage(1); }}>
                {s}
              </SourceTab>
            ))}
          </div>
          <div className="divider" />
          <Select
            mode="multiple"
            placeholder="Status"
            value={statusFilter}
            onChange={(v) => { setStatusFilter(v); setCurrentPage(1); }}
            style={{ minWidth: 140 }}
            size="small"
            maxTagCount={1}
            allowClear
            options={ALL_STATUSES.map((s) => ({ value: s, label: s.replace(/_/g, " ") }))}
          />
          <div className="divider" />
          <div className="filter-group">
            {DATE_PRESETS.map((p) => (
              <DateChip
                key={p.value}
                $active={dateRange[0] && dayjs().subtract(p.value, "month").isSame(dateRange[0], "day")}
                onClick={() => { setDateRange([dayjs().subtract(p.value, "month"), dayjs()]); setCurrentPage(1); }}
              >
                {p.label}
              </DateChip>
            ))}
            <RangePicker
              size="small"
              value={dateRange}
              onChange={(d) => { setDateRange(d || [null, null]); setCurrentPage(1); }}
              style={{ width: 210 }}
              allowClear
            />
          </div>
          <div className="divider" />
          <Input
            placeholder="Search..."
            value={searchText}
            onChange={(e) => { setSearchText(e.target.value); setCurrentPage(1); }}
            allowClear
            prefix={<SearchOutlined style={{ opacity: 0.4 }} />}
            style={{ width: 180 }}
            size="small"
          />
          {activeFilterCount > 0 && (
            <>
              <div className="divider" />
              <ActionBtn
                style={{ padding: "4px 10px", fontSize: 11 }}
                onClick={() => { setSourceFilter("All"); setStatusFilter([]); setDateRange([null, null]); setSearchText(""); setCurrentPage(1); }}
              >
                Clear all ({activeFilterCount})
              </ActionBtn>
            </>
          )}
        </FiltersBar>

        {/* ── Active Filters ── */}
        {activeFilterCount > 0 && (
          <ActiveFiltersBar>
            <FilterOutlined style={{ fontSize: 12, opacity: 0.5 }} />
            {sourceFilter !== "All" && (
              <FilterTag>Source: {sourceFilter} <CloseCircleFilled className="remove" onClick={() => setSourceFilter("All")} /></FilterTag>
            )}
            {statusFilter.map((s) => (
              <FilterTag key={s}>{s.replace(/_/g, " ")} <CloseCircleFilled className="remove" onClick={() => setStatusFilter(statusFilter.filter((x) => x !== s))} /></FilterTag>
            ))}
            {dateRange[0] && dateRange[1] && (
              <FilterTag>{dayjs(dateRange[0]).format("DD MMM")} - {dayjs(dateRange[1]).format("DD MMM")} <CloseCircleFilled className="remove" onClick={() => setDateRange([null, null])} /></FilterTag>
            )}
            {searchText && (
              <FilterTag>"{searchText}" <CloseCircleFilled className="remove" onClick={() => setSearchText("")} /></FilterTag>
            )}
          </ActiveFiltersBar>
        )}

        {/* ── Table ── */}
        {loading ? (
          <TableCard><TableSkeleton columns={9} rows={10} /></TableCard>
        ) : sortedData.length === 0 ? (
          <TableCard><div style={{ padding: 80 }}><Empty description="No expenses match your filters" /></div></TableCard>
        ) : (
          <TableCard>
            <div style={{ overflowX: "auto" }}>
              <table>
                <thead>
                  <tr>
                    <th style={{ width: 40, textAlign: "center", padding: "11px 8px" }}>
                      <Checkbox
                        checked={sortedData.length > 0 && selectedIds.size === sortedData.length}
                        indeterminate={hasSelection && selectedIds.size < sortedData.length}
                        onChange={toggleAll}
                      />
                    </th>
                    {COLS.map((col) => (
                      <th key={col.key} className={sc(col.key)} onClick={() => handleSort(col.key)} style={{ width: col.w === "1fr" ? undefined : col.w }}>
                        {col.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {pageData.map((item) => {
                    const sel = selectedIds.has(item._key);
                    const days = getDaysAgo(item.date);
                    const ageLevel = getAgeLevel(days);
                    const st = STATUS_STYLES[item.status] || defaultStatus;
                    return (
                      <tr key={item._key} style={{ background: sel ? "#f8faff" : undefined }}>
                        <td style={{ textAlign: "center", padding: "10px 8px" }}>
                          <Checkbox checked={sel} onChange={() => toggleSelect(item._key)} />
                        </td>
                        <td><SourceBadge $type={item.source}>{item.source}</SourceBadge></td>
                        <td><IdCell>{item.id}</IdCell></td>
                        <td style={{ fontSize: 12, color: "#475569" }}>{item.category}</td>
                        <td style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
                          <Tooltip title={item.description}><span style={{ color: "#64748b", fontSize: 12 }}>{item.description}</span></Tooltip>
                        </td>
                        <td style={{ fontWeight: 500, color: "#334155" }}>{item.party}</td>
                        <td><AmountCell>{`\u20B9${item.amount.toLocaleString("en-IN")}`}</AmountCell></td>
                        <td>
                          <StatusPill $bg={st.bg} $color={st.color}>
                            <span style={{ width: 6, height: 6, borderRadius: "50%", background: st.color, flexShrink: 0 }} />
                            {item.status.replace(/_/g, " ")}
                          </StatusPill>
                        </td>
                        <td style={{ color: "#64748b", fontSize: 12 }}>{item.date ? dayjs(item.date).format("DD MMM YY") : "-"}</td>
                        <td>
                          {ageLevel ? <AgeBadge $level={ageLevel}>{getAgeLabel(days)}</AgeBadge> : <span style={{ color: "#cbd5e1" }}>-</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <PaginationBar>
              <div className="page-info">
                <span>
                  Showing {(currentPage - 1) * itemsPerPage + 1}–{Math.min(currentPage * itemsPerPage, sortedData.length)} of {sortedData.length}
                </span>
                {hasSelection && <span className="selected-badge">{selectedIds.size} selected</span>}
              </div>
              <div className="page-controls">
                <button disabled={currentPage === 1} onClick={() => setCurrentPage((p) => p - 1)}><LeftOutlined style={{ fontSize: 11 }} /></button>
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                  const start = Math.max(1, Math.min(currentPage - 2, totalPages - 4));
                  const page = start + i;
                  if (page > totalPages) return null;
                  return (
                    <button
                      key={page}
                      className={page === currentPage ? "active" : ""}
                      onClick={() => setCurrentPage(page)}
                    >
                      {page}
                    </button>
                  );
                })}
                <button disabled={currentPage === totalPages || totalPages === 0} onClick={() => setCurrentPage((p) => p + 1)}><RightOutlined style={{ fontSize: 11 }} /></button>
              </div>
            </PaginationBar>
          </TableCard>
        )}
      </PageWrapper>
      <Footer theme={{}} isPinned={isPinned} />
      <ExportModal open={exportModalOpen} onClose={() => setExportModalOpen(false)} allData={allData} />
    </>
  );
};

export default GlobalExpenses;
