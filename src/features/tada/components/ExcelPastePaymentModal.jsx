import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import styled, { keyframes, css } from "styled-components";
import { FileExcelOutlined, CheckCircleOutlined, WarningOutlined, CloseOutlined, PlusOutlined, DeleteOutlined } from "@ant-design/icons";
import { message, Tooltip } from "antd";
import api from "../../../config/axiosInstance";
import { apiConfig } from "../../../config/apiConfig";
import {
  sanitizeForSAP, sanitizeWithReport, sanitizeMemo, sanitizeLineMemo,
  sanitizeRemarks, sanitizeJournalRemarks, sanitizeDecription,
  buildLineMemo, buildJournalMemo, buildPaymentRemarks, SAP_LIMITS,
} from "../../../utils/sapTextSanitizer";

// ── Animations ──
const fadeIn = keyframes`from { opacity: 0; } to { opacity: 1; }`;
const slideUp = keyframes`from { transform: translateY(30px); opacity: 0; } to { transform: translateY(0); opacity: 1; }`;

// ── Layout ──
const Overlay = styled.div`
  position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); backdrop-filter: blur(4px);
  display: flex; align-items: center; justify-content: center; z-index: 3000;
  padding: 16px; animation: ${fadeIn} 0.15s ease;
`;
const Card = styled.div`
  background: #fff; border-radius: 12px; width: 900px; max-width: 97vw;
  max-height: calc(100vh - 32px); display: flex; flex-direction: column;
  box-shadow: 0 20px 50px rgba(0,0,0,0.2); overflow: hidden;
  animation: ${slideUp} 0.25s cubic-bezier(0.16, 1, 0.3, 1);
`;
const Header = styled.div`
  background: #1e6f40; padding: 16px 20px; color: white; position: relative; flex-shrink: 0;
  display: flex; align-items: center; gap: 12px;
  h3 { font-size: 15px; font-weight: 700; margin: 0; }
  p { font-size: 11px; opacity: 0.75; margin: 2px 0 0; }
  .close { position: absolute; top: 12px; right: 12px; width: 26px; height: 26px; border-radius: 50%;
    background: rgba(255,255,255,0.15); border: none; color: white; cursor: pointer;
    display: flex; align-items: center; justify-content: center; font-size: 13px;
    &:hover { background: rgba(255,255,255,0.3); } }
`;
const Body = styled.div`padding: 0; overflow-y: auto; flex: 1; display: flex; flex-direction: column;`;
const Footer = styled.div`padding: 12px 20px 16px; flex-shrink: 0; background: #fafbfc; border-top: 1px solid #e5e7eb;`;

// ── Excel Grid ──
const COLUMNS = [
  { key: "glCode", label: "GL Account", width: 95, align: "left", mono: true },
  { key: "name", label: "Account Name", width: null, align: "left" }, // flex
  { key: "docRemarks", label: "Doc. Remarks", width: null, align: "left" }, // flex
  { key: "amount", label: "Amount", width: 100, align: "right", mono: true },
];

const GridWrap = styled.div`
  flex: 1; overflow: auto; border-bottom: 1px solid #d1d5db;
  /* Excel green selection color */
  ::selection { background: rgba(22, 163, 74, 0.15); }
`;
const Table = styled.table`
  width: 100%; border-collapse: collapse; table-layout: fixed; font-size: 13px;
`;
const Thead = styled.thead`
  position: sticky; top: 0; z-index: 2;
  background: linear-gradient(180deg, #f0f4f0 0%, #e8ece8 100%);
  th {
    padding: 0; font-weight: 700; color: #374151; font-size: 11px;
    border: 1px solid #c4c9c4; border-top: none; text-transform: uppercase; letter-spacing: 0.3px;
    &.row-num { width: 36px; background: #dfe3df; text-align: center; color: #6b7280; }
    &.status { width: 70px; text-align: center; }
    &.match { width: 60px; text-align: center; }
    &.del { width: 32px; text-align: center; background: #dfe3df; }
  }
  th > div { padding: 8px 10px; }
`;
const Tbody = styled.tbody`
  tr { &:hover { background: rgba(22,163,74,0.03); } }
  td {
    padding: 0; border: 1px solid #e0e4e0; vertical-align: middle; position: relative;
    &.row-num {
      background: #f5f7f5; text-align: center; color: #9ca3af; font-size: 10px; font-weight: 600;
      user-select: none; border-right: 2px solid #c4c9c4;
    }
    &.del { text-align: center; background: #fafbfa; }
  }
`;
const CellInput = styled.input`
  width: 100%; height: 100%; border: none; outline: none; padding: 8px 10px;
  font-size: 13px; background: transparent; color: #0f172a;
  ${({ $mono }) => $mono && css`font-family: "Consolas","SF Mono","Monaco",monospace; font-size: 12px;`}
  ${({ $align }) => $align === "right" && css`text-align: right;`}
  &:focus { background: #f0fdf4; box-shadow: inset 0 0 0 2px #16a34a; }
  &::placeholder { color: #c8cfd8; }
`;
const TotalRow = styled.tr`
  background: #f0fdf4 !important;
  td { border-top: 2px solid #86efac; font-weight: 700; padding: 8px 10px; color: #0f172a; }
`;
const StatusBadge = styled.span`
  display: inline-block; width: 8px; height: 8px; border-radius: 50%;
  ${({ $s }) =>
    $s === "matched" ? "background: #22c55e;" :
    $s === "amount-mismatch" ? "background: #eab308;" :
    $s === "unmatched" ? "background: #ef4444;" :
    "background: #d1d5db;"}
`;
const MatchTag = styled.span`
  font-size: 10px; font-weight: 700; padding: 2px 5px; border-radius: 3px;
  ${({ $s }) =>
    $s === "matched" ? "background: #dcfce7; color: #15803d;" :
    $s === "amount-mismatch" ? "background: #fef3c7; color: #a16207;" :
    $s === "unmatched" ? "background: #fee2e2; color: #b91c1c;" :
    "background: #f1f5f9; color: #94a3b8;"}
`;
const AddRowBtn = styled.button`
  display: flex; align-items: center; gap: 4px; margin: 8px 0 0 36px;
  padding: 4px 10px; border: 1px dashed #c4c9c4; border-radius: 4px;
  background: none; color: #6b7280; font-size: 11px; cursor: pointer;
  &:hover { border-color: #16a34a; color: #16a34a; background: #f0fdf4; }
`;
const DelBtn = styled.button`
  border: none; background: none; color: #d1d5db; cursor: pointer; font-size: 12px; padding: 4px;
  &:hover { color: #ef4444; }
`;
const InfoBar = styled.div`
  display: flex; gap: 12px; align-items: center; padding: 8px 20px; font-size: 11px; color: #64748b;
  background: #f9fafb; border-bottom: 1px solid #e5e7eb; flex-shrink: 0;
  .stat { display: flex; align-items: center; gap: 3px; }
  .right { margin-left: auto; }
`;
const InputRow = styled.div`
  display: flex; gap: 10px; padding: 12px 20px 0;
  .group { flex: 1; }
  label { display: block; font-size: 10px; font-weight: 700; color: #64748b; margin-bottom: 3px; text-transform: uppercase; letter-spacing: 0.3px; }
  input, select { width: 100%; padding: 8px 10px; border: 1.5px solid #e2e8f0; border-radius: 6px; font-size: 12px; outline: none; background: #fafbfc;
    &:focus { border-color: #16a34a; } }
`;
const SummaryBar = styled.div`
  display: flex; justify-content: space-between; align-items: center; padding: 10px 14px;
  background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; margin: 10px 20px 0;
  .label { font-size: 10px; color: #64748b; }
  .value { font-size: 20px; font-weight: 800; color: #0f172a; }
  .right { text-align: right; font-size: 10px; color: #64748b; }
`;
const PostBtn = styled.button`
  width: 100%; padding: 12px; border: none; border-radius: 8px;
  background: ${({ disabled }) => disabled ? "#e2e8f0" : "#16a34a"};
  color: ${({ disabled }) => disabled ? "#94a3b8" : "white"};
  font-size: 13px; font-weight: 700; cursor: ${({ disabled }) => disabled ? "default" : "pointer"};
  transition: all 0.15s; display: flex; align-items: center; justify-content: center; gap: 6px;
  &:hover:not(:disabled) { background: #15803d; }
`;

// ── Char counter ──
const CharCount = styled.span`
  position: absolute; bottom: 1px; right: 6px; font-size: 9px; font-weight: 600;
  pointer-events: none; user-select: none; line-height: 1;
  color: ${({ $pct }) => $pct > 100 ? "#dc2626" : $pct > 80 ? "#d97706" : "#94a3b8"};
`;

// ── Validation in preview ──
const ValidationBanner = styled.div`
  display: flex; gap: 14px; align-items: center; padding: 10px 14px; margin: 0 20px 10px;
  border-radius: 8px; font-size: 12px; font-weight: 600;
  background: ${({ $hasErrors }) => $hasErrors ? "#fef2f2" : "#f0fdf4"};
  border: 1px solid ${({ $hasErrors }) => $hasErrors ? "#fecaca" : "#bbf7d0"};
`;
const VBadge = styled.span`
  display: flex; align-items: center; gap: 4px;
  color: ${({ $type }) => $type === "ok" ? "#16a34a" : $type === "warn" ? "#d97706" : "#dc2626"};
`;
const CellError = styled.div`font-size: 10px; color: #dc2626; font-weight: 600; padding: 0 12px 4px;`;
const CellWarn = styled.div`font-size: 10px; color: #d97706; font-weight: 600; padding: 0 12px 4px; display: flex; align-items: center; gap: 3px;`;

// ── Diff section ──
const DiffToggle = styled.button`
  background: none; border: 1px solid #e2e8f0; border-radius: 6px; padding: 4px 10px;
  font-size: 11px; font-weight: 600; color: #64748b; cursor: pointer;
  &:hover { background: #f8fafc; border-color: #cbd5e1; }
`;
const DiffRow = styled.div`
  padding: 6px 14px; font-size: 11px; border-bottom: 1px solid #f1f5f9;
  .label { font-weight: 700; color: #374151; margin-bottom: 2px; }
  .before { color: #dc2626; text-decoration: line-through; background: #fef2f2; padding: 2px 4px; border-radius: 3px; display: inline; }
  .after { color: #16a34a; background: #f0fdf4; padding: 2px 4px; border-radius: 3px; display: inline; }
  .tags { margin-top: 3px; display: flex; gap: 4px; flex-wrap: wrap; }
`;
const ChangeTag = styled.span`
  font-size: 9px; font-weight: 700; padding: 1px 6px; border-radius: 10px;
  background: #fef3c7; color: #92400e; border: 1px solid #fde68a;
`;

const formatAmt = (v) => `\u20B9${parseFloat(v || 0).toLocaleString("en-IN")}`;
const emptyRow = () => ({ glCode: "", name: "", docRemarks: "", amount: "", _tadaId: null });

/**
 * mode: "payment" (default) — Bulk vendor payment (accounts_approved → paid)
 *       "journal" — Bulk journal approval (manager_approved → accounts_approved)
 */
const ExcelPastePaymentModal = ({ open, onClose, tadaRecords = [], bankAccounts = [], onSuccess, mode = "payment", userName = "", employeeId = "" }) => {
  const isJournal = mode === "journal";
  const [rows, setRows] = useState([emptyRow(), emptyRow(), emptyRow(), emptyRow(), emptyRow()]);
  const [selectedBank, setSelectedBank] = useState("");
  const [utrNumber, setUtrNumber] = useState("");
  const [docDate, setDocDate] = useState(new Date().toISOString().split("T")[0]);
  const [docLevelRemarks, setDocLevelRemarks] = useState("");
  const [journalRemarks, setJournalRemarks] = useState("");
  const [posting, setPosting] = useState(false);
  const [validating, setValidating] = useState(false);
  const [step, setStep] = useState(1); // 1 = spreadsheet, 2 = preview (backend-validated)
  const [backendPreview, setBackendPreview] = useState(null); // Exact SAP payload from backend
  const [copiedLabel, setCopiedLabel] = useState(null); // "grid" | "preview"
  const cellRefs = useRef({});
  const postingRef = useRef(false); // sync guard against double-click

  useEffect(() => {
    if (open) {
      // Pre-populate grid with TADA records — sanitized from the start (Layer 1)
      const remarksLimit = mode === "journal" ? SAP_LIMITS.LineMemo : SAP_LIMITS.Decription;
      const preloaded = tadaRecords.map((t) => {
        const hrCode = t.hr_employee_code;
        const techName = t.technician_name || "";
        const displayName = hrCode ? `${hrCode}-${techName}` : techName;
        // Combine: SC ID + TADA ID + technician remarks (if any)
        const techRemarks = t.remarks || t.Remarks || "";
        const parts = [
          t.service_id ? `SC ${t.service_id}` : null,
          `TADA ${t.id}`,
          techRemarks || null,
        ].filter(Boolean);
        const rawRemarks = parts.join(" - ");
        return {
          glCode: t.gl_code || t.GLCode || "",
          name: sanitizeForSAP(displayName, 60),
          docRemarks: sanitizeForSAP(rawRemarks, remarksLimit),
          amount: String(parseFloat(t.value || t.total_amount || 0) || ""),
          _tadaId: t.id,
        };
      });
      setRows(preloaded.length > 0 ? [...preloaded, emptyRow()] : [emptyRow(), emptyRow(), emptyRow(), emptyRow(), emptyRow()]);
      setDocDate(new Date().toISOString().split("T")[0]);
      setUtrNumber(""); setDocLevelRemarks(""); setJournalRemarks(""); setStep(1);
      setBackendPreview(null); setPosting(false); setValidating(false);
      setShowDiff(false); setCopiedLabel(null); postingRef.current = false;
      const icici = bankAccounts.find((b) => b.code === "31207" || b.value === "31207");
      setSelectedBank(icici?.code || icici?.value || bankAccounts[0]?.code || "");
    }
  }, [open, bankAccounts, tadaRecords, mode]);

  const updateCell = useCallback((rowIdx, key, value) => {
    setRows((prev) => prev.map((r, i) => i === rowIdx ? { ...r, [key]: value } : r));
  }, []);

  const addRow = () => setRows((prev) => [...prev, emptyRow()]);

  const deleteRow = (idx) => {
    setRows((prev) => prev.length <= 1 ? [emptyRow()] : prev.filter((_, i) => i !== idx));
  };

  // Handle paste — distribute tab-separated data across cells
  const handlePaste = useCallback((e, startRow, startCol) => {
    const text = e.clipboardData?.getData("text");
    if (!text || !text.includes("\t")) return; // Single cell paste, let default handle it
    e.preventDefault();

    const pastedRows = text.trim().split("\n").map((line) => line.split("\t").map((c) => c.trim()));
    if (pastedRows.length === 0) return;

    setRows((prev) => {
      const newRows = [...prev];
      // Ensure enough rows
      while (newRows.length < startRow + pastedRows.length) newRows.push(emptyRow());

      pastedRows.forEach((cols, ri) => {
        const rowIdx = startRow + ri;
        const keys = COLUMNS.map((c) => c.key);
        cols.forEach((val, ci) => {
          const colIdx = startCol + ci;
          if (colIdx < keys.length) {
            newRows[rowIdx] = { ...newRows[rowIdx], [keys[colIdx]]: val };
          }
        });
      });
      return newRows;
    });
  }, []);

  // Keyboard nav: Tab → next cell, Enter → next row, Shift+Tab → prev cell
  const handleKeyDown = useCallback((e, rowIdx, colIdx) => {
    const maxCol = COLUMNS.length - 1;
    let nextRow = rowIdx, nextCol = colIdx;

    if (e.key === "Tab") {
      e.preventDefault();
      if (e.shiftKey) {
        nextCol = colIdx - 1;
        if (nextCol < 0) { nextCol = maxCol; nextRow = Math.max(0, rowIdx - 1); }
      } else {
        nextCol = colIdx + 1;
        if (nextCol > maxCol) {
          nextCol = 0; nextRow = rowIdx + 1;
          if (nextRow >= rows.length) { addRow(); nextRow = rows.length; }
        }
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      nextRow = rowIdx + 1;
      if (nextRow >= rows.length) { addRow(); nextRow = rows.length; }
    } else if (e.key === "ArrowDown") { nextRow = Math.min(rows.length - 1, rowIdx + 1); }
    else if (e.key === "ArrowUp") { nextRow = Math.max(0, rowIdx - 1); }
    else return;

    const ref = cellRefs.current[`${nextRow}-${nextCol}`];
    if (ref) { ref.focus(); ref.select?.(); }
  }, [rows.length]);

  // Match rows against TADA records
  const matchedEntries = useMemo(() => {
    const filledRows = rows.filter((r) => (r.glCode || r._tadaId) && r.amount);
    if (filledRows.length === 0) return [];

    // Build ID map for direct lookup (pre-populated rows)
    const idMap = {};
    tadaRecords.forEach((t) => { idMap[t.id] = t; });

    // Build GL map for paste-based matching
    const glMap = {};
    tadaRecords.forEach((t) => {
      const gl = String(t.gl_code || t.GLCode || "");
      if (!gl || gl === "-") return;
      if (!glMap[gl]) glMap[gl] = [];
      glMap[gl].push(t);
    });

    const used = new Set();
    return filledRows.map((row) => {
      const amt = parseFloat(String(row.amount).replace(/[^0-9.]/g, "")) || 0;
      let match = null;

      // Priority 1: Direct TADA ID match (pre-populated rows)
      if (row._tadaId && idMap[row._tadaId] && !used.has(row._tadaId)) {
        match = idMap[row._tadaId];
      }

      // Priority 2: GL code + amount match
      if (!match) {
        const candidates = glMap[row.glCode] || [];
        match = candidates.find((t) => !used.has(t.id) && Math.abs(parseFloat(t.value || t.total_amount || 0) - amt) < 0.01);
        // Priority 3: GL code only (first unused)
        if (!match) match = candidates.find((t) => !used.has(t.id));
      }

      if (match) used.add(match.id);
      const tadaAmount = match ? parseFloat(match.value || match.total_amount || 0) : null;
      const amountMatch = match ? Math.abs(tadaAmount - amt) < 0.01 : false;
      return { ...row, amount: amt, tada: match, tadaId: match?.id || null, tadaAmount, amountMatch,
        status: !match ? "unmatched" : !amountMatch ? "amount-mismatch" : "matched" };
    });
  }, [rows, tadaRecords]);

  const filledCount = rows.filter((r) => (r.glCode || r._tadaId) && r.amount).length;
  const matchedCount = matchedEntries.filter((e) => e.status === "matched").length;
  const mismatchCount = matchedEntries.filter((e) => e.status === "amount-mismatch").length;
  const unmatchedCount = matchedEntries.filter((e) => e.status === "unmatched").length;
  // Deduplicate: if same TADA matched twice, only keep first
  const postableEntries = useMemo(() => {
    const seen = new Set();
    return matchedEntries.filter((e) => {
      if (!e.tada) return false;
      if (seen.has(e.tadaId)) return false;
      seen.add(e.tadaId);
      return true;
    });
  }, [matchedEntries]);
  const duplicateTadaIds = useMemo(() => {
    const counts = {};
    matchedEntries.filter(e => e.tadaId).forEach(e => { counts[e.tadaId] = (counts[e.tadaId] || 0) + 1; });
    return Object.keys(counts).filter(id => counts[id] > 1);
  }, [matchedEntries]);
  const totalAmount = postableEntries.reduce((s, e) => s + e.amount, 0);
  const canPost = postableEntries.length > 0 && selectedBank && selectedBank !== "-" && (isJournal || utrNumber.trim().length > 0) && !posting;
  const selectedBankObj = bankAccounts.find((b) => b.code === selectedBank || b.value === selectedBank);

  // Build a quick lookup: glCode+amount → match status
  const statusMap = useMemo(() => {
    const m = {};
    matchedEntries.forEach((e) => { m[`${e.glCode}|${e.amount}`] = e; });
    return m;
  }, [matchedEntries]);

  const getRowStatus = (row) => {
    if (!row.glCode || !row.amount) return null;
    const amt = parseFloat(String(row.amount).replace(/[^0-9.]/g, "")) || 0;
    return statusMap[`${row.glCode}|${amt}`] || null;
  };

  // ── SAP field limit for docRemarks char counter ──
  const remarksLimit = isJournal ? SAP_LIMITS.LineMemo : SAP_LIMITS.Decription;

  // ── Sanitized preview (Layer 2) — exact SAP payload with before/after diff ──
  const sanitizedPreview = useMemo(() => {
    return postableEntries.map((e) => {
      const custName = e.tada?.customer_name || e.name;
      const scId = e.tada?.service_id || e.tada?.service_call_id || '-';
      const rawDocRemarks = e.docRemarks || '';

      if (isJournal) {
        const lineMemo = buildLineMemo({ customerName: custName, serviceCallId: scId, tadaId: e.tadaId });
        const lineMemoReport = sanitizeWithReport(
          e.docRemarks ? `${e.name} | ${e.docRemarks}` : lineMemo,
          SAP_LIMITS.LineMemo
        );
        return {
          ...e,
          sapLineMemo: lineMemo,
          sapLineReport: lineMemoReport,
          sapDocRemarks: sanitizeForSAP(rawDocRemarks, SAP_LIMITS.LineMemo),
          errors: [],
          warnings: lineMemoReport.warnings,
        };
      } else {
        const desc = buildLineMemo({ customerName: custName, serviceCallId: scId, tadaId: e.tadaId, suffix: utrNumber ? `- UTR ${utrNumber}` : '', maxLength: SAP_LIMITS.Decription });
        const descReport = sanitizeWithReport(
          e.docRemarks || `${custName} - SC ${scId} - TADA ${e.tadaId}`,
          SAP_LIMITS.Decription
        );
        return {
          ...e,
          sapDecription: desc,
          sapDescReport: descReport,
          errors: [],
          warnings: descReport.warnings,
        };
      }
    });
  }, [postableEntries, isJournal, utrNumber]);

  // ── Validation (errors block posting, warnings are informational) ──
  const { validationErrors, validationWarnings } = useMemo(() => {
    const errors = [];
    const warns = [];
    sanitizedPreview.forEach((e, i) => {
      if (!e.glCode) errors.push({ row: i + 1, field: 'glCode', msg: 'GL code required' });
      if (!e.amount || e.amount <= 0) errors.push({ row: i + 1, field: 'amount', msg: 'Amount must be > 0' });
      if (isNaN(e.amount)) errors.push({ row: i + 1, field: 'amount', msg: 'Invalid number' });

      const sapField = isJournal ? e.sapLineMemo : e.sapDecription;
      if (sapField === '') errors.push({ row: i + 1, field: 'docRemarks', msg: 'Empty after sanitization' });

      if (e.warnings?.length > 0) {
        e.warnings.forEach((w) => warns.push({ row: i + 1, ...w }));
      }
    });
    return { validationErrors: errors, validationWarnings: warns };
  }, [sanitizedPreview, isJournal]);

  const hasErrors = validationErrors.length > 0;
  const errorsByRow = useMemo(() => {
    const m = {};
    validationErrors.forEach((e) => {
      if (!m[e.row]) m[e.row] = {};
      m[e.row][e.field] = e.msg;
    });
    return m;
  }, [validationErrors]);

  const changedRows = useMemo(() => sanitizedPreview.filter((e) => e.warnings?.length > 0), [sanitizedPreview]);
  const [showDiff, setShowDiff] = useState(false);

  // ── Call backend validate/preview API — returns exact SAP payload ──
  const handleValidate = async () => {
    if (postableEntries.length === 0) return;
    if (!selectedBank) { message.warning("Please select a bank account"); return; }
    if (!isJournal && !utrNumber.trim()) { message.warning("Please enter UTR / Reference number"); return; }
    setValidating(true);
    setBackendPreview(null);
    try {
      let payload, endpoint;
      if (isJournal) {
        const today = docDate || new Date().toISOString().split("T")[0];
        const autoMemo = `Bulk TADA (${postableEntries.length}) | ${[...new Set(postableEntries.map((e) => e.name))].join(", ")}`;
        payload = {
          dbType: apiConfig.database,
          glCode: selectedBankObj?.code || selectedBank,
          tadaDebitGLCode: "36512",
          totalAmount: totalAmount,
          ReferenceDate: today, DueDate: today, TaxDate: today,
          Memo: sanitizeMemo(docLevelRemarks || autoMemo),
          approvedBy: userName || "Accounts",
          approvedByEmployeeId: employeeId || null,
          entries: postableEntries.map((e) => ({
            tadaId: e.tadaId,
            technicianName: sanitizeForSAP(e.tada?.technician_name || e.name, 60),
            technicianId: e.tada?.technician_id || null,
            glCode: e.glCode || null,
            serviceId: e.tada?.service_id || e.tada?.service_call_id || null,
            amount: e.amount,
            Memo: sanitizeLineMemo(`${e.name} | ${e.docRemarks || ""}`),
            Reference: `TADA-${e.tadaId}`,
            sourceDb: e.tada?.source_db || apiConfig.database,
            claimStatus: e.tada?.claim_status || "manager_approved",
            remarks: sanitizeForSAP(e.docRemarks || "", 254),
          })),
        };
        endpoint = apiConfig.endpoints.previewBulkTadaApproval;
      } else {
        payload = {
          utrNumber: utrNumber.trim(),
          bankAccount: selectedBankObj?.code || selectedBank,
          bankName: selectedBankObj?.name || selectedBank,
          bplId: selectedBankObj?.bplId || null, docDate,
          remarks: docLevelRemarks ? sanitizeRemarks(docLevelRemarks) : null,
          journalRemarks: journalRemarks ? sanitizeJournalRemarks(journalRemarks) : null,
          database: apiConfig.database,
          entries: postableEntries.map((e) => {
            const custName = e.tada?.customer_name || e.name;
            const scId = e.tada?.service_id || e.tada?.service_call_id || '-';
            return {
              tadaId: e.tadaId, glCode: e.glCode, amount: e.amount,
              technicianName: sanitizeForSAP(e.tada?.technician_name || e.name, 60),
              serviceCallId: scId === '-' ? null : scId,
              utrNumber: "",
              lineRemarks: sanitizeDecription(e.docRemarks || `${custName} - SC ${scId} - TADA ${e.tadaId}`),
            };
          }),
        };
        endpoint = apiConfig.endpoints.previewBulkVendorPayment;
      }

      const res = await api.post(endpoint, payload, { timeout: 30000, params: { dbType: apiConfig.database } });
      if (res.data?.success) {
        setBackendPreview(res.data.data);
        setShowDiff(false);
        setStep(2);
      } else {
        message.error(res.data?.message || res.data?.error || "Validation failed");
      }
    } catch (err) {
      const errMsg = err.response?.data?.message || err.response?.data?.errors?.join(", ") || err.message || "Validation failed";
      message.error(errMsg);
    } finally {
      setValidating(false);
    }
  };

  const handlePost = async () => {
    if (!canPost || hasErrors || postingRef.current) return;
    postingRef.current = true;
    setPosting(true);
    try {
      let res;
      if (isJournal) {
        // Journal approval — all text fields sanitized (Layer 3)
        const today = docDate || new Date().toISOString().split("T")[0];
        const autoMemo = `Bulk TADA (${postableEntries.length}) | ${[...new Set(postableEntries.map((e) => e.name))].join(", ")}`;
        const payload = {
          dbType: apiConfig.database,
          glCode: selectedBankObj?.code || selectedBank,
          tadaDebitGLCode: "36512",
          totalAmount: totalAmount,
          ReferenceDate: today, DueDate: today, TaxDate: today,
          Memo: sanitizeMemo(docLevelRemarks || autoMemo),
          approvedBy: userName || "Accounts",
          approvedByEmployeeId: employeeId || null,
          entries: postableEntries.map((e) => ({
            tadaId: e.tadaId,
            technicianName: sanitizeForSAP(e.tada?.technician_name || e.name, 60),
            technicianId: e.tada?.technician_id || null,
            glCode: e.glCode || null,
            serviceId: e.tada?.service_id || e.tada?.service_call_id || null,
            amount: e.amount,
            Memo: sanitizeLineMemo(`${e.name} | ${e.docRemarks || ""}`),
            Reference: `TADA-${e.tadaId}`,
            sourceDb: e.tada?.source_db || apiConfig.database,
            claimStatus: e.tada?.claim_status || "manager_approved",
            remarks: sanitizeForSAP(e.docRemarks || "", 254),
          })),
        };
        res = await api.post(apiConfig.endpoints.createBulkTadaApproval, payload, { timeout: 60000, params: { dbType: apiConfig.database } });
      } else {
        // Payment — all text fields sanitized (Layer 3)
        const payload = {
          utrNumber: utrNumber.trim(),
          bankAccount: selectedBankObj?.code || selectedBank,
          bankName: selectedBankObj?.name || selectedBank,
          bplId: selectedBankObj?.bplId || null, docDate,
          remarks: docLevelRemarks ? sanitizeRemarks(docLevelRemarks) : null,
          journalRemarks: journalRemarks ? sanitizeJournalRemarks(journalRemarks) : null,
          database: apiConfig.database,
          entries: postableEntries.map((e) => {
            const custName = e.tada?.customer_name || e.name;
            const scId = e.tada?.service_id || e.tada?.service_call_id || '-';
            return {
              tadaId: e.tadaId, glCode: e.glCode, amount: e.amount,
              technicianName: sanitizeForSAP(e.tada?.technician_name || e.name, 60),
              serviceCallId: scId === '-' ? null : scId,
              utrNumber: "",
              lineRemarks: sanitizeDecription(e.docRemarks || `${custName} - SC ${scId} - TADA ${e.tadaId}`),
            };
          }),
        };
        res = await api.post(apiConfig.endpoints.bulkVendorPayment, payload, { timeout: 60000, params: { dbType: apiConfig.database } });
      }
      if (res.data?.success) {
        const docNum = res.data.data?.docNum || res.data.data?.sapDocEntry || res.data.data?.sapJournalNumber || "";
        message.success(`${isJournal ? "Journal" : "Payment"} posted: ${postableEntries.length} lines${docNum ? ", Doc #" + docNum : ""}`);
        onSuccess?.(res.data); onClose();
      } else { message.error(res.data?.message || "Failed"); }
    } catch (err) {
      message.error(err.response?.data?.message || err.message || "Failed");
    } finally { setPosting(false); postingRef.current = false; }
  };

  if (!open) return null;

  return (
    <Overlay onClick={onClose}>
      <Card onClick={(e) => e.stopPropagation()}>
        <Header style={isJournal ? { background: "#1e40af" } : undefined}>
          <FileExcelOutlined style={{ fontSize: 18 }} />
          <div>
            <h3>{isJournal ? "Bulk Journal Approval — Spreadsheet" : "Bulk Payment — Spreadsheet"}</h3>
            <p>{isJournal ? "Approve & post journal entry to SAP" : "Paste from Excel or type directly"} • {tadaRecords.length} records available</p>
          </div>
          <button className="close" onClick={onClose}>&times;</button>
        </Header>

        {/* Info bar — Step 1 only */}
        {step === 1 && <InfoBar>
          <span className="stat">{filledCount} filled</span>
          {matchedCount > 0 && <span className="stat" style={{ color: "#16a34a" }}><CheckCircleOutlined /> {matchedCount}</span>}
          {mismatchCount > 0 && <span className="stat" style={{ color: "#d97706" }}><WarningOutlined /> {mismatchCount}</span>}
          {unmatchedCount > 0 && <span className="stat" style={{ color: "#dc2626" }}><CloseOutlined /> {unmatchedCount}</span>}
          {duplicateTadaIds.length > 0 && <span className="stat" style={{ color: "#d97706" }}><WarningOutlined /> {duplicateTadaIds.length} duplicate(s)</span>}
          {filledCount > 0 && (
            <>
              <button onClick={() => {
                const filled = rows.filter((r) => r.glCode || r.name || r.amount);
                const header = "GL Account\tAccount Name\tDoc. Remarks\tAmount";
                const body = filled.map((r) => `${r.glCode}\t${r.name}\t${r.docRemarks}\t${r.amount}`).join("\n");
                navigator.clipboard.writeText(header + "\n" + body).then(() => {
                  setCopiedLabel("grid");
                  setTimeout(() => setCopiedLabel(null), 2000);
                });
              }}
                style={{
                  background: copiedLabel === "grid" ? "#dcfce7" : "none",
                  border: copiedLabel === "grid" ? "1px solid #86efac" : "1px solid #bfdbfe",
                  borderRadius: 4,
                  color: copiedLabel === "grid" ? "#16a34a" : "#2563eb",
                  cursor: "pointer", fontSize: 10, fontWeight: 600, padding: "3px 8px", marginLeft: 8,
                  transition: "all 0.2s",
                }}>
                {copiedLabel === "grid" ? <><CheckCircleOutlined /> Copied!</> : "Copy All"}
              </button>
              <button onClick={() => setRows([emptyRow(), emptyRow(), emptyRow(), emptyRow(), emptyRow()])}
                style={{ background: "none", border: "1px solid #fca5a5", borderRadius: 4, color: "#dc2626", cursor: "pointer", fontSize: 10, fontWeight: 600, padding: "3px 8px" }}>
                <DeleteOutlined /> Clear All
              </button>
            </>
          )}
          <span className="right" style={{ color: "#94a3b8" }}>Paste with Ctrl+V • Tab/Enter to navigate</span>
        </InfoBar>}
        {step === 2 && <InfoBar>
          <span className="stat" style={{ fontWeight: 700, color: hasErrors ? "#dc2626" : "#16a34a" }}>
            {hasErrors ? "Step 2: Fix Errors" : "Step 2: Review & Confirm"}
          </span>
          <span className="right">
            {sanitizedPreview.length} lines {hasErrors ? `(${validationErrors.length} error${validationErrors.length > 1 ? 's' : ''})` : 'validated'}
          </span>
        </InfoBar>}

        <Body>
          {/* ── STEP 1: Spreadsheet ── */}
          {step === 1 && (<>
          <GridWrap>
            <Table>
              <Thead>
                <tr>
                  <th className="row-num"><div>#</div></th>
                  {COLUMNS.map((col) => (
                    <th key={col.key} style={col.width ? { width: col.width } : undefined}>
                      <div style={{ textAlign: col.align }}>{col.label}</div>
                    </th>
                  ))}
                  <th className="status"><div>Status</div></th>
                  <th className="match"><div>TADA</div></th>
                  <th className="del"><div></div></th>
                </tr>
              </Thead>
              <Tbody>
                {rows.map((row, ri) => {
                  const rowMatch = getRowStatus(row);
                  const s = rowMatch?.status;
                  const bgColor = s === "matched" ? "#f0fdf4" : s === "amount-mismatch" ? "#fefce8" : s === "unmatched" ? "#fef2f2" : undefined;
                  return (
                    <tr key={ri} style={{ background: bgColor }}>
                      <td className="row-num">{ri + 1}</td>
                      {COLUMNS.map((col, ci) => {
                        const showCharCount = col.key === "docRemarks" && row[col.key];
                        const charLen = showCharCount ? row[col.key].length : 0;
                        const charPct = showCharCount ? Math.round((charLen / remarksLimit) * 100) : 0;
                        return (
                          <td key={col.key} style={{ position: "relative" }}>
                            <CellInput
                              ref={(el) => { cellRefs.current[`${ri}-${ci}`] = el; }}
                              value={row[col.key]}
                              onChange={(e) => updateCell(ri, col.key, e.target.value)}
                              onPaste={(e) => handlePaste(e, ri, ci)}
                              onKeyDown={(e) => handleKeyDown(e, ri, ci)}
                              $mono={col.mono}
                              $align={col.align}
                              placeholder={ri === 0 ? col.label : ""}
                            />
                            {showCharCount && <CharCount $pct={charPct}>{charLen}/{remarksLimit}</CharCount>}
                          </td>
                        );
                      })}
                      <td style={{ textAlign: "center", padding: "0 4px" }}>
                        {s === "matched" && <MatchTag $s={s}>Matched</MatchTag>}
                        {s === "amount-mismatch" && (
                          <Tooltip title={`Excel: ${formatAmt(rowMatch.amount)} vs TADA: ${formatAmt(rowMatch.tadaAmount)}`}>
                            <MatchTag $s={s}>Amt diff</MatchTag>
                          </Tooltip>
                        )}
                        {s === "unmatched" && <MatchTag $s={s}>No match</MatchTag>}
                      </td>
                      <td style={{ textAlign: "center", padding: "0 4px" }}>
                        {rowMatch?.tadaId ? (
                          <MatchTag $s="matched">#{rowMatch.tadaId}</MatchTag>
                        ) : s === "unmatched" ? (
                          <MatchTag $s={s}>—</MatchTag>
                        ) : null}
                      </td>
                      <td className="del">
                        <DelBtn onClick={() => deleteRow(ri)} title="Delete row">
                          <DeleteOutlined />
                        </DelBtn>
                      </td>
                    </tr>
                  );
                })}
                {/* Total row */}
                {postableEntries.length > 0 && (
                  <TotalRow>
                    <td />
                    <td />
                    <td colSpan={2} style={{ textAlign: "right", color: "#6b7280" }}>Total ({postableEntries.length} lines)</td>
                    <td style={{ textAlign: "right", fontFamily: "monospace", fontSize: 14 }}>{formatAmt(totalAmount)}</td>
                    <td />
                    <td />
                    <td />
                  </TotalRow>
                )}
              </Tbody>
            </Table>
          </GridWrap>

          <AddRowBtn onClick={addRow}><PlusOutlined /> Add row</AddRowBtn>

          {/* Legend */}
          {filledCount > 0 && (
            <div style={{ display: "flex", gap: 16, padding: "10px 20px 0", fontSize: 11 }}>
              <span style={{ display: "flex", alignItems: "center", gap: 4 }}><span style={{ width: 10, height: 10, borderRadius: 2, background: "#dcfce7", border: "1px solid #86efac", display: "inline-block" }} /> Matched — will be posted</span>
              <span style={{ display: "flex", alignItems: "center", gap: 4 }}><span style={{ width: 10, height: 10, borderRadius: 2, background: "#fef3c7", border: "1px solid #fde68a", display: "inline-block" }} /> Amount differs — will post with Excel amount</span>
              <span style={{ display: "flex", alignItems: "center", gap: 4 }}><span style={{ width: 10, height: 10, borderRadius: 2, background: "#fee2e2", border: "1px solid #fecaca", display: "inline-block" }} /> No match — will be skipped</span>
            </div>
          )}

          {/* Document-level fields — filled BEFORE validation */}
          <SummaryBar style={{ margin: "10px 20px 0", background: "#f8fafc", border: "1px solid #e2e8f0" }}>
            <div>
              <div className="label">Total ({postableEntries.length} lines)</div>
              <div className="value">{formatAmt(totalAmount)}</div>
            </div>
          </SummaryBar>
          <InputRow>
            {!isJournal && (
              <div className="group">
                <label>UTR / Reference No. *</label>
                <input value={utrNumber} onChange={(e) => setUtrNumber(e.target.value)} placeholder="Goes to SAP Reference field" />
              </div>
            )}
            <div className="group">
              <label>{isJournal ? "Credit GL (Bank) *" : "Bank Account *"}</label>
              <select value={selectedBank} onChange={(e) => setSelectedBank(e.target.value)}>
                <option value="">Select bank...</option>
                {bankAccounts.map((b) => (
                  <option key={b.code || b.value} value={b.code || b.value}>
                    {b.name || b.label || b.code}
                  </option>
                ))}
              </select>
            </div>
            <div className="group" style={{ maxWidth: 130 }}>
              <label>Doc Date</label>
              <input type="date" value={docDate} onChange={(e) => setDocDate(e.target.value)} />
            </div>
          </InputRow>
          <InputRow>
            <div className="group">
              <label>Document Remarks <span style={{ fontSize: 9, color: "#94a3b8", fontWeight: 400 }}>{(docLevelRemarks || "").length}/254</span></label>
              <input value={docLevelRemarks} onChange={(e) => setDocLevelRemarks(e.target.value)} placeholder="Auto-generated if empty" />
            </div>
            <div className="group">
              <label>Journal Remarks <span style={{ fontSize: 9, color: "#94a3b8", fontWeight: 400 }}>{(journalRemarks || "").length}/254</span></label>
              <input value={journalRemarks} onChange={(e) => setJournalRemarks(e.target.value)} placeholder="Auto-generated if empty" />
            </div>
          </InputRow>
          </>
        )}

          {/* ── STEP 2: Preview — shows EXACT backend-validated SAP payload ── */}
          {step === 2 && backendPreview && (
            <>
              <div style={{ padding: "16px 20px 0" }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#0f172a", marginBottom: 8 }}>
                  Backend-Validated SAP Payload
                </div>

                {/* Validation banner from backend */}
                {(() => {
                  const bpWarnings = backendPreview.warnings || [];
                  const bpValid = backendPreview.valid !== false;
                  const bpLines = backendPreview.lines || [];
                  return (
                    <ValidationBanner $hasErrors={!bpValid}>
                      <VBadge $type={bpValid ? "ok" : "error"}>
                        {bpValid ? <><CheckCircleOutlined /> {bpLines.length} lines validated</> : <><CloseOutlined /> {bpWarnings.length} issue(s)</>}
                      </VBadge>
                      {bpWarnings.length > 0 && bpWarnings.map((w, i) => (
                        <VBadge key={i} $type="warn"><WarningOutlined /> {w.msg}</VBadge>
                      ))}
                    </ValidationBanner>
                  );
                })()}

                {/* Before/After diff (collapsible) */}
                {showDiff && changedRows.length > 0 && (
                  <div style={{ border: "1px solid #fde68a", borderRadius: 8, overflow: "hidden", margin: "0 0 10px", background: "#fffbeb" }}>
                    <div style={{ padding: "6px 14px", background: "#fef3c7", fontWeight: 700, fontSize: 11, color: "#92400e", borderBottom: "1px solid #fde68a" }}>
                      Sanitization Changes
                    </div>
                    {changedRows.map((e, idx) => {
                      const report = isJournal ? e.sapLineReport : e.sapDescReport;
                      if (!report?.changed) return null;
                      return (
                        <DiffRow key={idx}>
                          <div className="label">Row {sanitizedPreview.indexOf(e) + 1} — {e.name || e.glCode}</div>
                          <div><span className="before">{report.original}</span></div>
                          <div><span className="after">{report.text}</span></div>
                          <div className="tags">
                            {report.warnings.map((w, wi) => <ChangeTag key={wi}>{w.detail}</ChangeTag>)}
                          </div>
                        </DiffRow>
                      );
                    })}
                  </div>
                )}

                {/* SAP payload from backend — shows sanitized values */}
                <div style={{ border: "1px solid #e2e8f0", borderRadius: 8, overflow: "hidden", fontSize: 12 }}>
                  <div style={{ background: "#f8fafc", padding: "10px 14px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontWeight: 700, color: "#374151" }}>{isJournal ? "SAP JournalEntries Payload" : "SAP VendorPayments Payload"}</span>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <button onClick={() => {
                        const bpLines = backendPreview?.lines || [];
                        const mf = isJournal ? "LineMemo" : "Decription";
                        const header = `GL Code\tAccount Name\t${mf}\tAmount`;
                        const body = bpLines.map((l) => `${l.AccountCode}\t${l.AccountName || ''}\t${l[mf] || l.Decription || l.LineMemo || ''}\t${l.Amount || l.Debit || l.Credit || 0}`).join("\n");
                        navigator.clipboard.writeText(header + "\n" + body).then(() => {
                          setCopiedLabel("preview");
                          setTimeout(() => setCopiedLabel(null), 2000);
                        });
                      }} style={{
                        background: copiedLabel === "preview" ? "#dcfce7" : "none",
                        border: copiedLabel === "preview" ? "1px solid #86efac" : "1px solid #bfdbfe",
                        borderRadius: 4,
                        color: copiedLabel === "preview" ? "#16a34a" : "#2563eb",
                        cursor: "pointer", fontSize: 10, fontWeight: 600, padding: "3px 8px",
                        transition: "all 0.2s",
                      }}>
                        {copiedLabel === "preview" ? <><CheckCircleOutlined /> Copied!</> : "Copy"}
                      </button>
                      <span style={{ color: "#64748b", fontSize: 12 }}>{(backendPreview?.lines || []).length} lines • {formatAmt(totalAmount)}</span>
                    </div>
                  </div>
                  <table style={{ width: "100%", borderCollapse: "collapse" }}>
                    <thead>
                      <tr style={{ background: "#f0f4f0", borderBottom: "2px solid #d1d5db" }}>
                        <th style={{ padding: "8px 12px", textAlign: "left", fontWeight: 700, color: "#374151", fontSize: 11 }}>GL Code</th>
                        <th style={{ padding: "8px 12px", textAlign: "left", fontWeight: 700, color: "#374151", fontSize: 11 }}>Account Name</th>
                        <th style={{ padding: "8px 12px", textAlign: "left", fontWeight: 700, color: "#374151", fontSize: 11 }}>
                          {isJournal ? "LineMemo" : "Decription"} <span style={{ fontSize: 9, color: "#94a3b8", fontWeight: 400 }}>({isJournal ? "254" : "100"} max)</span>
                        </th>
                        {isJournal ? (<>
                          <th style={{ padding: "8px 12px", textAlign: "right", fontWeight: 700, color: "#374151", fontSize: 11 }}>Debit</th>
                          <th style={{ padding: "8px 12px", textAlign: "right", fontWeight: 700, color: "#374151", fontSize: 11 }}>Credit</th>
                        </>) : (
                          <th style={{ padding: "8px 12px", textAlign: "right", fontWeight: 700, color: "#374151", fontSize: 11 }}>Amount</th>
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {(backendPreview?.lines || []).map((line, i) => {
                        const sapText = isJournal ? (line.LineMemo || '') : (line.Decription || '');
                        const memoMax = isJournal ? 254 : 100;
                        const isCredit = line.type === "credit" || (line.Credit > 0 && !line.Debit);
                        return (
                          <tr key={i} style={{ borderBottom: "1px solid #f1f5f9", background: isCredit ? "#eff6ff" : undefined }}>
                            <td style={{ padding: "8px 12px", fontFamily: "monospace", fontWeight: 600, color: isCredit ? "#2563eb" : undefined }}>
                              {line.AccountCode || <span style={{ color: "#d1d5db" }}>—</span>}
                            </td>
                            <td style={{ padding: "8px 12px", color: isCredit ? "#2563eb" : undefined, fontWeight: isCredit ? 600 : 400 }}>{line.AccountName || "-"}</td>
                            <td style={{ padding: "8px 12px", fontSize: 11, color: "#374151" }}>
                              <Tooltip title={sapText.length > 50 ? sapText : undefined}><span>{sapText || "-"}</span></Tooltip>
                              <span style={{ fontSize: 9, color: "#94a3b8", marginLeft: 4 }}>{sapText.length}/{memoMax}</span>
                            </td>
                            {isJournal ? (<>
                              <td style={{ padding: "8px 12px", textAlign: "right", fontWeight: 700, fontFamily: "monospace" }}>{line.Debit ? formatAmt(line.Debit) : "-"}</td>
                              <td style={{ padding: "8px 12px", textAlign: "right", fontWeight: 700, fontFamily: "monospace", color: isCredit ? "#2563eb" : undefined }}>{line.Credit ? formatAmt(line.Credit) : "-"}</td>
                            </>) : (
                              <td style={{ padding: "8px 12px", textAlign: "right", fontWeight: 700, fontFamily: "monospace" }}>{formatAmt(line.Amount)}</td>
                            )}
                          </tr>
                        );
                      })}
                      <tr style={{ borderTop: "2px solid #d1d5db", background: "#f0fdf4" }}>
                        <td colSpan={3} style={{ padding: "10px 12px", fontWeight: 700 }}>{isJournal ? "Total (Debit = Credit)" : "Total"}</td>
                        {isJournal ? (<>
                          <td style={{ padding: "10px 12px", textAlign: "right", fontWeight: 800, fontFamily: "monospace", fontSize: 14 }}>{formatAmt(backendPreview?.totalDebit || backendPreview?.totalAmount || 0)}</td>
                          <td style={{ padding: "10px 12px", textAlign: "right", fontWeight: 800, fontFamily: "monospace", fontSize: 14 }}>{formatAmt(backendPreview?.totalCredit || backendPreview?.totalAmount || 0)}</td>
                        </>) : (
                          <td style={{ padding: "10px 12px", textAlign: "right", fontWeight: 800, fontFamily: "monospace", fontSize: 14 }}>{formatAmt(backendPreview?.totalAmount || 0)}</td>
                        )}
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Document-level summary (read-only in Step 2) */}
                <div style={{ display: "flex", gap: 12, flexWrap: "wrap", padding: "10px 0 0", fontSize: 12 }}>
                  {!isJournal && utrNumber && <span><strong>UTR:</strong> {utrNumber}</span>}
                  <span><strong>{isJournal ? "Credit GL:" : "Bank:"}</strong> {selectedBankObj?.name || selectedBank}</span>
                  <span><strong>Date:</strong> {docDate}</span>
                  {docLevelRemarks && <span><strong>Remarks:</strong> {docLevelRemarks.slice(0, 60)}{docLevelRemarks.length > 60 ? "..." : ""}</span>}
                </div>
                <div style={{ fontSize: 10, color: "#94a3b8", marginTop: 4 }}>
                  To change these, go back to edit.
                </div>
              </div>
            </>
          )}
        </Body>

        <Footer>
          {step === 1 ? (
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={onClose} style={{ flex: 0, padding: "12px 20px", border: "1px solid #e2e8f0", borderRadius: 8, background: "white", color: "#64748b", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
                Cancel
              </button>
              <PostBtn onClick={handleValidate} disabled={postableEntries.length === 0 || validating} style={{ flex: 1 }}>
                {validating
                  ? <>Validating with backend...</>
                  : postableEntries.length > 0
                    ? <>Next: Validate & Review — {postableEntries.length} lines • {formatAmt(totalAmount)} →</>
                    : <>Fill spreadsheet to continue</>
                }
              </PostBtn>
            </div>
          ) : (
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => setStep(1)} style={{ flex: 0, padding: "12px 20px", border: "1px solid #e2e8f0", borderRadius: 8, background: "white", color: "#64748b", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
                ← Back to Edit
              </button>
              <PostBtn onClick={() => {
                const bpValid = backendPreview?.valid !== false;
                if (!canPost || !bpValid) return;
                const bpLines = backendPreview?.lines || [];
                const bpTotal = backendPreview?.totalAmount || backendPreview?.totalDebit || 0;
                const ok = window.confirm(
                  `This action is IRREVERSIBLE.\n\n` +
                  `You are about to post ${bpLines.length} ${isJournal ? "journal" : "payment"} line(s) totalling ${formatAmt(bpTotal)} to SAP.\n` +
                  `\nPayload validated by backend — what you see is exactly what SAP will receive.\n` +
                  (isJournal ? `\nCredit GL: ${selectedBankObj?.name || selectedBank}` : `\nUTR: ${utrNumber}\nBank: ${selectedBankObj?.name || selectedBank}`) +
                  `\n\nContinue?`
                );
                if (ok) handlePost();
              }} disabled={!canPost || backendPreview?.valid === false} style={{ flex: 1 }}>
                {posting ? "Posting to SAP..." : backendPreview?.valid === false ? (
                  <><CloseOutlined /> Validation failed — go back and fix</>
                ) : (
                  <><FileExcelOutlined /> Confirm & {isJournal ? "Post Journal" : "Post Payment"} to SAP — {formatAmt(backendPreview?.totalAmount || backendPreview?.totalDebit || 0)}</>
                )}
              </PostBtn>
            </div>
          )}
        </Footer>
      </Card>
    </Overlay>
  );
};

export default ExcelPastePaymentModal;
