import React from "react";
import {
  Modal,
  ModalContent,
  ModalHeader,
  CloseButton,
  BillInfo,
  Button,
  POButton,
  ModalActions,
} from "../ExpensesProduction.styles";
import { formatCurrency, formatDate } from "../utils/expenseUtils";

const Row = ({ label, value, color }) => (
  <p>
    <strong>{label}:</strong>{" "}
    <span style={{ color: color || "inherit" }}>{value}</span>
  </p>
);

const POPreviewModal = ({ visible, preview, loading, onClose, onConfirm }) => {
  if (!visible || !preview) return null;

  const { expense, sap, validation } = preview;

  return (
    <Modal>
      <ModalContent style={{ maxWidth: "520px" }}>
        <ModalHeader>
          <h2>Review Before Creating Purchase Order</h2>
          <CloseButton onClick={onClose}>&times;</CloseButton>
        </ModalHeader>

        {/* Expense Details */}
        <h4 style={{ fontSize: "13px", fontWeight: 700, margin: "0 0 6px", color: "#374151" }}>
          Expense Details
        </h4>
        <BillInfo>
          <Row label="ID" value={`#${expense.id}`} />
          <Row label="Category" value={expense.category} />
          <Row label="Amount" value={formatCurrency(expense.amount)} />
          <Row label="Bill Date" value={formatDate(expense.bill_date)} />
          <Row label="Vendor" value={expense.vendor || "—"} />
          <Row label="Description" value={expense.bill_description || "—"} />
          <Row label="Bills Attached" value={expense.billCount || 0} />
          <Row label="Status" value={expense.status} />
        </BillInfo>

        {/* SAP PO Details */}
        <h4 style={{ fontSize: "13px", fontWeight: 700, margin: "14px 0 6px", color: "#374151" }}>
          SAP Purchase Order Details
        </h4>
        <BillInfo style={{ background: "#fefce8", border: "1px solid #fde68a" }}>
          <Row label="SAP Endpoint" value={sap.endpoint} color="#92400e" />
          <Row label="Doc Type" value={sap.docType} />
          <Row label="Vendor Card Code" value={sap.vendorCardCode || "NOT SET"}
            color={sap.vendorSource === "vendors_table" ? "#059669" : "#ef4444"} />
          {sap.vendorSource === "no_card_code" && (
            <p style={{ fontSize: "11px", color: "#ef4444", margin: "-4px 0 4px" }}>
              Vendor exists but has no SAP card code — assign one in Vendors page
            </p>
          )}
          {sap.vendorSource === "not_found" && (
            <p style={{ fontSize: "11px", color: "#ef4444", margin: "-4px 0 4px" }}>
              Vendor not found in database — add it in Vendors page
            </p>
          )}
          <Row label="GL Code (Account)" value={sap.glCode || "NOT SET"}
            color={sap.glCode ? "#059669" : "#ef4444"} />
          {sap.glSource && (
            <p style={{ fontSize: "11px", color: sap.glSource === "fallback" ? "#f59e0b" : "#6b7280", margin: "-4px 0 4px" }}>
              Source: {sap.glSource === "expense_categories" ? "Categories table" : sap.glSource === "fallback" ? "Fallback (set GL in Categories page)" : sap.glSource}
            </p>
          )}
          <Row label="Doc Date" value={formatDate(sap.docDate)} />
          <Row label="Line Total" value={formatCurrency(sap.lineTotal)} />
          <Row label="Tax Code" value={sap.taxCode} />
          <Row label="Currency" value={sap.currency} />
          <Row label="BPLID" value={sap.bplId} />
          <Row label="Location Code" value={sap.locationCode} />
          <Row label="Item Description" value={sap.itemDescription} />
          <Row label="Comments" value={sap.comments} />
        </BillInfo>

        {/* Validation Warnings */}
        {!validation.canCreate && (
          <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: "6px", padding: "8px 12px", marginTop: "10px", fontSize: "12px" }}>
            <strong style={{ color: "#dc2626" }}>Cannot create PO:</strong>
            <ul style={{ margin: "4px 0 0", paddingLeft: "18px", color: "#991b1b" }}>
              {!validation.isApproved && <li>Expense is not approved (status: {expense.status})</li>}
              {validation.alreadyHasPO && <li>Purchase Order already created</li>}
              {!validation.hasGlCode && <li>No GL code set for category &quot;{expense.category}&quot; — set it in Categories page</li>}
              {!validation.hasVendorCardCode && validation.vendorExistsButNoCode && (
                <li>Vendor &quot;{expense.vendor}&quot; exists but has no SAP card code — assign one in Vendors page</li>
              )}
              {!validation.hasVendorCardCode && !validation.vendorExistsButNoCode && (
                <li>Vendor &quot;{expense.vendor || 'none'}&quot; not found — add it in Vendors page</li>
              )}
            </ul>
          </div>
        )}

        {validation.canCreate && !validation.billValid && (
          <div style={{ background: "#fffbeb", border: "1px solid #fde68a", borderRadius: "6px", padding: "8px 12px", marginTop: "10px", fontSize: "12px", color: "#92400e" }}>
            <strong>Warning:</strong> This category requires a bill but none is attached.
          </div>
        )}

        {validation.canCreate && !validation.hasVendorCardCode && (
          <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: "6px", padding: "8px 12px", marginTop: "10px", fontSize: "12px", color: "#dc2626" }}>
            <strong>Error:</strong> No SAP card code found for this vendor. Assign a card code in the Vendors page before creating a PO.
          </div>
        )}

        <ModalActions>
          <Button onClick={onClose} style={{ background: "#6b7280" }}>
            Cancel
          </Button>
          <POButton
            onClick={onConfirm}
            disabled={loading || !validation.canCreate}
            style={{ padding: "8px 20px", fontSize: "13px" }}
          >
            {loading ? "Creating..." : "Confirm & Create PO"}
          </POButton>
        </ModalActions>
      </ModalContent>
    </Modal>
  );
};

export default POPreviewModal;
