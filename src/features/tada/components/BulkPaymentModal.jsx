import React from "react";

const BulkPaymentModal = ({
  open,
  theme,
  selectedRecords,
  bulkPaymentUtrInput,
  setBulkPaymentUtrInput,
  bulkPaymentSelectedBank,
  setBulkPaymentSelectedBank,
  loadingBanks,
  bankAccounts,
  executeBulkPayment,
  onCancel,
}) => {
  if (!open || selectedRecords.length === 0) return null;

  const technicianName = selectedRecords[0]?.technician_name || "Unknown";
  const total = selectedRecords.reduce(
    (sum, r) => sum + parseFloat(r.total_amount || r.value || 0),
    0,
  );

  const isDisabled = !bulkPaymentUtrInput || !bulkPaymentSelectedBank;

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
          maxWidth: "650px",
          width: "90%",
          maxHeight: "90vh",
          overflowY: "auto",
          boxShadow: "0 10px 40px rgba(0, 0, 0, 0.3)",
        }}
      >
        {/* Header */}
        <h2 style={{ marginTop: 0, marginBottom: "20px", color: "#722ed1" }}>
          Bulk Payment - {technicianName}
        </h2>

        {/* Summary Table */}
        <div
          style={{
            border: "1px solid #d9d9d9",
            borderRadius: "8px",
            overflow: "hidden",
            marginBottom: "20px",
          }}
        >
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "14px" }}>
            <thead>
              <tr style={{ backgroundColor: "#fafafa", borderBottom: "1px solid #d9d9d9" }}>
                <th style={{ padding: "10px 12px", textAlign: "left", fontWeight: 600 }}>
                  Service ID
                </th>
                <th style={{ padding: "10px 12px", textAlign: "left", fontWeight: 600 }}>
                  Visit Date
                </th>
                <th style={{ padding: "10px 12px", textAlign: "right", fontWeight: 600 }}>
                  Amount
                </th>
              </tr>
            </thead>
            <tbody>
              {selectedRecords.map((r) => (
                <tr key={r.id} style={{ borderBottom: "1px solid #f0f0f0" }}>
                  <td style={{ padding: "8px 12px" }}>{r.service_id}</td>
                  <td style={{ padding: "8px 12px" }}>
                    {r.visit_date
                      ? new Date(r.visit_date).toLocaleDateString("en-GB")
                      : "-"}
                  </td>
                  <td style={{ padding: "8px 12px", textAlign: "right" }}>
                    Rs. {parseFloat(r.total_amount || r.value || 0).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr
                style={{
                  borderTop: "2px solid #d9d9d9",
                  backgroundColor: "#f6f6f6",
                  fontWeight: 700,
                }}
              >
                <td colSpan={2} style={{ padding: "10px 12px" }}>
                  Total ({selectedRecords.length} TADAs)
                </td>
                <td style={{ padding: "10px 12px", textAlign: "right", color: "#722ed1" }}>
                  Rs. {total.toFixed(2)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* UTR Input */}
        <label style={{ display: "block", marginBottom: "10px", fontWeight: 500 }}>
          UTR Number <span style={{ color: "red" }}>*</span>
        </label>
        <input
          type="text"
          value={bulkPaymentUtrInput}
          onChange={(e) => setBulkPaymentUtrInput(e.target.value)}
          placeholder="Enter UTR number for all payments..."
          style={{
            width: "100%",
            padding: "10px",
            marginBottom: "20px",
            border: "1px solid #d9d9d9",
            borderRadius: "6px",
            fontSize: "14px",
            boxSizing: "border-box",
            backgroundColor: theme.backgroundColor,
            color: theme.textColor,
          }}
        />

        {/* Bank Selection */}
        <label style={{ display: "block", marginBottom: "10px", fontWeight: 500 }}>
          Select Bank Account <span style={{ color: "red" }}>*</span>
        </label>

        <div
          style={{
            maxHeight: "200px",
            overflowY: "auto",
            border: "1px solid #d9d9d9",
            borderRadius: "6px",
            marginBottom: "20px",
            backgroundColor: theme.backgroundColor,
          }}
        >
          {loadingBanks ? (
            <div
              style={{
                padding: "12px",
                textAlign: "center",
                color: theme.textColor,
                opacity: 0.6,
              }}
            >
              Loading banks...
            </div>
          ) : bankAccounts.length > 0 ? (
            bankAccounts.map((bank) => {
              const bankCode = String(bank.code || bank.value);
              const isSelected = bulkPaymentSelectedBank === bankCode;
              const label = bank.label || `${bank.code} - ${bank.name}`;

              return (
                <div
                  key={bank.value || bank.code}
                  onClick={() => setBulkPaymentSelectedBank(bankCode)}
                  style={{
                    padding: "10px 12px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    backgroundColor: isSelected ? "#f3e8ff" : "transparent",
                    borderBottom: "1px solid #f0f0f0",
                    transition: "background-color 0.15s",
                  }}
                  onMouseEnter={(e) => {
                    if (!isSelected) e.currentTarget.style.backgroundColor = "#fafafa";
                  }}
                  onMouseLeave={(e) => {
                    if (!isSelected) {
                      e.currentTarget.style.backgroundColor = "transparent";
                    }
                  }}
                >
                  <div
                    style={{
                      width: "18px",
                      height: "18px",
                      borderRadius: "50%",
                      border: isSelected ? "2px solid #722ed1" : "2px solid #d9d9d9",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    {isSelected && (
                      <div
                        style={{
                          width: "10px",
                          height: "10px",
                          borderRadius: "50%",
                          backgroundColor: "#722ed1",
                        }}
                      />
                    )}
                  </div>
                  <div style={{ flex: 1, fontSize: "14px" }}>
                    {label}
                  </div>
                </div>
              );
            })
          ) : (
            <div
              style={{
                padding: "12px",
                textAlign: "center",
                color: theme.textColor,
                opacity: 0.6,
              }}
            >
              No banks available
            </div>
          )}
        </div>

        {/* Warning */}
        <div
          style={{
            backgroundColor: "#fff7e6",
            border: "1px solid #ffd591",
            borderRadius: "6px",
            padding: "12px",
            marginBottom: "20px",
            fontSize: "13px",
            color: "#ad8b00",
          }}
        >
          <strong>Warning:</strong> This operation cannot be undone. All selected
          records will be marked as paid and vendor payments will be created in SAP.
        </div>

        {/* Buttons */}
        <div
          style={{
            display: "flex",
            gap: "10px",
            justifyContent: "flex-end",
          }}
        >
          <button
            onClick={onCancel}
            style={{
              padding: "10px 20px",
              backgroundColor: "#8c8c8c",
              color: "white",
              border: "none",
              borderRadius: "6px",
              cursor: "pointer",
              fontSize: "14px",
              fontWeight: 500,
            }}
          >
            Cancel
          </button>
          <button
            onClick={executeBulkPayment}
            disabled={isDisabled}
            style={{
              padding: "10px 20px",
              backgroundColor: isDisabled ? "#d9d9d9" : "#722ed1",
              color: "white",
              border: "none",
              borderRadius: "6px",
              cursor: isDisabled ? "not-allowed" : "pointer",
              fontSize: "14px",
              fontWeight: 500,
              opacity: isDisabled ? 0.6 : 1,
            }}
          >
            Pay {selectedRecords.length} TADAs (Rs. {total.toFixed(2)})
          </button>
        </div>
      </div>
    </div>
  );
};

export default BulkPaymentModal;
