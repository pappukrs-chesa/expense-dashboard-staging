import React, { useRef } from "react";
import styled from "styled-components";
import Checkbox from "@mui/material/Checkbox";
import TadaTableRow from "./TadaTableRow";
import TadaCardView from "./TadaCardView";
import useIsMobile from "../../../shared/hooks/useIsMobile";
import TableScrollNav from "../../../shared/components/TableScrollNav/TableScrollNav";

const Card = styled.div`
  background: white;
  border: 1px solid #e8ecf1;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);

  table {
    width: 100%;
    border-collapse: collapse;
    table-layout: auto;
  }

  thead th {
    background: #f8fafc;
    border-bottom: 1px solid #e8ecf1;
    padding: 8px 6px;
    font-size: 10px;
    font-weight: 700;
    color: #64748b;
    text-transform: uppercase;
    letter-spacing: 0.3px;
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
    &.sort-asc::after { content: " \\2191"; color: #4f46e5; font-weight: 800; }
    &.sort-desc::after { content: " \\2193"; color: #4f46e5; font-weight: 800; }
  }

  tbody tr {
    border-bottom: 1px solid #f1f5f9;
    transition: background 0.1s;
    cursor: pointer;
    &:hover { background: #f8faff; }
    &:last-child { border-bottom: none; }
  }

  tbody td {
    padding: 6px 6px;
    font-size: 11.5px;
    color: #334155;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    vertical-align: middle;
    max-width: 140px;
  }
`;

const TadaTable = ({
  currentData,
  sortConfig,
  handleSort,
  selectedRowIds,
  handleSelectAllChange,
  handleRowCheckboxChange,
  handlePaymentStatusChange,
  handleApprove,
  handleReject,
  approvingIds,
  rejectingIds,
  openModal,
  readOnly = false,
}) => {
  const isMobile = useIsMobile(768);
  const scrollRef = useRef(null);

  if (isMobile) {
    return (
      <TadaCardView
        currentData={currentData}
        selectedRowIds={selectedRowIds}
        handleSelectAllChange={handleSelectAllChange}
        handleRowCheckboxChange={handleRowCheckboxChange}
        handlePaymentStatusChange={handlePaymentStatusChange}
        handleApprove={handleApprove}
        handleReject={handleReject}
        approvingIds={approvingIds}
        rejectingIds={rejectingIds}
        openModal={openModal}
        readOnly={readOnly}
      />
    );
  }

  const sc = (key) => {
    if (sortConfig.key !== key) return "sortable";
    return `sortable ${sortConfig.direction === "ascending" ? "sort-asc" : "sort-desc"}`;
  };

  return (
    <>
      <Card ref={scrollRef} style={{ overflowX: "auto" }}>
        <table>
          <thead>
            <tr>
              <th style={{ width: 30, textAlign: "center", padding: "6px 4px" }}>
                <Checkbox
                  size="small"
                  checked={currentData.length > 0 && selectedRowIds.length === currentData.length}
                  indeterminate={selectedRowIds.length > 0 && selectedRowIds.length < currentData.length}
                  onChange={handleSelectAllChange}
                />
              </th>
              <th className={sc("service_id")} onClick={() => handleSort("service_id")}>SC ID</th>
              <th className={sc("technician_name")} onClick={() => handleSort("technician_name")}>Technician</th>
              <th className={sc("hr_employee_code")} onClick={() => handleSort("hr_employee_code")}>Emp Code</th>
              <th className={sc("gl_code")} onClick={() => handleSort("gl_code")}>GL Code</th>
              <th className={sc("customer_name")} onClick={() => handleSort("customer_name")}>Customer</th>
              <th className={sc("visit_date")} onClick={() => handleSort("visit_date")}>Visit</th>
              <th className={sc("created_date")} onClick={() => handleSort("created_date")}>Requested</th>
              <th className={sc("call_station_status")} onClick={() => handleSort("call_station_status")}>Station</th>
              <th className={sc("value")} onClick={() => handleSort("value")}>Amount</th>
              <th className={sc("claim_status")} onClick={() => handleSort("claim_status")}>Status</th>
              <th className={sc("payment_status")} onClick={() => handleSort("payment_status")}>Payment</th>
              <th className={sc("sap_doc_number")} onClick={() => handleSort("sap_doc_number")}>SAP</th>
              {!readOnly && <th>Bill</th>}
              {!readOnly && <th>Action</th>}
            </tr>
          </thead>
          <tbody>
            {currentData.map((tada) => (
              <TadaTableRow
                key={tada.id}
                tada={tada}
                selectedRowIds={selectedRowIds}
                handleRowCheckboxChange={handleRowCheckboxChange}
                handlePaymentStatusChange={handlePaymentStatusChange}
                handleApprove={handleApprove}
                handleReject={handleReject}
                approvingIds={approvingIds}
                rejectingIds={rejectingIds}
                openModal={openModal}
                readOnly={readOnly}
              />
            ))}
          </tbody>
        </table>
      </Card>
      <TableScrollNav scrollRef={scrollRef} />
    </>
  );
};

export default TadaTable;
