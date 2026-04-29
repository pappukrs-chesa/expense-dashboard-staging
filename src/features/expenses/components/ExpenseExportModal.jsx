import React, { useState, useEffect } from "react";
import styled, { keyframes } from "styled-components";
import { FileExcelOutlined } from "@ant-design/icons";
import * as XLSX from "xlsx";
import { message } from "antd";
import dayjs from "dayjs";

const fadeIn = keyframes`from { opacity: 0; } to { opacity: 1; }`;
const slideUp = keyframes`from { transform: translateY(40px); opacity: 0; } to { transform: translateY(0); opacity: 1; }`;

const Overlay = styled.div`
  position: fixed; inset: 0; background: rgba(15, 23, 42, 0.5); backdrop-filter: blur(6px);
  display: flex; align-items: center; justify-content: center; z-index: 3000;
  padding: 24px 16px; overflow-y: auto; animation: ${fadeIn} 0.2s ease;
`;
const Card = styled.div`
  background: white; border-radius: 20px; width: 440px; max-width: 92vw;
  max-height: calc(100vh - 48px); display: flex; flex-direction: column;
  box-shadow: 0 25px 60px rgba(0, 0, 0, 0.2), 0 0 0 1px rgba(0,0,0,0.05);
  overflow: hidden; margin: auto; animation: ${slideUp} 0.3s cubic-bezier(0.16, 1, 0.3, 1);
`;
const Header = styled.div`
  background: linear-gradient(135deg, #059669 0%, #10b981 100%); padding: 28px 28px 24px;
  color: white; position: relative; flex-shrink: 0;
  h3 { font-size: 18px; font-weight: 700; margin: 0 0 4px; }
  p { font-size: 13px; opacity: 0.8; margin: 0; }
  .close-btn {
    position: absolute; top: 16px; right: 16px; width: 30px; height: 30px;
    border-radius: 50%; background: rgba(255,255,255,0.15); border: none;
    color: white; font-size: 16px; cursor: pointer; display: flex; align-items: center; justify-content: center;
    transition: background 0.15s; &:hover { background: rgba(255,255,255,0.3); }
  }
`;
const Body = styled.div`padding: 24px 28px 20px; overflow-y: auto; flex: 1;`;
const SectionLabel = styled.div`font-size: 11px; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.6px; margin-bottom: 10px;`;
const PeriodGrid = styled.div`display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 20px;`;
const PeriodChip = styled.button`
  padding: 10px 0; border-radius: 10px;
  border: 1.5px solid ${({ $active }) => $active ? "#059669" : "#e8ecf1"};
  background: ${({ $active }) => $active ? "#ecfdf5" : "white"};
  color: ${({ $active }) => $active ? "#059669" : "#475569"};
  font-size: 13px; font-weight: 600; cursor: pointer; transition: all 0.15s;
  &:hover { border-color: #059669; background: #f0fdf4; }
  .sub { display: block; font-size: 10px; font-weight: 400; color: #94a3b8; margin-top: 2px; }
`;
const CustomDateRow = styled.div`
  display: flex; gap: 8px; align-items: center; margin-bottom: 20px;
  .date-input { flex: 1; padding: 10px 12px; border: 1.5px solid #e8ecf1; border-radius: 10px; font-size: 13px; color: #374151; outline: none; transition: border-color 0.15s; background: #fafbfc; &:focus { border-color: #059669; background: white; } }
  .sep { font-size: 12px; color: #94a3b8; font-weight: 500; }
`;
const ChipRow = styled.div`display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 20px;`;
const Chip = styled.button`
  padding: 6px 14px; border-radius: 20px;
  border: 1.5px solid ${({ $active }) => $active ? "#059669" : "#e8ecf1"};
  background: ${({ $active }) => $active ? "#ecfdf5" : "white"};
  color: ${({ $active }) => $active ? "#059669" : "#64748b"};
  font-size: 12px; font-weight: 500; cursor: pointer; transition: all 0.15s; text-transform: capitalize;
  &:hover { border-color: #a7f3d0; background: #f0fdf4; }
`;
const PreviewBar = styled.div`
  background: linear-gradient(135deg, #f8fafc, #f1f5f9); border: 1px solid #e2e8f0;
  border-radius: 12px; padding: 16px 20px; margin-bottom: 20px;
  display: flex; justify-content: space-between; align-items: center;
  .label { font-size: 12px; color: #94a3b8; }
  .value { font-size: 18px; font-weight: 800; color: #0f172a; letter-spacing: -0.3px; }
  .right { text-align: right; }
`;
const DownloadBtn = styled.button`
  width: 100%; padding: 14px; border: none; border-radius: 12px;
  background: linear-gradient(135deg, #059669 0%, #10b981 100%);
  color: white; font-size: 15px; font-weight: 600; cursor: pointer; transition: all 0.2s;
  display: flex; align-items: center; justify-content: center; gap: 8px;
  box-shadow: 0 2px 8px rgba(5, 150, 105, 0.25);
  &:hover { transform: translateY(-1px); box-shadow: 0 6px 20px rgba(5, 150, 105, 0.35); }
  &:active { transform: translateY(0); }
  &:disabled { opacity: 0.5; cursor: default; transform: none; box-shadow: none; }
`;
const Footer = styled.div`padding: 0 28px 24px; flex-shrink: 0;`;

const PERIODS = [
  { label: "Today", sub: "Current day", months: 0 },
  { label: "1 Week", sub: "Last 7 days", months: 0.25 },
  { label: "1 Month", sub: "Last 30 days", months: 1 },
  { label: "2 Months", sub: "Last 60 days", months: 2 },
  { label: "3 Months", sub: "Last 90 days", months: 3 },
  { label: "6 Months", sub: "Last 180 days", months: 6 },
];
const STATUS_OPTIONS = ["All", "waiting", "approved", "POCreated", "PostedToSAP", "paid", "rejected"];

const fmtDate = (d) => d ? dayjs(d).format("DD MMM YYYY") : "-";
const fmtCurr = (v) => `\u20B9${parseFloat(v || 0).toLocaleString("en-IN")}`;

const ExpenseExportModal = ({ open, onClose, allData, selectedIds = new Set() }) => {
  const [dateFilterEnabled, setDateFilterEnabled] = useState(false);
  const [period, setPeriod] = useState(1);
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [isCustom, setIsCustom] = useState(false);
  const [statusFilter, setStatusFilter] = useState("All");
  const [exportScope, setExportScope] = useState("all");

  useEffect(() => {
    if (open) {
      setDateFilterEnabled(false);
      setPeriod(1); setCustomFrom(""); setCustomTo(""); setIsCustom(false);
      setStatusFilter("All");
      setExportScope(selectedIds.size > 0 ? "selected" : "all");
    }
  }, [open, selectedIds.size]);

  if (!open) return null;

  const getFilteredData = () => {
    let data = allData;
    if (exportScope === "selected" && selectedIds.size > 0) {
      data = data.filter((d) => selectedIds.has(d.id));
    }
    if (statusFilter !== "All") {
      data = data.filter((d) => d.status === statusFilter);
    }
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
      data = data.filter((d) => {
        const date = dayjs(d.created_at);
        return date.isValid() && !date.isBefore(from) && !date.isAfter(to);
      });
    }
    return data;
  };

  const previewData = getFilteredData();
  const previewAmount = previewData.reduce((s, d) => s + parseFloat(d.amount || 0), 0);

  const handleDownload = () => {
    if (!previewData.length) { message.warning("No records match the selected filters"); return; }
    const rows = previewData.map((r) => ({
      ID: r.id, Category: r.category, Vendor: r.vendor,
      "Bill Description": r.bill_description, Amount: parseFloat(r.amount || 0),
      "GL Code": r.gl_code || "-", Status: r.status,
      "Bill Date": fmtDate(r.bill_date), "Due Date": fmtDate(r.bill_due_date),
      "Created": fmtDate(r.created_at), "Approved By": r.approved_by_name || "-",
      "SAP Doc": r.sap_doc_number || "-", "SAP PO": r.sap_po_number || "-",
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    ws["!cols"] = Object.keys(rows[0]).map((k) => ({
      wch: Math.max(k.length, ...rows.slice(0, 50).map((r) => String(r[k] || "").length)) + 2,
    }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Expenses");
    const today = dayjs().format("DDMMYYYY");
    let fileName;
    if (!dateFilterEnabled) {
      fileName = `ProdExpenses_All_${today}.xlsx`;
    } else if (isCustom) {
      const fromStr = customFrom ? dayjs(customFrom).format("DDMMYY") : "start";
      const toStr = customTo ? dayjs(customTo).format("DDMMYY") : today;
      fileName = `ProdExpenses_${fromStr}_to_${toStr}.xlsx`;
    } else if (period === 0) {
      fileName = `ProdExpenses_Today_${today}.xlsx`;
    } else if (period < 1) {
      fileName = `ProdExpenses_Last7Days_${today}.xlsx`;
    } else {
      fileName = `ProdExpenses_Last${period}M_${today}.xlsx`;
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
    <Overlay onClick={onClose}>
      <Card onClick={(e) => e.stopPropagation()}>
        <Header>
          <h3>Export Production Expenses</h3>
          <p>Download filtered records as Excel</p>
          <button className="close-btn" onClick={onClose}>&times;</button>
        </Header>
        <Body>
          {selectedIds.size > 0 && (
            <>
              <SectionLabel>Export Scope</SectionLabel>
              <ChipRow>
                <Chip $active={exportScope === "all"} onClick={() => setExportScope("all")}>All Records</Chip>
                <Chip $active={exportScope === "selected"} onClick={() => setExportScope("selected")}>Selected ({selectedIds.size})</Chip>
              </ChipRow>
            </>
          )}
          {/* Date Filter Toggle */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: dateFilterEnabled ? 12 : 20 }}>
            <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 13, fontWeight: 600, color: "#475569" }}>
              <input
                type="checkbox"
                checked={dateFilterEnabled}
                onChange={(e) => setDateFilterEnabled(e.target.checked)}
                style={{ width: 16, height: 16, accentColor: "#059669", cursor: "pointer" }}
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
                {PERIODS.map((p) => (
                  <PeriodChip key={p.months} $active={!isCustom && period === p.months} onClick={() => { setPeriod(p.months); setIsCustom(false); }}>
                    {p.label}<span className="sub">{p.sub}</span>
                  </PeriodChip>
                ))}
              </PeriodGrid>
              <SectionLabel>Or Custom Date Range</SectionLabel>
              <CustomDateRow>
                <input type="date" className="date-input" value={customFrom} onChange={(e) => { setCustomFrom(e.target.value); setIsCustom(true); }} />
                <span className="sep">to</span>
                <input type="date" className="date-input" value={customTo} onChange={(e) => { setCustomTo(e.target.value); setIsCustom(true); }} />
              </CustomDateRow>
            </>
          )}
          <SectionLabel>Status</SectionLabel>
          <ChipRow>
            {STATUS_OPTIONS.map((s) => (
              <Chip key={s} $active={statusFilter === s} onClick={() => setStatusFilter(s)}>
                {s === "All" ? "All Statuses" : s}
              </Chip>
            ))}
          </ChipRow>
          <PreviewBar>
            <div>
              <div className="label">{dateFilterEnabled ? getDateLabel() : "All dates"}</div>
              <div className="value">{previewData.length} records</div>
            </div>
            <div className="right">
              <div className="label">Total Amount</div>
              <div className="value">{fmtCurr(previewAmount)}</div>
            </div>
          </PreviewBar>
        </Body>
        <Footer>
          <DownloadBtn onClick={handleDownload} disabled={previewData.length === 0}>
            <FileExcelOutlined /> Download Excel {previewData.length > 0 && `(${previewData.length})`}
          </DownloadBtn>
        </Footer>
      </Card>
    </Overlay>
  );
};

export default ExpenseExportModal;
