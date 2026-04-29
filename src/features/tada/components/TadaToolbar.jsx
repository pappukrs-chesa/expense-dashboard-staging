import React from "react";
import { DatePicker, Input } from "antd";
import styled from "styled-components";
import { TitleContainer, ActionButton, PrimaryActionButton, SuccessActionButton } from "../TadaStatus.styles";

const ToolbarRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  gap: 10px;

  @media (max-width: 768px) {
    flex-direction: column;
    align-items: stretch;
  }
`;

const ToolbarLeft = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;

  .record-count {
    font-size: 13px;
    font-weight: 500;
    color: #64748b;
  }
  .record-count strong {
    color: #0f172a;
    font-weight: 700;
  }
`;

const ToolbarRight = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;

  @media (max-width: 768px) {
    justify-content: flex-start;
  }

  @media (max-width: 575.98px) {
    gap: 6px;
  }
`;

const StyledSearch = styled(Input.Search)`
  max-width: 220px;

  .ant-input {
    border-radius: 8px !important;
    border-color: #e2e8f0 !important;
    font-size: 13px !important;
  }

  .ant-input-search-button {
    border-radius: 0 8px 8px 0 !important;
  }

  @media (max-width: 575.98px) {
    max-width: 100%;
    width: 100% !important;
  }
`;

const StyledRangePicker = styled(DatePicker.RangePicker)`
  .ant-picker {
    border-radius: 8px !important;
    border-color: #e2e8f0 !important;
  }

  @media (max-width: 575.98px) {
    width: 100% !important;
  }
`;

const Divider = styled.span`
  width: 1px;
  height: 24px;
  background: #e2e8f0;
  flex-shrink: 0;

  @media (max-width: 768px) {
    display: none;
  }
`;

const RefreshBtn = styled.button`
  padding: 5px 14px;
  border-radius: 8px;
  border: none;
  background: linear-gradient(135deg, #4f46e5, #6366f1);
  color: white;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;
  flex-shrink: 0;

  &:hover {
    background: linear-gradient(135deg, #4338ca, #4f46e5);
    box-shadow: 0 2px 8px rgba(79, 70, 229, 0.3);
  }
`;

const BulkActions = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;

  @media (max-width: 575.98px) {
    width: 100%;
    gap: 6px;
  }
`;

const DEFAULT_STATUS_OPTIONS = [
  { value: "all", label: "All Status" },
  { value: "manager_approved", label: "Manager Approved" },
  { value: "accounts_approved", label: "Accounts Approved" },
  { value: "accounts_rejected", label: "Accounts Rejected" },
  { value: "paid", label: "Paid" },
];

const STATUS_CHIP_COLORS = {
  draft: { bg: "#fefce8", border: "#fef08a", color: "#a16207", dot: "#eab308" },
  waiting: { bg: "#fff7ed", border: "#fed7aa", color: "#c2410c", dot: "#f97316" },
  manager_approved: { bg: "#eff6ff", border: "#bfdbfe", color: "#2563eb", dot: "#3b82f6" },
  manager_rejected: { bg: "#fef2f2", border: "#fecaca", color: "#dc2626", dot: "#ef4444" },
  accounts_approved: { bg: "#f0fdf4", border: "#bbf7d0", color: "#16a34a", dot: "#22c55e" },
  accounts_rejected: { bg: "#fef2f2", border: "#fecaca", color: "#dc2626", dot: "#ef4444" },
  paid: { bg: "#ecfdf5", border: "#86efac", color: "#15803d", dot: "#10b981" },
};

const ChipBar = styled.div`
  display: flex; gap: 6px; flex-wrap: wrap; padding: 0 0 8px;
`;
const StatusChip = styled.button`
  display: flex; align-items: center; gap: 5px;
  padding: 5px 12px; border-radius: 20px; font-size: 12px; font-weight: 600;
  cursor: pointer; transition: all 0.15s; border: 1.5px solid;
  background: ${({ $active, $colors }) => $active ? ($colors?.bg || "#f1f5f9") : "white"};
  border-color: ${({ $active, $colors }) => $active ? ($colors?.border || "#cbd5e1") : "#e2e8f0"};
  color: ${({ $active, $colors }) => $active ? ($colors?.color || "#334155") : "#64748b"};
  &:hover { border-color: ${({ $colors }) => $colors?.border || "#cbd5e1"}; background: ${({ $colors }) => $colors?.bg || "#f8fafc"}; }
`;
const ChipDot = styled.span`
  width: 7px; height: 7px; border-radius: 50%;
  background: ${({ $color }) => $color || "#94a3b8"};
`;
const ChipCount = styled.span`
  font-weight: 800; min-width: 14px; text-align: center;
`;
const AllChip = styled.button`
  padding: 5px 14px; border-radius: 20px; font-size: 12px; font-weight: 600;
  cursor: pointer; transition: all 0.15s; border: 1.5px solid;
  background: ${({ $active }) => $active ? "#f1f5f9" : "white"};
  border-color: ${({ $active }) => $active ? "#94a3b8" : "#e2e8f0"};
  color: ${({ $active }) => $active ? "#0f172a" : "#64748b"};
  &:hover { border-color: #94a3b8; background: #f8fafc; }
`;

const TadaToolbar = ({
  currentData,
  filteredData,
  allData = [],
  fetchApprovedTadaClaims,
  statusFilter,
  setStatusFilter,
  statusOptions = DEFAULT_STATUS_OPTIONS,
  dateRange,
  setDateRange,
  handleApplyDateFilter,
  filteredByDate,
  clearDateFilter,
  exportToExcel,
  selectedRowIds,
  handleMultiApprove,
  showBulkPaymentButton,
  handleBulkPayment,
  showBulkApproveButton,
  excelPastePaymentCount,
  onExcelPastePayment,
  bulkPayLoading = false,
  bulkJournalCount,
  onBulkJournal,
  bulkJournalLoading = false,
  searchTerm = "",
  onSearchChange,
}) => {
  // Compute status counts from allData (unfiltered)
  const statusCounts = {};
  (allData || []).forEach((item) => {
    const s = (item.claim_status || "").toLowerCase();
    if (s) statusCounts[s] = (statusCounts[s] || 0) + 1;
  });

  return (
    <TitleContainer>
      {/* Status filter chips */}
      <ChipBar>
        <AllChip $active={statusFilter === "all"} onClick={() => setStatusFilter("all")}>
          All <ChipCount>{allData.length}</ChipCount>
        </AllChip>
        {statusOptions.filter((s) => s.value !== "all").map((s) => {
          const colors = STATUS_CHIP_COLORS[s.value] || {};
          const count = statusCounts[s.value] || 0;
          return (
            <StatusChip
              key={s.value}
              $active={statusFilter === s.value}
              $colors={colors}
              onClick={() => setStatusFilter(statusFilter === s.value ? "all" : s.value)}
            >
              <ChipDot $color={colors.dot} />
              {s.label} <ChipCount>{count}</ChipCount>
            </StatusChip>
          );
        })}
      </ChipBar>
      <ToolbarRow>
        <ToolbarLeft>
          <span className="record-count">
            Showing <strong>{currentData.length}</strong> of <strong>{filteredData.length}</strong>
          </span>
        </ToolbarLeft>
        <ToolbarRight>
          <RefreshBtn onClick={fetchApprovedTadaClaims}>
            Refresh
          </RefreshBtn>
          <Divider />
          {onSearchChange && (
            <StyledSearch
              placeholder="Search SC ID, technician, customer..."
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
              onSearch={onSearchChange}
              allowClear
              size="middle"
            />
          )}
          <Divider />
          <StyledRangePicker
            onChange={(dates) => setDateRange(dates)}
            value={dateRange}
            size="middle"
          />
          <ActionButton onClick={handleApplyDateFilter}>Apply</ActionButton>
          {filteredByDate && (
            <ActionButton onClick={clearDateFilter}>Clear</ActionButton>
          )}
          <Divider />
          {selectedRowIds.length > 0 ? (
            <BulkActions>
              {/* Old approve flow — replaced by Bulk Approve (spreadsheet) */}
              {/* {showBulkApproveButton && (
                <SuccessActionButton onClick={handleMultiApprove}>
                  Approve {selectedRowIds.length} Selected
                </SuccessActionButton>
              )} */}
              {/* Old bulk payment — replaced by Bulk Pay (spreadsheet) */}
              {/* {showBulkPaymentButton && (
                <PrimaryActionButton onClick={handleBulkPayment}>
                  Bulk Payment ({selectedRowIds.length})
                </PrimaryActionButton>
              )} */}
              {onBulkJournal && (
                <PrimaryActionButton onClick={onBulkJournal} disabled={bulkJournalLoading} style={{ background: "#1e40af", opacity: bulkJournalLoading ? 0.7 : 1 }}>
                  {bulkJournalLoading ? "Loading..." : `Bulk Approve (${selectedRowIds.length})`}
                </PrimaryActionButton>
              )}
              {onExcelPastePayment && (
                <PrimaryActionButton onClick={onExcelPastePayment} disabled={bulkPayLoading} style={{ background: "#7c3aed", opacity: bulkPayLoading ? 0.7 : 1 }}>
                  {bulkPayLoading ? "Loading..." : `Bulk Pay (${selectedRowIds.length})`}
                </PrimaryActionButton>
              )}
              <ActionButton onClick={exportToExcel}>
                Export ({selectedRowIds.length})
              </ActionButton>
            </BulkActions>
          ) : (
            <BulkActions>
              {bulkJournalCount > 0 && onBulkJournal && (
                <PrimaryActionButton onClick={onBulkJournal} disabled={bulkJournalLoading} style={{ background: "#1e40af", opacity: bulkJournalLoading ? 0.7 : 1 }}>
                  {bulkJournalLoading ? "Loading..." : `Bulk Approve (${bulkJournalCount})`}
                </PrimaryActionButton>
              )}
              {excelPastePaymentCount > 0 && onExcelPastePayment && (
                <PrimaryActionButton onClick={onExcelPastePayment} disabled={bulkPayLoading} style={{ background: "#7c3aed", opacity: bulkPayLoading ? 0.7 : 1 }}>
                  {bulkPayLoading ? "Loading..." : `Bulk Pay (${excelPastePaymentCount})`}
                </PrimaryActionButton>
              )}
              <ActionButton onClick={exportToExcel}>Export</ActionButton>
            </BulkActions>
          )}
        </ToolbarRight>
      </ToolbarRow>
    </TitleContainer>
  );
};

export default TadaToolbar;
