import React, { useState, useEffect } from "react";
import {
  Modal,
  ModalContent,
  ModalHeader,
  CloseButton,
  BillInfo,
  Button,
  InvoiceButton,
  FormGroup,
  ModalActions,
} from "../ExpensesProduction.styles";
import { formatCurrency, formatDate } from "../utils/expenseUtils";

const Row = ({ label, value, color }) => (
  <p>
    <strong>{label}:</strong>{" "}
    <span style={{ color: color || "inherit" }}>{value}</span>
  </p>
);

const InvoicePreviewModal = ({ visible, preview, loading, onClose, onConfirm }) => {
  const [editedDocDate, setEditedDocDate] = useState("");

  useEffect(() => {
    if (preview?.sap?.docDate) {
      setEditedDocDate(preview.sap.docDate);
    } else {
      setEditedDocDate(new Date().toISOString().split("T")[0]);
    }
  }, [preview]);

  if (!visible || !preview) return null;

  const { expense, sap, validation } = preview;

  return (
    <Modal>
      <ModalContent style={{ maxWidth: "520px" }}>
        <ModalHeader>
          <h2>Review Before Posting to SAP</h2>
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

        {/* PO Linkage */}
        {preview.po?.hasPO && (
          <>
            <h4 style={{ fontSize: "13px", fontWeight: 700, margin: "14px 0 6px", color: "#374151" }}>
              Linked Purchase Order
            </h4>
            <BillInfo style={{ background: "#fefce8", border: "1px solid #fde68a" }}>
              <Row label="PO DocEntry" value={preview.po.poDocEntry} color="#d97706" />
              <Row label="PO DocNum" value={preview.po.poDocNum} color="#d97706" />
              <p style={{ fontSize: "11px", color: "#92400e", margin: "4px 0 0" }}>
                Invoice will be linked to this PO via BaseType/BaseEntry
              </p>
            </BillInfo>
          </>
        )}

        {/* SAP Posting Details */}
        <h4 style={{ fontSize: "13px", fontWeight: 700, margin: "14px 0 6px", color: "#374151" }}>
          SAP Invoice Details
        </h4>
        <BillInfo style={{ background: "#f0f9ff", border: "1px solid #bae6fd" }}>
          <Row label="Vendor Card Code" value={sap.vendorCardCode || "NOT SET"}
            color={sap.vendorSource === "not_found" ? "#ef4444" : "#059669"} />
          {sap.vendorSource === "not_found" && (
            <p style={{ fontSize: "11px", color: "#ef4444", margin: "-4px 0 4px" }}>
              No SAP card code found for this vendor — assign one in Vendors page
            </p>
          )}
          <Row label="GL Code (Account)" value={sap.glCode || "NOT SET"}
            color={sap.glCode ? "#059669" : "#ef4444"} />
          {sap.glSource && (
            <p style={{ fontSize: "11px", color: sap.glSource === "fallback" ? "#f59e0b" : "#6b7280", margin: "-4px 0 4px" }}>
              Source: {sap.glSource === "expense_categories" ? "Categories table" : sap.glSource === "fallback" ? "Fallback (set GL in Categories page)" : sap.glSource}
            </p>
          )}
          <p style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <strong>Doc Date:</strong>
            <input
              type="date"
              value={editedDocDate}
              onChange={(e) => setEditedDocDate(e.target.value)}
              style={{
                backgroundColor: "#f0f9ff",
                border: "1px solid #91d5ff",
                borderRadius: "4px",
                padding: "4px 8px",
                fontSize: "13px",
                color: "#1a1a1a",
                outline: "none",
              }}
            />
          </p>
          <Row label="Line Total" value={formatCurrency(sap.lineTotal)} />
          <Row label="Tax Code" value={sap.taxCode} />
          <Row label="Currency" value={sap.currency} />
          <Row label="Item Description" value={sap.itemDescription} />
        </BillInfo>

        {/* Validation Warnings */}
        {!validation.canPost && (
          <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: "6px", padding: "8px 12px", marginTop: "10px", fontSize: "12px" }}>
            <strong style={{ color: "#dc2626" }}>Cannot post:</strong>
            <ul style={{ margin: "4px 0 0", paddingLeft: "18px", color: "#991b1b" }}>
              {!validation.isApproved && <li>Expense is not approved (status: {expense.status})</li>}
              {!validation.hasPO && <li>Service Purchase Order not created — create PO first</li>}
              {validation.alreadyPosted && <li>Already posted to SAP</li>}
              {!validation.hasGlCode && <li>No GL code set for category "{expense.category}" — set it in Categories page</li>}
              {!validation.hasVendorCardCode && <li>No SAP card code for vendor — assign one in Vendors page</li>}
            </ul>
          </div>
        )}

        {validation.canPost && !validation.billValid && (
          <div style={{ background: "#fffbeb", border: "1px solid #fde68a", borderRadius: "6px", padding: "8px 12px", marginTop: "10px", fontSize: "12px", color: "#92400e" }}>
            <strong>Warning:</strong> This category requires a bill but none is attached.
          </div>
        )}

        <ModalActions>
          <Button onClick={onClose} style={{ background: "#6b7280" }}>
            Cancel
          </Button>
          <InvoiceButton
            onClick={() => onConfirm({ docDate: editedDocDate })}
            disabled={loading || !validation.canPost}
          >
            {loading ? "Posting..." : "Confirm & Post to SAP"}
          </InvoiceButton>
        </ModalActions>
      </ModalContent>
    </Modal>
  );
};

export default InvoicePreviewModal;
