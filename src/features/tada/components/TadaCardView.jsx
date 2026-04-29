import React from "react";
import { Button, Tooltip } from "antd";
import { Label } from "semantic-ui-react";
import Checkbox from "@mui/material/Checkbox";
import { useNavigate, useLocation } from "react-router-dom";
import styled from "styled-components";
import { getStatusColor, hasFiles } from "../utils/tadaUtils";

const CardList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 10px;
`;

const Card = styled.div`
  background: ${({ theme }) => theme.cardBackground || "#fff"};
  border-radius: 10px;
  padding: 14px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.07);
  border-left: 4px solid ${({ $borderColor }) => $borderColor || "#e0e0e0"};
  cursor: pointer;
  transition: box-shadow 0.2s;

  &:active {
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.1);
  }
`;

const CardHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 10px;
`;

const CardHeaderLeft = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  flex: 1;
  min-width: 0;
`;

const TechName = styled.div`
  font-weight: 600;
  font-size: 15px;
  color: ${({ theme }) => theme.textColor};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const Amount = styled.div`
  font-weight: 700;
  font-size: 16px;
  color: #1890ff;
  white-space: nowrap;
  flex-shrink: 0;
`;

const FieldGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px 12px;
  margin-bottom: 10px;
`;

const Field = styled.div`
  font-size: 13px;
  color: ${({ theme }) => theme.textColor};
  line-height: 1.5;
`;

const FieldLabel = styled.span`
  color: #8c8c8c;
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.3px;
  display: block;
`;

const FieldValue = styled.span`
  font-weight: 500;
  display: block;
  word-break: break-word;
`;

const StatusRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 10px;
`;

const ActionRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  padding-top: 10px;
  border-top: 1px solid #f0f2f5;
`;

const formatDate = (dateStr) => {
  if (!dateStr) return "-";
  return new Date(dateStr).toLocaleDateString("en-GB");
};

const formatStatus = (status) => {
  if (!status) return "Unknown";
  return status
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
};

const TadaCardView = ({
  currentData,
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
  const navigate = useNavigate();
  const location = useLocation();
  const basePath = location.pathname.startsWith("/tada-lifecycle") ? "/tada-lifecycle" : "/tada-approval";

  const getBorderColor = (tada) => {
    const isRejected =
      tada.claim_status === "manager_rejected" ||
      tada.claim_status === "accounts_rejected";
    const isApproved =
      tada.claim_status === "accounts_approved" ||
      tada.claim_status === "paid";
    if (isRejected) return "#f5222d";
    if (isApproved) return "#52c41a";
    if (tada.claim_status === "manager_approved") return "#1890ff";
    return "#faad14";
  };

  return (
    <CardList>
      {/* Select All row */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 6,
          padding: "4px 0",
        }}
      >
        <Checkbox
          size="small"
          checked={
            currentData.length > 0 &&
            selectedRowIds.length === currentData.length
          }
          indeterminate={
            selectedRowIds.length > 0 &&
            selectedRowIds.length < currentData.length
          }
          onChange={handleSelectAllChange}
        />
        <span style={{ fontSize: 13, color: "#8c8c8c" }}>
          Select All ({selectedRowIds.length}/{currentData.length})
        </span>
      </div>

      {currentData.map((tada) => {
        const isAccountsApproved =
          tada.claim_status === "accounts_approved" ||
          tada.claim_status === "paid";
        const isManagerApproved = tada.claim_status === "manager_approved";
        const isRejected =
          tada.claim_status === "manager_rejected" ||
          tada.claim_status === "accounts_rejected";

        const sapDoc = (() => {
          if (
            tada.sap_doc_number &&
            typeof tada.sap_doc_number === "string" &&
            tada.sap_doc_number.includes(",")
          ) {
            const parts = tada.sap_doc_number
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean);
            return parts[parts.length - 1] || "-";
          }
          if (tada.sap_doc_number && tada.sap_doc_number !== "-")
            return tada.sap_doc_number;
          return tada.sapDocEntry || "-";
        })();

        return (
          <Card
            key={tada.id}
            $borderColor={getBorderColor(tada)}
            onClick={() =>
              navigate(`${basePath}/${tada.id}`, { state: { tada } })
            }
            style={
              selectedRowIds.includes(tada.id)
                ? { background: "rgba(24, 144, 255, 0.05)" }
                : undefined
            }
          >
            <CardHeader>
              <CardHeaderLeft>
                <div onClick={(e) => e.stopPropagation()}>
                  <Checkbox
                    size="small"
                    checked={selectedRowIds.includes(tada.id)}
                    onChange={(e) => {
                      e.stopPropagation();
                      handleRowCheckboxChange(tada.id);
                    }}
                    style={{ padding: 2, cursor: "pointer" }}
                  />
                </div>
                <TechName>{tada.technician_name}</TechName>
              </CardHeaderLeft>
              <Amount>{tada.value}</Amount>
            </CardHeader>

            <FieldGrid>
              <Field>
                <FieldLabel>Service ID</FieldLabel>
                <FieldValue>{tada.service_id}</FieldValue>
              </Field>
              <Field>
                <FieldLabel>Tech ID</FieldLabel>
                <FieldValue>{tada.technician_id}</FieldValue>
              </Field>
              <Field>
                <FieldLabel>GL Code</FieldLabel>
                <FieldValue>{tada.gl_code || "-"}</FieldValue>
              </Field>
              <Field>
                <FieldLabel>Station</FieldLabel>
                <FieldValue>{tada.call_station_status}</FieldValue>
              </Field>
              <Field>
                <FieldLabel>Visit Date</FieldLabel>
                <FieldValue>{formatDate(tada.visit_date)}</FieldValue>
              </Field>
              <Field>
                <FieldLabel>Requested</FieldLabel>
                <FieldValue>{formatDate(tada.created_date)}</FieldValue>
              </Field>
              <Field>
                <FieldLabel>SAP Doc</FieldLabel>
                <FieldValue>{sapDoc}</FieldValue>
              </Field>
              <Field>
                <FieldLabel>Approved</FieldLabel>
                <FieldValue>{formatDate(tada.approval_date)}</FieldValue>
              </Field>
            </FieldGrid>

            {tada.remarks && (
              <Field style={{ marginBottom: 10 }}>
                <FieldLabel>Remarks</FieldLabel>
                <FieldValue
                  style={{
                    whiteSpace: "normal",
                    fontSize: 12,
                    color: "#595959",
                  }}
                >
                  {tada.remarks}
                </FieldValue>
              </Field>
            )}

            <StatusRow>
              <Label
                color={getStatusColor(tada.claim_status)}
                size="small"
                style={{ margin: 0 }}
              >
                {formatStatus(tada.claim_status)}
              </Label>

              <Tooltip title={tada.payment_status === "paid" ? "Paid via Bulk Pay" : "Use Bulk Pay to process payment"}>
                <span style={{
                  display: "inline-block", padding: "3px 10px", borderRadius: 6, fontSize: 12, fontWeight: 600,
                  background: tada.payment_status === "paid" ? "#f0fdf4" : "#fefce8",
                  color: tada.payment_status === "paid" ? "#16a34a" : "#a16207",
                  border: `1px solid ${tada.payment_status === "paid" ? "#bbf7d0" : "#fde68a"}`,
                }}>
                  {tada.payment_status === "paid" ? "Paid" : "Unpaid"}
                </span>
              </Tooltip>
            </StatusRow>

            {!readOnly && (
              <ActionRow onClick={(e) => e.stopPropagation()}>
                {hasFiles(tada) ? (
                  <Button
                    size="small"
                    onClick={(e) => {
                      e.stopPropagation();
                      openModal(tada);
                    }}
                    style={{
                      backgroundColor: "#1890ff",
                      color: "white",
                      border: "none",
                      borderRadius: "6px",
                      fontWeight: 500,
                      fontSize: "12px",
                      padding: "4px 12px",
                      boxShadow: "0 2px 4px rgba(24, 144, 255, 0.3)",
                    }}
                  >
                    View Bill
                  </Button>
                ) : (
                  <span style={{ color: "#bfbfbf", fontSize: 12 }}>No Bill</span>
                )}

                {isAccountsApproved ? (
                  <Button
                    size="small"
                    style={{
                      backgroundColor: "#52c41a",
                      color: "white",
                      border: "none",
                      borderRadius: "6px",
                      fontWeight: 500,
                      fontSize: "12px",
                      padding: "4px 12px",
                      pointerEvents: "none",
                    }}
                  >
                    Approved
                  </Button>
                ) : isRejected ? (
                  <Button
                    size="small"
                    style={{
                      backgroundColor: "#f5222d",
                      color: "white",
                      border: "none",
                      borderRadius: "6px",
                      fontWeight: 500,
                      fontSize: "12px",
                      padding: "4px 12px",
                      pointerEvents: "none",
                    }}
                  >
                    Rejected
                  </Button>
                ) : isManagerApproved ? (
                  <Tooltip title="Select row checkbox and use Bulk Approve to proceed">
                    <span style={{ fontSize: 11, fontWeight: 600, color: "#3b82f6", cursor: "default" }}>Select & Bulk Approve</span>
                  </Tooltip>
                ) : (
                  <Button
                    size="small"
                    style={{
                      backgroundColor: "#faad14",
                      color: "white",
                      border: "none",
                      borderRadius: "6px",
                      fontWeight: 500,
                      fontSize: "12px",
                      padding: "4px 12px",
                      pointerEvents: "none",
                    }}
                  >
                    Waiting
                  </Button>
                )}
              </ActionRow>
            )}
          </Card>
        );
      })}
    </CardList>
  );
};

export default TadaCardView;
