import React, { useState, useEffect, useMemo } from "react";
import { sanitizeMemo, sanitizeLineMemo, sanitizeWithReport, SAP_LIMITS } from "../../../utils/sapTextSanitizer";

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

const JournalPreviewModal = ({
  open,
  theme,
  mode, // 'single' | 'bulk'
  loading,
  previewData,
  onConfirm,
  onCancel,
}) => {
  const [editedReferenceDate, setEditedReferenceDate] = useState("");
  const [editedDueDate, setEditedDueDate] = useState("");
  const [editedTaxDate, setEditedTaxDate] = useState("");
  const [editedMemo, setEditedMemo] = useState("");

  useEffect(() => {
    if (previewData) {
      const today = new Date().toISOString().split("T")[0];
      setEditedReferenceDate(previewData.ReferenceDate || today);
      setEditedDueDate(previewData.DueDate || today);
      setEditedTaxDate(previewData.TaxDate || previewData.ReferenceDate || today);
      setEditedMemo(previewData.Memo || "");
    }
  }, [previewData]);

  const {
    Reference = "",
    ReferenceDate = "",
    DueDate: DueDateVal = "",
    Memo = "",
    JournalEntryLines = [],
    entries = [],
    totalAmount,
    glCodeNote,
    _technicianRemarks,
    _technicianName,
    _serviceCallId,
    _tadaId,
    _customerName,
  } = previewData || {};

  const isBulk = mode === "bulk";

  const totalDebit = JournalEntryLines.reduce((s, l) => s + (l.Debit || 0), 0);
  const totalCredit = JournalEntryLines.reduce((s, l) => s + (l.Credit || 0), 0);

  // Sanitization report for the Memo field
  const memoReport = useMemo(() => sanitizeWithReport(editedMemo || "", SAP_LIMITS.Memo), [editedMemo]);
  const memoLen = (editedMemo || "").length;
  const memoPct = Math.round((memoLen / SAP_LIMITS.Memo) * 100);

  // Sanitize LineMemos for display
  const sanitizedLines = useMemo(() => (JournalEntryLines || []).map((line) => {
    const report = sanitizeWithReport(line.LineMemo || "", SAP_LIMITS.LineMemo);
    return { ...line, sanitizedLineMemo: report.text, lineReport: report };
  }), [JournalEntryLines]);

  if (!open || !previewData) return null;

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
        <h2 style={{ marginTop: 0, marginBottom: "6px" }}>
          Journal Entry Preview
        </h2>
        <p style={{ marginBottom: "16px", color: theme.textColor, opacity: 0.7, fontSize: "13px" }}>
          Review the journal entry before posting to SAP.
        </p>

        {loading ? (
          <div style={{ textAlign: "center", padding: "40px 0" }}>
            <div
              style={{
                display: "inline-block",
                width: "36px",
                height: "36px",
                border: "3px solid #e8e8e8",
                borderTopColor: "#1890ff",
                borderRadius: "50%",
                animation: "spin 0.8s linear infinite",
              }}
            />
            <p style={{ marginTop: "12px", fontSize: "14px" }}>
              Resolving GL codes for {entries.length} technician(s)...
            </p>
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
          </div>
        ) : (
          <>
            {/* Summary fields */}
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
              <div><strong>Reference:</strong> {Reference || "-"}</div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <strong>Reference Date:</strong>
                <input type="date" value={editedReferenceDate} onChange={(e) => setEditedReferenceDate(e.target.value)} style={editableInputStyle} />
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <strong>Due Date:</strong>
                <input type="date" value={editedDueDate} onChange={(e) => setEditedDueDate(e.target.value)} style={editableInputStyle} />
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <strong>Tax Date:</strong>
                <input type="date" value={editedTaxDate} onChange={(e) => setEditedTaxDate(e.target.value)} style={editableInputStyle} />
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <strong>Memo:</strong>
                <input type="text" value={editedMemo} onChange={(e) => setEditedMemo(e.target.value)} style={{ ...editableInputStyle, flex: 1 }} />
                <span style={{ fontSize: 10, fontWeight: 600, flexShrink: 0, color: memoPct > 100 ? "#dc2626" : memoPct > 80 ? "#d97706" : "#94a3b8" }}>
                  {memoLen}/{SAP_LIMITS.Memo}
                </span>
              </div>
              {memoReport.changed && memoReport.warnings.length > 0 && (
                <div style={{ fontSize: 10, color: "#d97706", marginTop: 2, paddingLeft: 58 }}>
                  Auto-corrected: {memoReport.warnings.map(w => w.detail).join(", ")}
                </div>
              )}
            </div>

            {/* Technician remarks (single mode only) */}
            {!isBulk && _technicianRemarks && (
              <div
                style={{
                  backgroundColor: "#f0f9ff",
                  border: "1px solid #bae6fd",
                  borderRadius: "6px",
                  padding: "8px 12px",
                  marginBottom: "12px",
                  fontSize: "12px",
                  color: "#0369a1",
                }}
              >
                <strong>Technician Remarks:</strong> {sanitizeLineMemo(_technicianRemarks)}
                {_technicianRemarks.length > SAP_LIMITS.LineMemo && (
                  <span style={{ color: "#d97706", marginLeft: 6, fontSize: 10 }}>
                    (truncated from {_technicianRemarks.length} to {SAP_LIMITS.LineMemo} chars)
                  </span>
                )}
              </div>
            )}

            {glCodeNote && (
              <div
                style={{
                  backgroundColor: "#fffbe6",
                  border: "1px solid #ffe58f",
                  borderRadius: "6px",
                  padding: "8px 12px",
                  marginBottom: "12px",
                  fontSize: "12px",
                  color: "#8c6d1f",
                }}
              >
                {glCodeNote}
              </div>
            )}

            {/* Exact SAP Payload Preview */}
            <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.3 }}>
              Exact SAP Journal Entry Payload
            </div>
            <div
              style={{
                backgroundColor: theme.backgroundColor,
                borderRadius: "8px",
                padding: "0",
                marginBottom: "16px",
                maxHeight: "320px",
                overflowY: "auto",
                border: `1px solid ${theme.textColor}20`,
              }}
            >
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                <thead>
                  <tr style={{ borderBottom: `2px solid ${theme.textColor}30`, background: `${theme.textColor}08` }}>
                    <th style={{ textAlign: "left", padding: "8px 10px", fontSize: 11 }}>GL Code</th>
                    <th style={{ textAlign: "left", padding: "8px 10px", fontSize: 11 }}>Account Name</th>
                    <th style={{ textAlign: "left", padding: "8px 10px", fontSize: 11 }}>LineMemo <span style={{ fontSize: 9, fontWeight: 400, color: "#94a3b8" }}>(SAP shows first 50)</span></th>
                    <th style={{ textAlign: "right", padding: "8px 10px", fontSize: 11 }}>Debit</th>
                    <th style={{ textAlign: "right", padding: "8px 10px", fontSize: 11 }}>Credit</th>
                  </tr>
                </thead>
                <tbody>
                  {sanitizedLines.map((line, idx) => {
                    const isCredit = line.type === "credit" || (line.Credit && !line.Debit);
                    return (
                      <tr
                        key={idx}
                        style={{
                          borderBottom: `1px solid ${theme.textColor}10`,
                          backgroundColor: line.lineReport?.changed ? "#fffbeb" : isCredit ? "#eff6ff" : "transparent",
                        }}
                      >
                        <td style={{ padding: "8px 10px", fontFamily: "monospace", fontWeight: 600, fontSize: 12 }}>{line.AccountCode}</td>
                        <td style={{ padding: "8px 10px", fontWeight: isCredit ? 600 : 400, color: isCredit ? "#2563eb" : undefined }}>
                          {line.AccountName || "-"}
                        </td>
                        <td style={{ padding: "8px 10px", fontSize: "11px" }}>
                          <div style={{ color: "#374151" }}>{line.sanitizedLineMemo || "-"}</div>
                          <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 2 }}>
                            <span style={{ fontSize: 9, color: "#94a3b8" }}>{(line.sanitizedLineMemo || "").length}/{SAP_LIMITS.LineMemo}</span>
                            {line.lineReport?.changed && (
                              <span style={{ fontSize: 9, color: "#d97706", fontWeight: 600 }}>
                                {line.lineReport.warnings.map(w => w.detail).join(", ")}
                              </span>
                            )}
                          </div>
                        </td>
                        <td style={{ padding: "8px 10px", textAlign: "right", fontFamily: "monospace", fontWeight: 600 }}>
                          {line.Debit ? `₹${line.Debit.toFixed(2)}` : "-"}
                        </td>
                        <td style={{ padding: "8px 10px", textAlign: "right", fontFamily: "monospace", fontWeight: 600, color: isCredit ? "#2563eb" : undefined }}>
                          {line.Credit ? `₹${line.Credit.toFixed(2)}` : "-"}
                        </td>
                      </tr>
                    );
                  })}
                  {/* Totals row */}
                  <tr style={{ fontWeight: "bold", borderTop: `2px solid ${theme.textColor}40`, background: `${theme.textColor}05` }}>
                    <td colSpan={3} style={{ padding: "8px 10px" }}>Total</td>
                    <td style={{ padding: "8px 10px", textAlign: "right", fontFamily: "monospace" }}>₹{totalDebit.toFixed(2)}</td>
                    <td style={{ padding: "8px 10px", textAlign: "right", fontFamily: "monospace" }}>₹{totalCredit.toFixed(2)}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {totalDebit.toFixed(2) !== totalCredit.toFixed(2) && (
              <div
                style={{
                  backgroundColor: "#fff1f0",
                  border: "1px solid #ffa39e",
                  borderRadius: "6px",
                  padding: "8px 12px",
                  marginBottom: "12px",
                  fontSize: "12px",
                  color: "#a8071a",
                }}
              >
                Warning: Debit and Credit totals do not match.
              </div>
            )}
          </>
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
            onClick={() => onConfirm({ ReferenceDate: editedReferenceDate, DueDate: editedDueDate, TaxDate: editedTaxDate, Memo: sanitizeMemo(editedMemo) })}
            disabled={loading}
            style={{
              padding: "8px 20px",
              backgroundColor: loading ? "#a0d911" : "#52c41a",
              color: "white",
              border: "none",
              borderRadius: "6px",
              cursor: loading ? "not-allowed" : "pointer",
              fontSize: "14px",
              opacity: loading ? 0.6 : 1,
            }}
          >
            Confirm & Post to SAP
          </button>
        </div>
      </div>
    </div>
  );
};

export default JournalPreviewModal;
