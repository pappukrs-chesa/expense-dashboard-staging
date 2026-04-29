import React from "react";

const BulkOperationModal = ({
  bulkOperationModalOpen,
  theme,
  selectedRowIds,
  bulkUtrInput,
  setBulkUtrInput,
  bulkSelectedBank,
  setBulkSelectedBank,
  loadingBanks,
  bankAccounts,
  executeBulkOperations,
  setBulkOperationModalOpen,
}) => {
  if (!bulkOperationModalOpen) return null;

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
          maxWidth: "600px",
          width: "90%",
          boxShadow: "0 10px 40px rgba(0, 0, 0, 0.3)",
        }}
      >
        <h2 style={{ marginTop: 0, marginBottom: "20px" }}>
          Bulk Payment Operations
        </h2>
        <p style={{ marginBottom: "20px", color: theme.textColor, fontSize: "14px" }}>
          You are about to process <strong>{selectedRowIds.length} payment(s)</strong>.
          <br />
          This will:
          <ul style={{ marginTop: "10px", lineHeight: "1.8" }}>
            <li>Approve selected TADA claims (if not approved)</li>
            <li>Create Journal Entries in SAP</li>
            <li>Change status to "Paid"</li>
            <li>Create Outgoing Payments in SAP</li>
          </ul>
        </p>

        <label style={{ display: "block", marginBottom: "10px", fontWeight: 500 }}>
          UTR Number <span style={{ color: "red" }}>*</span>
        </label>
        <input
          type="text"
          value={bulkUtrInput}
          onChange={(e) => setBulkUtrInput(e.target.value)}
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
            <div style={{ padding: "12px", textAlign: "center", color: theme.textColor, opacity: 0.6 }}>
              Loading banks...
            </div>
          ) : bankAccounts.length > 0 ? (
            bankAccounts.map((bank) => {
              const bankCode = String(bank.code || bank.value);
              const isSelected = bulkSelectedBank === bankCode;
              const label = bank.label || `${bank.code} - ${bank.name}`;

              return (
                <div
                  key={bank.value || bank.code}
                  onClick={() => setBulkSelectedBank(bankCode)}
                  style={{
                    padding: "10px 12px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    backgroundColor: isSelected ? "#e6f7ff" : "transparent",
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
                      border: isSelected ? "2px solid #1890ff" : "2px solid #d9d9d9",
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
                          backgroundColor: "#1890ff",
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
            <div style={{ padding: "12px", textAlign: "center", color: theme.textColor, opacity: 0.6 }}>
              No banks available
            </div>
          )}
        </div>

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
          <strong>Warning:</strong> This operation cannot be undone. All selected records will be marked as paid and payments will be created in SAP.
        </div>

        <div
          style={{
            display: "flex",
            gap: "10px",
            justifyContent: "flex-end",
          }}
        >
          <button
            onClick={() => {
              setBulkOperationModalOpen(false);
              setBulkUtrInput("");
              setBulkSelectedBank("");
            }}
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
            onClick={executeBulkOperations}
            disabled={!bulkUtrInput || !bulkSelectedBank}
            style={{
              padding: "10px 20px",
              backgroundColor: !bulkUtrInput || !bulkSelectedBank ? "#d9d9d9" : "#1890ff",
              color: "white",
              border: "none",
              borderRadius: "6px",
              cursor: !bulkUtrInput || !bulkSelectedBank ? "not-allowed" : "pointer",
              fontSize: "14px",
              fontWeight: 500,
              opacity: !bulkUtrInput || !bulkSelectedBank ? 0.6 : 1,
            }}
          >
            Process {selectedRowIds.length} Payment(s)
          </button>
        </div>
      </div>
    </div>
  );
};

export default BulkOperationModal;
