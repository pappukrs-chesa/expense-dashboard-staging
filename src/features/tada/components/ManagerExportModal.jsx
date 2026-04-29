import React, { useState, useEffect } from "react";
import styled, { keyframes } from "styled-components";
import { FileExcelOutlined } from "@ant-design/icons";
import * as XLSX from "xlsx";
import { message } from "antd";

const fadeIn = keyframes`from { opacity: 0; } to { opacity: 1; }`;
const slideUp = keyframes`from { transform: translateY(40px); opacity: 0; } to { transform: translateY(0); opacity: 1; }`;

const Overlay = styled.div`
  position: fixed; inset: 0;
  background: rgba(15, 23, 42, 0.5);
  backdrop-filter: blur(6px);
  display: flex; align-items: center; justify-content: center;
  z-index: 3000; padding: 24px 16px; overflow-y: auto;
  animation: ${fadeIn} 0.2s ease;
`;

const Card = styled.div`
  background: white; border-radius: 20px; width: 440px; max-width: 92vw;
  max-height: calc(100vh - 48px); display: flex; flex-direction: column;
  box-shadow: 0 25px 60px rgba(0, 0, 0, 0.2), 0 0 0 1px rgba(0,0,0,0.05);
  overflow: hidden; margin: auto;
  animation: ${slideUp} 0.3s cubic-bezier(0.16, 1, 0.3, 1);
`;

const Header = styled.div`
  background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
  padding: 28px 28px 24px; color: white; position: relative; flex-shrink: 0;
  h3 { font-size: 18px; font-weight: 700; margin: 0 0 4px; }
  p { font-size: 13px; opacity: 0.8; margin: 0; }
  .close-btn {
    position: absolute; top: 16px; right: 16px; width: 30px; height: 30px;
    border-radius: 50%; background: rgba(255,255,255,0.15); border: none;
    color: white; font-size: 16px; cursor: pointer;
    display: flex; align-items: center; justify-content: center;
    transition: background 0.15s;
    &:hover { background: rgba(255,255,255,0.3); }
  }
`;

const Body = styled.div`
  padding: 24px 28px 20px; overflow-y: auto; flex: 1;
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
  .sep { font-size: 12px; color: #94a3b8; font-weight: 500; }
`;

const ChipRow = styled.div`
  display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 20px;
`;

const Chip = styled.button`
  padding: 6px 14px; border-radius: 20px;
  border: 1.5px solid ${({ $active }) => $active ? "#4f46e5" : "#e8ecf1"};
  background: ${({ $active }) => $active ? "#eef2ff" : "white"};
  color: ${({ $active }) => $active ? "#4f46e5" : "#64748b"};
  font-size: 12px; font-weight: 500; cursor: pointer; transition: all 0.15s;
  text-transform: capitalize;
  &:hover { border-color: #c7d2fe; background: #f8f7ff; }
`;

const PreviewBar = styled.div`
  background: linear-gradient(135deg, #f8fafc, #f1f5f9);
  border: 1px solid #e2e8f0; border-radius: 12px;
  padding: 16px 20px; margin-bottom: 20px;
  display: flex; justify-content: space-between; align-items: center;
  .label { font-size: 12px; color: #94a3b8; }
  .value { font-size: 18px; font-weight: 800; color: #0f172a; letter-spacing: -0.3px; }
  .right { text-align: right; }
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

const Footer = styled.div`
  padding: 0 28px 24px; flex-shrink: 0;
`;

const PERIODS = [
  { label: "Today", sub: "Current day", months: 0 },
  { label: "1 Week", sub: "Last 7 days", months: 0.25 },
  { label: "1 Month", sub: "Last 30 days", months: 1 },
  { label: "2 Months", sub: "Last 60 days", months: 2 },
  { label: "3 Months", sub: "Last 90 days", months: 3 },
  { label: "6 Months", sub: "Last 180 days", months: 6 },
];

const STATION_OPTIONS = ["All", "inStation", "outStation"];

const formatDate = (d) => {
  if (!d) return "-";
  return new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

const ManagerExportModal = ({ open, onClose, allData, selectedRowIds = [] }) => {
  const [dateFilterEnabled, setDateFilterEnabled] = useState(false);
  const [period, setPeriod] = useState(1);
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [isCustom, setIsCustom] = useState(false);
  const [stationFilter, setStationFilter] = useState("All");
  const [exportScope, setExportScope] = useState("all");

  useEffect(() => {
    if (open) {
      setDateFilterEnabled(false);
      setPeriod(1); setCustomFrom(""); setCustomTo(""); setIsCustom(false);
      setStationFilter("All");
      setExportScope(selectedRowIds.length > 0 ? "selected" : "all");
    }
  }, [open, selectedRowIds.length]);

  if (!open) return null;

  const getFilteredData = () => {
    let data = [...allData];

    if (exportScope === "selected" && selectedRowIds.length > 0) {
      data = data.filter((d) => selectedRowIds.includes(d.TadaID));
    }

    if (stationFilter !== "All") {
      data = data.filter((d) => d.StationType === stationFilter);
    }

    if (dateFilterEnabled) {
      const now = new Date();
      let from, to;
      if (isCustom) {
        from = customFrom ? new Date(customFrom) : new Date(0);
        from.setHours(0, 0, 0, 0);
        to = customTo ? new Date(customTo) : new Date(now);
        to.setHours(23, 59, 59, 999);
        if (from > to) { [from, to] = [to, from]; }
      } else if (period === 0) {
        from = new Date(now); from.setHours(0, 0, 0, 0);
        to = new Date(now); to.setHours(23, 59, 59, 999);
      } else if (period < 1) {
        from = new Date(now); from.setDate(from.getDate() - 7); from.setHours(0, 0, 0, 0);
        to = new Date(now); to.setHours(23, 59, 59, 999);
      } else {
        from = new Date(now); from.setMonth(from.getMonth() - period); from.setHours(0, 0, 0, 0);
        to = new Date(now); to.setHours(23, 59, 59, 999);
      }

      data = data.filter((d) => {
        const date = new Date(d.CreatedAt);
        return !isNaN(date) && date >= from && date <= to;
      });
    }

    return data;
  };

  const previewData = getFilteredData();
  const previewAmount = previewData.reduce((s, d) => s + (parseFloat(d.TotalAmount) || 0), 0);

  const handleDownload = () => {
    if (!previewData.length) { message.warning("No records match the selected filters"); return; }

    const rows = previewData.map((c) => ({
      "TADA ID": c.TadaID,
      "Service Call ID": c.ServiceCallID || "-",
      "Technician ID": c.TechnicianID || "-",
      "Technician Name": c.TechnicianName || "-",
      "Station Type": c.StationType === "outStation" ? "Out Station" : c.StationType === "inStation" ? "In Station" : c.StationType || "-",
      "Visit Date": formatDate(c.VisitDate),
      "Amount": c.TotalAmount || 0,
      "GL Code": c.GLCode || c.gl_code || "-",
      "Remarks": c.Remarks || "-",
      "Status": c.ClaimStatus || "-",
      "Created": formatDate(c.CreatedAt),
      "Manager": c.ManagerName || "-",
      "Source DB": c.SourceDB || "-",
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    ws["!cols"] = Object.keys(rows[0]).map((k) => ({
      wch: Math.max(k.length, ...rows.map((r) => String(r[k] || "").length).slice(0, 50)) + 2,
    }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Waiting TADA Claims");

    const today = new Date().toISOString().split("T")[0];
    let datePart;
    if (!dateFilterEnabled) {
      datePart = `All_${today}`;
    } else if (isCustom) {
      const fromStr = customFrom || "start";
      const toStr = customTo || today;
      datePart = `${fromStr.replace(/-/g, "")}_to_${toStr.replace(/-/g, "")}`;
    } else if (period === 0) {
      datePart = `Today_${today}`;
    } else if (period < 1) {
      datePart = `Last7Days_${today}`;
    } else {
      datePart = `Last${period}M_${today}`;
    }
    XLSX.writeFile(wb, `TADA_Waiting_${datePart}.xlsx`);
    message.success(`Downloaded ${previewData.length} waiting claims`);
    onClose();
  };

  const getDateLabel = () => {
    const fmt = (d) => new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
    const fmtFull = (d) => new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    if (isCustom) {
      const fromLabel = customFrom ? fmt(customFrom) : "Start";
      const toLabel = customTo ? fmtFull(customTo) : fmtFull(new Date());
      return `${fromLabel} \u2013 ${toLabel}`;
    }
    if (period === 0) return `Today \u2013 ${fmtFull(new Date())}`;
    if (period < 1) {
      const from = new Date(); from.setDate(from.getDate() - 7);
      return `${fmt(from)} \u2013 ${fmtFull(new Date())}`;
    }
    const from = new Date(); from.setMonth(from.getMonth() - period);
    return `${fmt(from)} \u2013 ${fmtFull(new Date())}`;
  };

  return (
    <Overlay onClick={onClose}>
      <Card onClick={(e) => e.stopPropagation()}>
        <Header>
          <h3>Export Waiting Claims</h3>
          <p>Download waiting TADA claims as Excel</p>
          <button className="close-btn" onClick={onClose}>&times;</button>
        </Header>
        <Body>
          {selectedRowIds.length > 0 && (
            <>
              <SectionLabel>Export Scope</SectionLabel>
              <ChipRow>
                <Chip $active={exportScope === "all"} onClick={() => setExportScope("all")}>All Records</Chip>
                <Chip $active={exportScope === "selected"} onClick={() => setExportScope("selected")}>
                  Selected ({selectedRowIds.length})
                </Chip>
              </ChipRow>
            </>
          )}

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

          <SectionLabel>Station Type</SectionLabel>
          <ChipRow>
            {STATION_OPTIONS.map((s) => (
              <Chip key={s} $active={stationFilter === s} onClick={() => setStationFilter(s)}>
                {s === "All" ? "All Types" : s === "inStation" ? "In Station" : "Out Station"}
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
              <div className="value">{`\u20B9${previewAmount.toLocaleString("en-IN")}`}</div>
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

export default ManagerExportModal;
