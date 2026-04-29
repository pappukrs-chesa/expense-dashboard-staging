import React, { useRef, useState, useMemo, useCallback } from "react";
import { Table, TableWrapper, StatusBadge, Button, POButton, InvoiceButton, PaymentButton, PaidBadge } from "../ExpensesProduction.styles";
import { formatCurrency, formatDate } from "../utils/expenseUtils";
import ExpenseCardView from "./ExpenseCardView";
import useIsMobile from "../../../shared/hooks/useIsMobile";
import TableScrollNav from "../../../shared/components/TableScrollNav/TableScrollNav";

const ActionCell = ({ row, approvingIds, processingIds, onApprove, onCreatePO, onPostInvoice, onMakePayment }) => {
  const isProcessing = processingIds?.has(row.id);
  switch (row.status) {
    case "waiting":
      return <Button onClick={() => onApprove(row)} disabled={approvingIds.has(row.id)}>{approvingIds.has(row.id) ? "..." : "Approve"}</Button>;
    case "approved":
      return <POButton onClick={() => onCreatePO(row)} disabled={isProcessing}>{isProcessing ? "..." : "Create PO"}</POButton>;
    case "POCreated":
      return <InvoiceButton onClick={() => onPostInvoice(row)} disabled={isProcessing}>{isProcessing ? "..." : "Post Invoice"}</InvoiceButton>;
    case "PostedToSAP":
      return <PaymentButton onClick={() => onMakePayment(row)} disabled={isProcessing}>Payment</PaymentButton>;
    case "paid":
      return <PaidBadge>Paid</PaidBadge>;
    default:
      return <span style={{ color: "#cbd5e1" }}>—</span>;
  }
};

const ExpenseTable = ({ data, approvingIds, processingIds, onViewBill, onApprove, onCreatePO, onPostInvoice, onMakePayment }) => {
  const isMobile = useIsMobile(768);
  const scrollRef = useRef(null);
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState(null);

  const handleSort = (key) => {
    if (sortKey === key) {
      if (sortDir === "asc") setSortDir("desc");
      else { setSortKey(null); setSortDir(null); }
    } else { setSortKey(key); setSortDir("asc"); }
  };

  const sortedData = useMemo(() => {
    if (!sortKey || !sortDir) return data;
    return [...data].sort((a, b) => {
      let valA, valB;
      if (sortKey === "amount") { valA = parseFloat(a.amount) || 0; valB = parseFloat(b.amount) || 0; }
      else { valA = a[sortKey] ? new Date(a[sortKey]).getTime() : 0; valB = b[sortKey] ? new Date(b[sortKey]).getTime() : 0; }
      return sortDir === "asc" ? valA - valB : valB - valA;
    });
  }, [data, sortKey, sortDir]);

  if (isMobile) {
    return (
      <ExpenseCardView
        data={data} approvingIds={approvingIds} processingIds={processingIds}
        onViewBill={onViewBill} onApprove={onApprove} onCreatePO={onCreatePO}
        onPostInvoice={onPostInvoice} onMakePayment={onMakePayment}
      />
    );
  }

  const sc = (key) => ({
    cursor: "pointer", userSelect: "none",
    color: sortKey === key ? "#0f172a" : undefined,
  });

  const arrow = (key) => sortKey === key
    ? <span style={{ color: "#4f46e5", fontWeight: 800, marginLeft: 3 }}>{sortDir === "asc" ? "\u2191" : "\u2193"}</span>
    : <span style={{ opacity: 0.3, marginLeft: 3 }}>{"\u2195"}</span>;

  return (
    <>
    <TableWrapper ref={scrollRef}>
      <Table>
        <thead>
          <tr>
            <th style={{ width: 45 }}>ID</th>
            <th>Category</th>
            <th style={{ maxWidth: 160 }}>Description</th>
            <th style={sc("amount")} onClick={() => handleSort("amount")}>Amount{arrow("amount")}</th>
            <th>Vendor</th>
            <th style={sc("bill_date")} onClick={() => handleSort("bill_date")}>Bill Date{arrow("bill_date")}</th>
            <th>Status</th>
            <th>SAP</th>
            <th>Bill</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {sortedData.length === 0 ? (
            <tr>
              <td colSpan="10" style={{ textAlign: "center", padding: "40px 14px" }}>
                <div style={{ fontSize: 30, marginBottom: 8, opacity: 0.2 }}>&#128203;</div>
                <div style={{ fontSize: 13, fontWeight: 600, color: "#475569" }}>No expenses found</div>
              </td>
            </tr>
          ) : (
            sortedData.map((row) => (
              <tr key={row.id}>
                <td style={{ color: "#64748b", fontSize: 12 }}>{row.id}</td>
                <td style={{ fontSize: 12 }}>
                  <span style={{ padding: "1px 6px", background: "#f1f5f9", borderRadius: 4, color: "#475569", fontSize: 11 }}>
                    {row.category}
                  </span>
                </td>
                <td style={{ maxWidth: 160, overflow: "hidden", textOverflow: "ellipsis", fontSize: 12, color: "#64748b" }}>
                  {row.bill_description || "-"}
                </td>
                <td style={{ fontWeight: 700, color: "#0f172a", fontVariantNumeric: "tabular-nums" }}>{formatCurrency(row.amount)}</td>
                <td style={{ fontWeight: 500, fontSize: 12 }}>{row.vendor || <span style={{ color: "#cbd5e1" }}>—</span>}</td>
                <td style={{ color: "#64748b", fontSize: 12 }}>{formatDate(row.bill_date)}</td>
                <td><StatusBadge status={row.status}>{row.status}</StatusBadge></td>
                <td>
                  {(row.po_doc_entry || row.sap_doc_number) ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: 0, fontSize: 10, lineHeight: 1.4 }}>
                      {row.po_doc_entry && <span style={{ fontWeight: 600, color: "#d97706" }}>PO:{row.po_doc_entry}</span>}
                      {row.sap_doc_number && <span style={{ fontWeight: 600, color: "#059669" }}>Inv:{row.sap_doc_number}</span>}
                      {row.payment_doc_entry && <span style={{ color: "#7c3aed" }}>Pay:{row.payment_doc_entry}</span>}
                    </div>
                  ) : (
                    <span style={{ color: "#cbd5e1", fontSize: 11 }}>—</span>
                  )}
                </td>
                <td>
                  <Button onClick={() => onViewBill(row)} style={{ padding: "3px 10px", fontSize: 11 }}>View</Button>
                </td>
                <td>
                  <ActionCell
                    row={row} approvingIds={approvingIds} processingIds={processingIds}
                    onApprove={onApprove} onCreatePO={onCreatePO} onPostInvoice={onPostInvoice} onMakePayment={onMakePayment}
                  />
                </td>
              </tr>
            ))
          )}
        </tbody>
      </Table>
    </TableWrapper>
    <TableScrollNav scrollRef={scrollRef} />
    </>
  );
};

export default ExpenseTable;
