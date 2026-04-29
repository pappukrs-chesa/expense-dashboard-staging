import React from "react";

const UtrModal = ({
  utrModalOpen,
  theme,
  utrInput,
  setUtrInput,
  selectedBank,
  setSelectedBank,
  loadingBanks,
  bankAccounts,
  handleUtrSubmit,
  handleUtrCancel,
}) => {
  if (!utrModalOpen) return null;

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
          maxWidth: "500px",
          width: "90%",
          boxShadow: "0 10px 40px rgba(0, 0, 0, 0.3)",
        }}
      >
        <h2 style={{ marginTop: 0, marginBottom: "20px" }}>
          Enter UTR Number
        </h2>
        <p style={{ marginBottom: "20px", color: theme.textColor }}>
          Please enter the UTR (Unique Transaction Reference) number for this payment.
        </p>
        <input
          type="text"
          value={utrInput}
          onChange={(e) => setUtrInput(e.target.value)}
          placeholder="Enter UTR number..."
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
          onKeyPress={(e) => {
            if (e.key === "Enter") {
              handleUtrSubmit(utrInput);
            }
          }}
        />
        <label style={{ display: "block", marginBottom: "10px", marginTop: "15px", fontWeight: 500 }}>
          Select Bank Account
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
              const isSelected = selectedBank === bankCode;
              const label = bank.label || `${bank.code} - ${bank.name}`;

              return (
                <div
                  key={bank.value || bank.code}
                  onClick={() => setSelectedBank(bankCode)}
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
            display: "flex",
            gap: "10px",
            justifyContent: "flex-end",
          }}
        >
          <button
            onClick={handleUtrCancel}
            style={{
              padding: "8px 16px",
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
            onClick={() => handleUtrSubmit(utrInput)}
            disabled={!selectedBank || !utrInput}
            style={{
              padding: "8px 16px",
              backgroundColor: !selectedBank || !utrInput ? "#d9d9d9" : "#52c41a",
              color: "white",
              border: "none",
              borderRadius: "6px",
              cursor: !selectedBank || !utrInput ? "not-allowed" : "pointer",
              fontSize: "14px",
              opacity: !selectedBank || !utrInput ? 0.6 : 1,
            }}
          >
            Submit
          </button>
        </div>
      </div>
    </div>
  );
};

export default UtrModal;
