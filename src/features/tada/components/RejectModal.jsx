import React, { useState, useEffect, useRef } from "react";

const RejectModal = ({ open, theme, tada, onConfirm, onCancel }) => {
  const [reason, setReason] = useState("");
  const textareaRef = useRef(null);

  useEffect(() => {
    if (open) {
      setReason("");
      setTimeout(() => textareaRef.current?.focus(), 100);
    }
  }, [open]);

  if (!open) return null;

  const employeeName = tada?.name || tada?.employee_name || "this employee";
  const tadaId = tada?.id || "";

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
      onClick={onCancel}
    >
      <div
        style={{
          backgroundColor: theme.cardBackground,
          color: theme.textColor,
          borderRadius: "12px",
          padding: "0",
          maxWidth: "480px",
          width: "90%",
          boxShadow: "0 10px 40px rgba(0, 0, 0, 0.3)",
          overflow: "hidden",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            background: "#ef4444",
            color: "#fff",
            padding: "16px 24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <h3 style={{ margin: 0, fontSize: "17px", fontWeight: 600 }}>
            Reject TADA Claim
          </h3>
          <button
            onClick={onCancel}
            style={{
              background: "rgba(255,255,255,0.2)",
              border: "none",
              color: "#fff",
              fontSize: "18px",
              cursor: "pointer",
              borderRadius: "6px",
              width: "30px",
              height: "30px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              lineHeight: 1,
            }}
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: "24px" }}>
          <p
            style={{
              margin: "0 0 8px 0",
              fontSize: "14px",
              color: theme.textColor,
              opacity: 0.8,
            }}
          >
            You are about to reject the TADA claim
            {tadaId ? ` #${tadaId}` : ""} for{" "}
            <strong>{employeeName}</strong>.
          </p>

          <p
            style={{
              margin: "0 0 16px 0",
              fontSize: "13px",
              color: theme.textColor,
              opacity: 0.6,
            }}
          >
            Please provide a reason for rejection so the employee can take
            corrective action.
          </p>

          <label
            style={{
              display: "block",
              marginBottom: "8px",
              fontWeight: 500,
              fontSize: "14px",
            }}
          >
            Rejection Reason
          </label>
          <textarea
            ref={textareaRef}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Enter the reason for rejecting this claim..."
            rows={4}
            style={{
              width: "100%",
              padding: "10px 12px",
              border: "1px solid #d9d9d9",
              borderRadius: "8px",
              fontSize: "14px",
              boxSizing: "border-box",
              backgroundColor: theme.backgroundColor,
              color: theme.textColor,
              resize: "vertical",
              fontFamily: "inherit",
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && e.ctrlKey) {
                onConfirm(reason);
              }
            }}
          />
          <p
            style={{
              margin: "6px 0 0 0",
              fontSize: "12px",
              color: theme.textColor,
              opacity: 0.45,
            }}
          >
            Press Ctrl + Enter to submit
          </p>
        </div>

        {/* Footer */}
        <div
          style={{
            padding: "0 24px 20px 24px",
            display: "flex",
            gap: "10px",
            justifyContent: "flex-end",
          }}
        >
          <button
            onClick={onCancel}
            style={{
              padding: "9px 20px",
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
            onClick={() => onConfirm(reason)}
            style={{
              padding: "9px 20px",
              backgroundColor: "#ef4444",
              color: "white",
              border: "none",
              borderRadius: "6px",
              cursor: "pointer",
              fontSize: "14px",
              fontWeight: 500,
            }}
          >
            Reject Claim
          </button>
        </div>
      </div>
    </div>
  );
};

export default RejectModal;
