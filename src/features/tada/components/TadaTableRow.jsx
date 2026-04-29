import React from "react";
import { Button, Tooltip } from "antd";
import Checkbox from "@mui/material/Checkbox";
import { useNavigate, useLocation } from "react-router-dom";
import { hasFiles } from "../utils/tadaUtils";
import dayjs from "dayjs";

const STATUS_COLORS = {
  paid: "#10b981", draft: "#eab308", waiting: "#f59e0b",
  manager_approved: "#3b82f6", manager_rejected: "#ef4444",
  accounts_approved: "#14b8a6", accounts_rejected: "#ef4444",
};

const formatStatus = (s) =>
  (s || "Unknown").split("_").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");

const TadaTableRow = ({
  tada,
  selectedRowIds,
  handleRowCheckboxChange,
  handlePaymentStatusChange,
  handleApprove,
  handleReject,
  approvingIds,
  rejectingIds,
  openModal,
  readOnly = false,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const basePath = location.pathname.startsWith("/tada-lifecycle") ? "/tada-lifecycle" : "/tada-approval";

  const isAccountsApproved = tada.claim_status === "accounts_approved" || tada.claim_status === "paid";
  const isManagerApproved = tada.claim_status === "manager_approved";
  const isRejected = tada.claim_status === "manager_rejected" || tada.claim_status === "accounts_rejected";
  const isSelected = selectedRowIds.includes(tada.id);
  const statusColor = STATUS_COLORS[tada.claim_status] || "#9ca3af";

  const rowBg = isRejected ? "rgba(239,68,68,0.04)"
    : isAccountsApproved ? "rgba(16,185,129,0.04)"
    : isSelected ? "rgba(79,70,229,0.04)"
    : undefined;

  return (
    <tr
      onClick={() => navigate(`${basePath}/${tada.id}`, { state: { tada } })}
      style={{ background: rowBg }}
    >
      <td style={{ textAlign: "center", padding: "4px 4px" }} onClick={(e) => e.stopPropagation()}>
        <Checkbox
          size="small"
          checked={isSelected}
          onChange={(e) => { e.stopPropagation(); handleRowCheckboxChange(tada.id); }}
        />
      </td>
      <td style={{ fontWeight: 600, color: "#4f46e5", fontSize: 11 }}>
        <Tooltip title={tada.service_id} placement="top">{tada.service_id}</Tooltip>
      </td>
      <td style={{ fontWeight: 500, maxWidth: 110 }}>
        <Tooltip title={tada.technician_name} placement="top"><span style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis" }}>{tada.technician_name}</span></Tooltip>
      </td>
      <td style={{ fontSize: 11, color: "#6b7280", fontFamily: "monospace" }}>
        {tada.hr_employee_code || <span style={{ color: "#d1d5db" }}>-</span>}
      </td>
      <td style={{ fontSize: 11, color: "#6b7280", fontFamily: "monospace" }}>
        {tada.gl_code && tada.gl_code !== "-" ? tada.gl_code : <span style={{ color: "#d1d5db" }}>-</span>}
      </td>
      <td style={{ color: "#6b7280", maxWidth: 110 }}>
        <Tooltip title={tada.customer_name || "-"} placement="top"><span style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis" }}>{tada.customer_name || "-"}</span></Tooltip>
      </td>
      <td style={{ color: "#6b7280", fontSize: 11 }}>
        <Tooltip title={tada.visit_date ? dayjs(tada.visit_date).format("DD MMM YYYY") : "-"} placement="top">{tada.visit_date ? dayjs(tada.visit_date).format("DD MMM") : "-"}</Tooltip>
      </td>
      <td style={{ color: "#6b7280", fontSize: 11 }}>
        <Tooltip title={tada.created_date ? dayjs(tada.created_date).format("DD MMM YYYY") : "-"} placement="top">{tada.created_date ? dayjs(tada.created_date).format("DD MMM") : "-"}</Tooltip>
      </td>
      <td>
        <span style={{
          fontSize: 10, fontWeight: 600, padding: "2px 6px", borderRadius: 4,
          background: tada.call_station_status === "outStation" ? "#fef3c7" : "#dbeafe",
          color: tada.call_station_status === "outStation" ? "#92400e" : "#1e40af",
        }}>
          {tada.call_station_status === "outStation" ? "Out" : "In"}
        </span>
      </td>
      <td style={{ fontWeight: 700, color: "#1a1a2e", fontSize: 11 }}>
        <Tooltip title={`\u20B9${Number(tada.value || 0).toLocaleString("en-IN")}`} placement="top">{`\u20B9${Number(tada.value || 0).toLocaleString("en-IN")}`}</Tooltip>
      </td>
      <td>
        <Tooltip title={formatStatus(tada.claim_status)} placement="top">
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 10.5, fontWeight: 500 }}>
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: statusColor, flexShrink: 0 }} />
            {formatStatus(tada.claim_status)}
          </span>
        </Tooltip>
      </td>
      <td>
        <Tooltip title={tada.payment_status === "paid" ? "Paid via Bulk Pay" : "Use Bulk Pay to process payment"}>
          <span style={{
            display: "inline-block", padding: "1px 6px", borderRadius: 4, fontSize: 10, fontWeight: 600,
            background: tada.payment_status === "paid" ? "#f0fdf4" : "#fefce8",
            color: tada.payment_status === "paid" ? "#16a34a" : "#a16207",
            border: `1px solid ${tada.payment_status === "paid" ? "#bbf7d0" : "#fde68a"}`,
          }}>
            {tada.payment_status === "paid" ? "Paid" : "Unpaid"}
          </span>
        </Tooltip>
      </td>
      <td style={{ fontSize: 10, color: "#9ca3af" }}>
        <Tooltip title={tada.sap_doc_number || tada.sapDocEntry || "-"} placement="top">
          <span>
          {(() => {
            if (tada.sap_doc_number && typeof tada.sap_doc_number === "string" && tada.sap_doc_number.includes(",")) {
              return tada.sap_doc_number.split(",").map((s) => s.trim()).filter(Boolean).pop() || "-";
            }
            return tada.sap_doc_number && tada.sap_doc_number !== "-" ? tada.sap_doc_number : tada.sapDocEntry || "-";
          })()}
          </span>
        </Tooltip>
      </td>

      {!readOnly && (
        <td onClick={(e) => e.stopPropagation()}>
          {hasFiles(tada) ? (
            <button
              onClick={(e) => { e.stopPropagation(); openModal(tada); }}
              style={{
                border: "1px solid #e5e7eb", borderRadius: 5, background: "white", padding: "2px 6px",
                fontSize: 10, fontWeight: 500, color: "#4f46e5", cursor: "pointer", transition: "all 0.15s",
              }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#4f46e5"; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = "#e5e7eb"; }}
            >
              View
            </button>
          ) : (
            <span style={{ color: "#d1d5db", fontSize: 11 }}>-</span>
          )}
        </td>
      )}

      {!readOnly && (
        <td onClick={(e) => e.stopPropagation()}>
          {isAccountsApproved ? (
            <span style={{ fontSize: 11, fontWeight: 600, color: "#10b981" }}>Approved</span>
          ) : isRejected ? (
            <span style={{ fontSize: 11, fontWeight: 600, color: "#ef4444" }}>Rejected</span>
          ) : isManagerApproved ? (
            <Tooltip title="Select checkbox and use Bulk Approve">
              <span style={{ fontSize: 10, fontWeight: 600, color: "#3b82f6" }}>Select & Bulk</span>
            </Tooltip>
          ) : (
            <span style={{ fontSize: 11, fontWeight: 500, color: "#f59e0b" }}>Waiting</span>
          )}
        </td>
      )}
    </tr>
  );
};

export default TadaTableRow;
