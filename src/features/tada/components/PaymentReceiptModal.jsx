import React from "react";

const PaymentReceiptModal = ({
  open,
  theme,
  mode, // 'single' | 'bulk'
  receiptData,
  onClose,
}) => {
  if (!open || !receiptData) return null;

  const isBulk = mode === "bulk";
  const {
    // single fields
    docEntry,
    docNum,
    utrNumber,
    bankName,
    bankGLCode,
    database,
    technicianName,
    technicianGLCode,
    amount,
    timestamp,
    // bulk fields
    entries = [],
    totalAmount,
    successCount,
    failCount,
  } = receiptData;

  const successEntries = entries.filter((e) => e.success);
  const failedEntries = entries.filter((e) => !e.success);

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
          maxWidth: isBulk ? "700px" : "520px",
          width: "90%",
          maxHeight: "85vh",
          overflowY: "auto",
          boxShadow: "0 10px 40px rgba(0, 0, 0, 0.3)",
        }}
      >
        {/* Green Success Header */}
        <div
          style={{
            backgroundColor: "#f6ffed",
            border: "1px solid #b7eb8f",
            borderRadius: "8px",
            padding: "16px",
            marginBottom: "20px",
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: "28px", marginBottom: "6px" }}>&#10003;</div>
          <h2 style={{ margin: 0, color: "#389e0d", fontSize: "18px" }}>
            Payment Posted Successfully
          </h2>
        </div>

        {/* Details */}
        <div
          style={{
            backgroundColor: theme.backgroundColor,
            borderRadius: "8px",
            padding: "14px 16px",
            marginBottom: "16px",
            fontSize: "13px",
            lineHeight: "1.9",
          }}
        >
          {!isBulk && (
            <>
              <div><strong>SAP Doc Entry:</strong> {docEntry || "-"}</div>
              <div><strong>Doc Number:</strong> {docNum || "-"}</div>
            </>
          )}
          <div><strong>UTR Number:</strong> {utrNumber || "-"}</div>
          <div><strong>Bank:</strong> {bankName || "-"} {bankGLCode && <span style={{ fontFamily: "monospace", opacity: 0.7 }}>({bankGLCode})</span>}</div>
          <div><strong>Database:</strong> {database || "-"}</div>
          <div><strong>Timestamp:</strong> {timestamp ? new Date(timestamp).toLocaleString() : new Date().toLocaleString()}</div>

          {!isBulk && (
            <div style={{ marginTop: "8px", borderTop: `1px solid ${theme.textColor}15`, paddingTop: "8px" }}>
              <div><strong>Technician:</strong> {technicianName || "-"}</div>
              <div><strong>Technician GL:</strong> <span style={{ fontFamily: "monospace" }}>{technicianGLCode || "-"}</span></div>
              <div><strong>Amount:</strong> &#8377;{parseFloat(amount || 0).toFixed(2)}</div>
            </div>
          )}

          {isBulk && (
            <div style={{ marginTop: "8px", borderTop: `1px solid ${theme.textColor}15`, paddingTop: "8px" }}>
              <strong>Total Amount:</strong> &#8377;{parseFloat(totalAmount || 0).toFixed(2)}
              &nbsp;|&nbsp;
              <span style={{ color: "#389e0d" }}>{successCount || successEntries.length} succeeded</span>
              {(failCount || failedEntries.length) > 0 && (
                <span style={{ color: "#a8071a" }}>, {failCount || failedEntries.length} failed</span>
              )}
            </div>
          )}
        </div>

        {/* Bulk: Success entries table */}
        {isBulk && successEntries.length > 0 && (
          <div
            style={{
              backgroundColor: theme.backgroundColor,
              borderRadius: "8px",
              padding: "12px",
              marginBottom: "12px",
              maxHeight: "240px",
              overflowY: "auto",
            }}
          >
            <div style={{ fontWeight: "bold", fontSize: "13px", marginBottom: "8px" }}>
              Successful Payments ({successEntries.length})
            </div>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
              <thead>
                <tr style={{ borderBottom: `1px solid ${theme.textColor}30` }}>
                  <th style={{ textAlign: "left", padding: "6px 8px" }}>TADA ID</th>
                  <th style={{ textAlign: "left", padding: "6px 8px" }}>Technician</th>
                  <th style={{ textAlign: "right", padding: "6px 8px" }}>Amount</th>
                  <th style={{ textAlign: "left", padding: "6px 8px" }}>Doc Entry</th>
                  <th style={{ textAlign: "center", padding: "6px 8px" }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {successEntries.map((entry) => (
                  <tr key={entry.tadaId} style={{ borderBottom: `1px solid ${theme.textColor}10` }}>
                    <td style={{ padding: "6px 8px" }}>{entry.tadaId}</td>
                    <td style={{ padding: "6px 8px" }}>{entry.technicianName || "-"}</td>
                    <td style={{ padding: "6px 8px", textAlign: "right" }}>
                      &#8377;{parseFloat(entry.amount || 0).toFixed(2)}
                    </td>
                    <td style={{ padding: "6px 8px", fontFamily: "monospace" }}>{entry.docEntry || "-"}</td>
                    <td style={{ padding: "6px 8px", textAlign: "center", color: "#389e0d" }}>
                      &#10003;
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Bulk: Failed entries */}
        {isBulk && failedEntries.length > 0 && (
          <div
            style={{
              backgroundColor: "#fff1f0",
              border: "1px solid #ffa39e",
              borderRadius: "8px",
              padding: "12px",
              marginBottom: "12px",
              fontSize: "12px",
            }}
          >
            <div style={{ fontWeight: "bold", color: "#a8071a", marginBottom: "6px" }}>
              Failed Payments ({failedEntries.length})
            </div>
            {failedEntries.map((entry) => (
              <div key={entry.tadaId} style={{ marginBottom: "2px" }}>
                TADA {entry.tadaId}: {entry.error || "Unknown error"}
              </div>
            ))}
          </div>
        )}

        {/* Footer */}
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "8px" }}>
          <button
            onClick={onClose}
            style={{
              padding: "8px 28px",
              backgroundColor: "#722ed1",
              color: "white",
              border: "none",
              borderRadius: "6px",
              cursor: "pointer",
              fontSize: "14px",
            }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default PaymentReceiptModal;
