import React, { useState, useEffect } from "react";

const editableInputStyle = {
  backgroundColor: "#f0f9ff",
  border: "1px solid #91d5ff",
  borderRadius: "4px",
  padding: "4px 8px",
  fontSize: "13px",
  color: "#1a1a1a",
  outline: "none",
  width: "auto",
};

const PaymentPreviewModal = ({
  open,
  theme,
  mode, // 'single' | 'bulk'
  previewData,
  onConfirm,
  onCancel,
}) => {
  const [editedDocDate, setEditedDocDate] = useState("");
  const [editedRemarks, setEditedRemarks] = useState("");

  useEffect(() => {
    if (previewData) {
      const today = new Date().toISOString().split("T")[0];
      setEditedDocDate(previewData.date || today);
      setEditedRemarks(previewData.remarks || "");
    }
  }, [previewData]);

  if (!open || !previewData) return null;

  const isBulk = mode === "bulk";
  const {
    utrNumber,
    bankGLCode,
    bankName,
    database,
    // single-mode fields
    technicianName,
    technicianGLCode,
    amount,
    serviceCallId,
    date,
    remarks,
    // bulk-mode fields
    entries = [],
    totalAmount,
  } = previewData;

  const purpleAccent = "#722ed1";

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(0, 0, 0, 0.5)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        zIndex: 2000,
      }}
    >
      <div
        style={{
          backgroundColor: theme.cardBackground,
          color: theme.textColor,
          borderRadius: "12px",
          padding: "30px",
          maxWidth: isBulk ? "750px" : "600px",
          width: "90%",
          maxHeight: "85vh",
          overflowY: "auto",
          boxShadow: "0 10px 40px rgba(0, 0, 0, 0.3)",
        }}
      >
        {/* Header */}
        <h2 style={{ marginTop: 0, marginBottom: "6px", color: purpleAccent }}>
          Payment Preview
        </h2>
        <p style={{ marginBottom: "16px", color: theme.textColor, opacity: 0.7, fontSize: "13px" }}>
          Review the vendor payment before posting to SAP.
        </p>

        {/* Shared info: UTR + Bank */}
        <div
          style={{
            backgroundColor: theme.backgroundColor,
            borderRadius: "8px",
            padding: "12px 16px",
            marginBottom: "16px",
            fontSize: "13px",
            lineHeight: "1.8",
          }}
        >
          <div><strong>UTR Number:</strong> {utrNumber || "-"}</div>
          <div><strong>Bank:</strong> {bankName || "-"} <span style={{ fontFamily: "monospace", opacity: 0.7 }}>({bankGLCode || "-"})</span></div>
          <div><strong>Database:</strong> {database || "-"}</div>
          {!isBulk && (
            <>
              <div style={{ marginTop: "8px", borderTop: `1px solid ${theme.textColor}15`, paddingTop: "8px" }}>
                <strong>Technician:</strong> {technicianName || "-"}
              </div>
              <div><strong>Technician GL:</strong> <span style={{ fontFamily: "monospace" }}>{technicianGLCode || "-"}</span></div>
              <div><strong>Service Call:</strong> {serviceCallId || "-"}</div>
              <div><strong>Amount:</strong> <span style={{ fontWeight: "bold", color: purpleAccent }}>&#8377;{parseFloat(amount || 0).toFixed(2)}</span></div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <strong>Doc Date:</strong>
                <input type="date" value={editedDocDate} onChange={(e) => setEditedDocDate(e.target.value)} style={editableInputStyle} />
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <strong>Remarks:</strong>
                <input type="text" value={editedRemarks} onChange={(e) => setEditedRemarks(e.target.value)} style={{ ...editableInputStyle, flex: 1 }} />
              </div>
            </>
          )}
          {isBulk && (
            <>
              <div style={{ marginTop: "8px", borderTop: `1px solid ${theme.textColor}15`, paddingTop: "8px" }}>
                <strong>Total Payments:</strong> {entries.length} &nbsp;|&nbsp;
                <strong>Total Amount:</strong> <span style={{ fontWeight: "bold", color: purpleAccent }}>&#8377;{parseFloat(totalAmount || 0).toFixed(2)}</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "8px" }}>
                <strong>Doc Date:</strong>
                <input type="date" value={editedDocDate} onChange={(e) => setEditedDocDate(e.target.value)} style={editableInputStyle} />
                <span style={{ fontSize: "11px", opacity: 0.6 }}>Applies to all {entries.length} entries</span>
              </div>
            </>
          )}
        </div>

        {/* Bulk: Payments table */}
        {isBulk && entries.length > 0 && (
          <div
            style={{
              backgroundColor: theme.backgroundColor,
              borderRadius: "8px",
              padding: "12px",
              marginBottom: "16px",
              maxHeight: "320px",
              overflowY: "auto",
            }}
          >
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
              <thead>
                <tr style={{ borderBottom: `2px solid ${theme.textColor}30` }}>
                  <th style={{ textAlign: "left", padding: "8px" }}>TADA ID</th>
                  <th style={{ textAlign: "left", padding: "8px" }}>Technician</th>
                  <th style={{ textAlign: "left", padding: "8px" }}>Service Call</th>
                  <th style={{ textAlign: "right", padding: "8px" }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry, idx) => (
                  <tr
                    key={idx}
                    style={{ borderBottom: `1px solid ${theme.textColor}10` }}
                  >
                    <td style={{ padding: "8px" }}>{entry.tadaId}</td>
                    <td style={{ padding: "8px" }}>{entry.technicianName || "-"}</td>
                    <td style={{ padding: "8px" }}>{entry.serviceCallId || "-"}</td>
                    <td style={{ padding: "8px", textAlign: "right" }}>
                      &#8377;{parseFloat(entry.amount || 0).toFixed(2)}
                    </td>
                  </tr>
                ))}
                {/* Total row */}
                <tr style={{ fontWeight: "bold", borderTop: `2px solid ${theme.textColor}40` }}>
                  <td style={{ padding: "8px" }} colSpan={3}>Total</td>
                  <td style={{ padding: "8px", textAlign: "right", color: purpleAccent }}>
                    &#8377;{parseFloat(totalAmount || 0).toFixed(2)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {/* Footer */}
        <div
          style={{
            display: "flex",
            gap: "10px",
            justifyContent: "flex-end",
            marginTop: "8px",
          }}
        >
          <button
            onClick={onCancel}
            style={{
              padding: "8px 20px",
              backgroundColor: "#8c8c8c",
              color: "white",
              border: "none",
              borderRadius: "6px",
              cursor: "pointer",
              fontSize: "14px",
            }}
          >
            Cancel
          </button>
          <button
            onClick={() => onConfirm({ docDate: editedDocDate, dueDate: editedDocDate, remarks: editedRemarks })}
            style={{
              padding: "8px 20px",
              backgroundColor: purpleAccent,
              color: "white",
              border: "none",
              borderRadius: "6px",
              cursor: "pointer",
              fontSize: "14px",
            }}
          >
            Confirm & Post to SAP
          </button>
        </div>
      </div>
    </div>
  );
};

export default PaymentPreviewModal;
