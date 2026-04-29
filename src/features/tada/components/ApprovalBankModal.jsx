import React, { useMemo } from "react";
import { sanitizeForSAP, sanitizeMemo, buildLineMemo, buildJournalMemo, SAP_LIMITS } from "../../../utils/sapTextSanitizer";

const ApprovalBankModal = ({
  open,
  theme,
  tada,
  records,
  selectedBank,
  setSelectedBank,
  loadingBanks,
  bankAccounts,
  onConfirm,
  onCancel,
}) => {
  const isMultiMode = Array.isArray(records) && records.length > 0;

  // Build SAP payload preview for single mode (updates live as bank is selected)
  const sapPreview = useMemo(() => {
    if (isMultiMode || !tada) return null;

    const hrCode = tada.hr_employee_code;
    const techName = tada.technician_name || "Technician";
    const sapDisplayName = hrCode ? `${hrCode}-${techName}` : techName;
    const amount = parseFloat(tada.value || tada.total_amount || 0);
    const claimRemarks = tada.remarks || "";
    const debitGL = tada.gl_code && tada.gl_code !== "-" ? tada.gl_code : "36512";

    const selectedBankObj = bankAccounts.find(
      (b) => b.code === selectedBank || b.value === selectedBank
    );
    const bankGL = selectedBankObj?.code || selectedBankObj?.value || selectedBank || "—";
    const bankName = selectedBankObj?.name || selectedBankObj?.label || "Select bank...";

    const memo = sanitizeMemo(buildJournalMemo({
      tadaId: tada.id, displayName: sapDisplayName,
      serviceCallId: tada.service_id, remarks: claimRemarks,
    }));
    const lineMemo = buildLineMemo({
      customerName: tada.customer_name || sapDisplayName,
      serviceCallId: tada.service_id, tadaId: tada.id,
    });

    return {
      sapDisplayName, amount, debitGL, bankGL, bankName, memo, lineMemo, claimRemarks,
    };
  }, [tada, selectedBank, bankAccounts, isMultiMode]);

  if (!open || (!tada && !isMultiMode)) return null;

  const totalAmount = isMultiMode
    ? records.reduce((sum, r) => sum + parseFloat(r.value || r.total_amount || 0), 0)
    : 0;

  const thStyle = { textAlign: "left", padding: "6px 8px", fontSize: 11, fontWeight: 700, color: theme.textColor, opacity: 0.7, borderBottom: `2px solid ${theme.textColor}25` };
  const tdStyle = { padding: "6px 8px", fontSize: 12, borderBottom: `1px solid ${theme.textColor}08` };
  const monoStyle = { fontFamily: "'Consolas','SF Mono',monospace", fontWeight: 600, fontSize: 11 };

  return (
    <div
      style={{
        position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: "rgba(0, 0, 0, 0.5)",
        display: "flex", justifyContent: "center", alignItems: "center", zIndex: 2000,
      }}
    >
      <div
        style={{
          backgroundColor: theme.cardBackground, color: theme.textColor,
          borderRadius: "12px", padding: "24px 28px",
          maxWidth: isMultiMode ? "700px" : "660px", width: "92%",
          maxHeight: "85vh", overflowY: "auto",
          boxShadow: "0 10px 40px rgba(0, 0, 0, 0.3)",
        }}
      >
        <h2 style={{ marginTop: 0, marginBottom: "6px", fontSize: 17 }}>
          {isMultiMode
            ? `Approve ${records.length} Selected Records`
            : "Approve & Create Journal Entry"}
        </h2>
        <p style={{ marginBottom: "14px", color: theme.textColor, fontSize: "13px", opacity: 0.65 }}>
          Select bank account, then review the exact SAP payload below.
        </p>

        {/* Bank selection — moved up for single mode */}
        <div style={{ marginBottom: 16 }}>
          <label style={{ display: "block", marginBottom: "6px", fontWeight: 600, fontSize: "13px" }}>
            Bank Account (Credit GL Code) *
          </label>
          <select
            value={selectedBank}
            onChange={(e) => setSelectedBank(e.target.value)}
            disabled={loadingBanks}
            style={{
              width: "100%", padding: "10px", border: "1px solid #d9d9d9", borderRadius: "6px",
              fontSize: "14px", boxSizing: "border-box",
              backgroundColor: theme.backgroundColor, color: theme.textColor,
              opacity: loadingBanks ? 0.6 : 1, cursor: loadingBanks ? "not-allowed" : "pointer",
            }}
          >
            <option value="">
              {loadingBanks ? "Loading banks..." : "-- Select a Bank Account --"}
            </option>
            {bankAccounts.map((bank) => (
              <option key={bank.value || bank.code} value={bank.code || bank.value}>
                {bank.label || `${bank.code} - ${bank.name}`}
              </option>
            ))}
          </select>
        </div>

        {isMultiMode ? (
          /* Multi-mode table */
          <div
            style={{
              backgroundColor: theme.backgroundColor, borderRadius: "8px",
              padding: "12px", marginBottom: "16px", maxHeight: "240px", overflowY: "auto",
            }}
          >
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
              <thead>
                <tr style={{ borderBottom: `1px solid ${theme.textColor}30` }}>
                  <th style={{ textAlign: "left", padding: "6px 8px" }}>Technician</th>
                  <th style={{ textAlign: "left", padding: "6px 8px" }}>Service ID</th>
                  <th style={{ textAlign: "right", padding: "6px 8px" }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r) => (
                  <tr key={r.id} style={{ borderBottom: `1px solid ${theme.textColor}10` }}>
                    <td style={{ padding: "6px 8px" }}>{r.hr_employee_code ? `${r.hr_employee_code}-${r.technician_name}` : (r.technician_name || "-")}</td>
                    <td style={{ padding: "6px 8px" }}>{r.service_id || "-"}</td>
                    <td style={{ padding: "6px 8px", textAlign: "right" }}>
                      ₹{parseFloat(r.value || r.total_amount || 0).toFixed(2)}
                    </td>
                  </tr>
                ))}
                <tr style={{ fontWeight: "bold", borderTop: `2px solid ${theme.textColor}40` }}>
                  <td style={{ padding: "6px 8px" }} colSpan={2}>Total</td>
                  <td style={{ padding: "6px 8px", textAlign: "right" }}>₹{totalAmount.toFixed(2)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        ) : sapPreview && (
          /* Single mode — Exact SAP Payload Preview */
          <>
            {/* Technician remarks */}
            {sapPreview.claimRemarks && (
              <div style={{
                background: "#f0f9ff", border: "1px solid #bae6fd", borderRadius: 6,
                padding: "7px 12px", marginBottom: 12, fontSize: 12, color: "#0369a1",
              }}>
                <strong>Technician Remarks:</strong> {sanitizeForSAP(sapPreview.claimRemarks, SAP_LIMITS.LineMemo)}
              </div>
            )}

            {/* SAP Document Memo */}
            <div style={{
              background: theme.backgroundColor, borderRadius: 6, padding: "8px 12px",
              marginBottom: 12, fontSize: 12, lineHeight: 1.6,
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <strong>SAP Memo:</strong>
                <span style={{ flex: 1, fontFamily: "monospace", fontSize: 11, color: "#374151" }}>{sapPreview.memo}</span>
                <span style={{ fontSize: 9, color: "#94a3b8", flexShrink: 0 }}>{sapPreview.memo.length}/{SAP_LIMITS.Memo}</span>
              </div>
            </div>

            {/* SAP Journal Entry Lines — Exact Payload */}
            <div style={{ fontSize: 10, fontWeight: 700, color: "#64748b", marginBottom: 4, textTransform: "uppercase", letterSpacing: 0.3 }}>
              SAP JournalEntryLines
            </div>
            <div style={{
              backgroundColor: theme.backgroundColor, borderRadius: 8,
              overflow: "hidden", marginBottom: 16, border: `1px solid ${theme.textColor}15`,
            }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    <th style={thStyle}>GL Code</th>
                    <th style={thStyle}>Account Name</th>
                    <th style={thStyle}>LineMemo <span style={{ fontSize: 8, fontWeight: 400 }}>(50 visible in SAP)</span></th>
                    <th style={{ ...thStyle, textAlign: "right" }}>Debit</th>
                    <th style={{ ...thStyle, textAlign: "right" }}>Credit</th>
                  </tr>
                </thead>
                <tbody>
                  {/* Debit line */}
                  <tr>
                    <td style={{ ...tdStyle, ...monoStyle }}>{sapPreview.debitGL}</td>
                    <td style={tdStyle}>{sapPreview.sapDisplayName}</td>
                    <td style={tdStyle}>
                      <div style={{ fontSize: 11, color: "#374151" }}>{sapPreview.lineMemo}</div>
                      <span style={{ fontSize: 9, color: "#94a3b8" }}>{sapPreview.lineMemo.length}/{SAP_LIMITS.LineMemo}</span>
                    </td>
                    <td style={{ ...tdStyle, textAlign: "right", ...monoStyle }}>₹{sapPreview.amount.toFixed(2)}</td>
                    <td style={{ ...tdStyle, textAlign: "right", color: "#94a3b8" }}>-</td>
                  </tr>
                  {/* Credit line */}
                  <tr style={{ background: selectedBank ? "#eff6ff" : "#fef2f2" }}>
                    <td style={{ ...tdStyle, ...monoStyle, color: selectedBank ? "#2563eb" : "#dc2626" }}>
                      {sapPreview.bankGL}
                    </td>
                    <td style={{ ...tdStyle, color: selectedBank ? "#2563eb" : "#dc2626", fontWeight: 600 }}>
                      {sapPreview.bankName}
                    </td>
                    <td style={tdStyle}>
                      <div style={{ fontSize: 11, color: "#374151" }}>{sapPreview.lineMemo}</div>
                      <span style={{ fontSize: 9, color: "#94a3b8" }}>{sapPreview.lineMemo.length}/{SAP_LIMITS.LineMemo}</span>
                    </td>
                    <td style={{ ...tdStyle, textAlign: "right", color: "#94a3b8" }}>-</td>
                    <td style={{ ...tdStyle, textAlign: "right", ...monoStyle, color: "#2563eb" }}>₹{sapPreview.amount.toFixed(2)}</td>
                  </tr>
                  {/* Total */}
                  <tr style={{ fontWeight: 700, borderTop: `2px solid ${theme.textColor}30`, background: `${theme.textColor}05` }}>
                    <td colSpan={3} style={{ padding: "8px 8px", fontSize: 12 }}>Total (Debit = Credit)</td>
                    <td style={{ padding: "8px 8px", textAlign: "right", ...monoStyle }}>₹{sapPreview.amount.toFixed(2)}</td>
                    <td style={{ padding: "8px 8px", textAlign: "right", ...monoStyle }}>₹{sapPreview.amount.toFixed(2)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* Footer */}
        <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
          <button
            onClick={onCancel}
            style={{
              padding: "8px 20px", backgroundColor: "#8c8c8c", color: "white",
              border: "none", borderRadius: "6px", cursor: "pointer", fontSize: "14px",
            }}
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={!selectedBank || loadingBanks}
            style={{
              padding: "8px 20px",
              backgroundColor: !selectedBank || loadingBanks ? "#a0d911" : "#52c41a",
              color: "white", border: "none", borderRadius: "6px",
              cursor: !selectedBank || loadingBanks ? "not-allowed" : "pointer",
              fontSize: "14px", opacity: !selectedBank || loadingBanks ? 0.6 : 1,
            }}
          >
            {isMultiMode ? `Approve ${records.length} Records` : "Next: Review & Confirm →"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ApprovalBankModal;
