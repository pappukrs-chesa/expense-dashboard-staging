import React from "react";
import styled from "styled-components";
import { StatusBadge, Button, POButton, InvoiceButton, PaymentButton, PaidBadge } from "../ExpensesProduction.styles";
import { formatCurrency, formatDate } from "../utils/expenseUtils";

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
`;

const CardHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 10px;
`;

const CardTitle = styled.div`
  font-weight: 600;
  font-size: 15px;
  color: ${({ theme }) => theme.textColor};
`;

const CardId = styled.span`
  font-size: 12px;
  color: #8c8c8c;
  font-weight: 400;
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

const getBorderColor = (status) => {
  switch (status) {
    case "approved":
      return "#1890ff";
    case "POCreated":
      return "#f59e0b";
    case "PostedToSAP":
      return "#8b5cf6";
    case "paid":
    case "completed":
      return "#52c41a";
    case "rejected":
      return "#f5222d";
    default:
      return "#faad14";
  }
};

const CardActionButton = ({ row, approvingIds, processingIds, onApprove, onCreatePO, onPostInvoice, onMakePayment }) => {
  const isProcessing = processingIds?.has(row.id);

  switch (row.status) {
    case "waiting":
      return (
        <Button onClick={() => onApprove(row)} disabled={approvingIds.has(row.id)}>
          {approvingIds.has(row.id) ? "Approving..." : "Approve"}
        </Button>
      );
    case "approved":
      return (
        <POButton onClick={() => onCreatePO(row)} disabled={isProcessing}>
          {isProcessing ? "Creating..." : "Create PO"}
        </POButton>
      );
    case "POCreated":
      return (
        <InvoiceButton onClick={() => onPostInvoice(row)} disabled={isProcessing}>
          {isProcessing ? "Posting..." : "Post Invoice"}
        </InvoiceButton>
      );
    case "PostedToSAP":
      return (
        <PaymentButton onClick={() => onMakePayment(row)} disabled={isProcessing}>
          Make Payment
        </PaymentButton>
      );
    case "paid":
      return <PaidBadge>Paid</PaidBadge>;
    default:
      return null;
  }
};

const ExpenseCardView = ({ data, approvingIds, processingIds, onViewBill, onApprove, onCreatePO, onPostInvoice, onMakePayment }) => {
  if (data.length === 0) {
    return (
      <div style={{ textAlign: "center", padding: "20px", color: "#8c8c8c" }}>
        No expenses found
      </div>
    );
  }

  return (
    <CardList>
      {data.map((row) => (
        <Card key={row.id} $borderColor={getBorderColor(row.status)}>
          <CardHeader>
            <CardTitle>
              {row.category} <CardId>#{row.id}</CardId>
            </CardTitle>
            <Amount>{formatCurrency(row.amount)}</Amount>
          </CardHeader>

          <FieldGrid>
            <Field>
              <FieldLabel>Vendor</FieldLabel>
              <FieldValue>{row.vendor || "-"}</FieldValue>
            </Field>
            <Field>
              <FieldLabel>Bill Date</FieldLabel>
              <FieldValue>{formatDate(row.bill_date)}</FieldValue>
            </Field>
            <Field>
              <FieldLabel>Due Date</FieldLabel>
              <FieldValue>{formatDate(row.bill_due_date)}</FieldValue>
            </Field>
            {row.bill_description && (
              <Field style={{ gridColumn: "1 / -1" }}>
                <FieldLabel>Description</FieldLabel>
                <FieldValue style={{ whiteSpace: "normal", fontSize: 12, color: "#595959" }}>
                  {row.bill_description}
                </FieldValue>
              </Field>
            )}
          </FieldGrid>

          <StatusRow>
            <StatusBadge status={row.status}>{row.status}</StatusBadge>
            {row.po_doc_entry && (
              <span style={{ fontSize: 12, fontWeight: 600, color: "#d97706" }}>
                PO: {row.po_doc_entry}
              </span>
            )}
            {row.sap_doc_number && (
              <span style={{ fontSize: 12, fontWeight: 600, color: "#059669" }}>
                Inv: {row.sap_doc_number}
              </span>
            )}
            {row.payment_doc_entry && (
              <span style={{ fontSize: 11, color: "#7c3aed" }}>
                Pay#{row.payment_doc_entry}
              </span>
            )}
            {row.utr_number && (
              <span style={{ fontSize: 11, color: "#6b7280" }}>
                UTR: {row.utr_number}
              </span>
            )}
          </StatusRow>

          <ActionRow>
            <Button onClick={() => onViewBill(row)}>View Bills</Button>
            <CardActionButton
              row={row}
              approvingIds={approvingIds}
              processingIds={processingIds}
              onApprove={onApprove}
              onCreatePO={onCreatePO}
              onPostInvoice={onPostInvoice}
              onMakePayment={onMakePayment}
            />
          </ActionRow>
        </Card>
      ))}
    </CardList>
  );
};

export default ExpenseCardView;
