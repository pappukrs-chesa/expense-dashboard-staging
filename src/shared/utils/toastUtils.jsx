import React from "react";
import { toast as hotToast, Toaster } from "react-hot-toast";

const TOAST_DURATION = 60000; // 1 minute

const CloseButton = ({ toastId, color = "#fff" }) => (
  <button
    onClick={(e) => {
      e.stopPropagation();
      hotToast.dismiss(toastId);
    }}
    style={{
      position: "absolute",
      top: "4px",
      right: "6px",
      background: "rgba(255,255,255,0.15)",
      border: "none",
      color: color,
      cursor: "pointer",
      fontSize: "14px",
      lineHeight: 1,
      padding: "2px 6px",
      borderRadius: "4px",
      opacity: 0.85,
      transition: "opacity 0.15s, background 0.15s",
    }}
    onMouseEnter={(e) => {
      e.currentTarget.style.opacity = 1;
      e.currentTarget.style.background = "rgba(255,255,255,0.3)";
    }}
    onMouseLeave={(e) => {
      e.currentTarget.style.opacity = 0.85;
      e.currentTarget.style.background = "rgba(255,255,255,0.15)";
    }}
  >
    ✕
  </button>
);

const ToastContent = ({ message, toastId, color }) => (
  <div style={{ position: "relative", paddingRight: "22px", minWidth: "180px" }}>
    <span>{message}</span>
    <CloseButton toastId={toastId} color={color} />
  </div>
);

const toast = {
  success: (message, options = {}) =>
    hotToast(
      (t) => <ToastContent message={message} toastId={t.id} color="#fff" />,
      {
        duration: TOAST_DURATION,
        style: { background: "#10b981", color: "#fff" },
        icon: "\u2713",
        ...options,
      }
    ),

  error: (message, options = {}) =>
    hotToast(
      (t) => <ToastContent message={message} toastId={t.id} color="#fff" />,
      {
        duration: TOAST_DURATION,
        style: { background: "#ef4444", color: "#fff" },
        icon: "\u2717",
        ...options,
      }
    ),

  warning: (message, options = {}) =>
    hotToast(
      (t) => <ToastContent message={message} toastId={t.id} color="#fff" />,
      {
        duration: TOAST_DURATION,
        style: { background: "#f59e0b", color: "#fff" },
        icon: "\u26A0",
        ...options,
      }
    ),

  loading: (message, options = {}) => hotToast.loading(message, options),

  promise: (...args) => hotToast.promise(...args),

  dismiss: (toastId) => hotToast.dismiss(toastId),

  remove: (toastId) => hotToast.remove(toastId),
};

export { toast, Toaster };
