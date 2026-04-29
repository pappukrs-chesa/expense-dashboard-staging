import React, { useState, useEffect, useContext } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { ThemeProvider } from "styled-components";
import { Container } from "react-bootstrap";
import api from "../../config/axiosInstance";
import { useTheme } from "../../shared/context/ThemeContext";
import { SidebarContext } from "../../shared/context/SidebarContext";
import Header from "../../shared/layout/Header/Header";
import Sidebar from "../../shared/layout/Sidebar/Sidebar";
import { apiConfig } from "../../config/apiConfig";
import {
  getStatusColor,
  getFileList,
} from "./utils/tadaUtils";
import {
  FaUser,
  FaClipboardList,
  FaMoneyBillWave,
  FaCheckCircle,
  FaPaperclip,
  FaFileAlt,
  FaFileInvoice,
  FaCreditCard,
} from "react-icons/fa";

const formatDate = (dateStr) => {
  if (!dateStr) return "-";
  return new Date(dateStr).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatStatus = (status) => {
  if (!status) return "Unknown";
  return status
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
};

const statusColorMap = {
  waiting: { bg: "#fff7e6", color: "#fa8c16", border: "#ffd591" },
  manager_approved: { bg: "#e6f7ff", color: "#1890ff", border: "#91d5ff" },
  manager_rejected: { bg: "#fff1f0", color: "#f5222d", border: "#ffa39e" },
  accounts_approved: { bg: "#f6ffed", color: "#52c41a", border: "#b7eb8f" },
  accounts_rejected: { bg: "#fff1f0", color: "#f5222d", border: "#ffa39e" },
  paid: { bg: "#f6ffed", color: "#389e0d", border: "#b7eb8f" },
};

const paymentColorMap = {
  paid: { bg: "#f6ffed", color: "#389e0d", border: "#b7eb8f" },
  unpaid: { bg: "#fff7e6", color: "#fa8c16", border: "#ffd591" },
};

// Reusable card section
const Section = ({ title, icon, children, theme, accent }) => {
  const accentColor = accent || "#6366f1";
  return (
    <div
      style={{
        backgroundColor: theme.cardBackground || "#fff",
        borderRadius: "14px",
        boxShadow: "0 1px 3px rgba(0,0,0,0.04), 0 4px 20px rgba(0,0,0,0.03)",
        overflow: "hidden",
        border: `1px solid ${theme.borderColor || "#f0f0f0"}`,
        borderLeft: `3px solid ${accentColor}`,
        transition: "all 0.25s ease",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,0.06), 0 8px 32px rgba(0,0,0,0.04)";
        e.currentTarget.style.transform = "translateY(-1px)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.boxShadow = "0 1px 3px rgba(0,0,0,0.04), 0 4px 20px rgba(0,0,0,0.03)";
        e.currentTarget.style.transform = "translateY(0)";
      }}
    >
      <div style={{ padding: "16px 20px", borderBottom: `1px solid ${theme.borderColor || "#f0f0f0"}`, display: "flex", alignItems: "center", gap: "10px" }}>
        <div style={{ width: "30px", height: "30px", borderRadius: "8px", background: `${accentColor}12`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          {icon}
        </div>
        <h3 style={{ margin: 0, fontSize: "14px", fontWeight: 700, color: theme.titleColor || theme.textColor, letterSpacing: "0.1px" }}>{title}</h3>
      </div>
      <div style={{ padding: "20px" }}>{children}</div>
    </div>
  );
};

// Reusable info field
const Field = ({ label, value, theme, badge }) => (
  <div style={{ marginBottom: "16px" }}>
    <div style={{ fontSize: "10px", fontWeight: 700, color: theme.textColor, opacity: 0.4, marginBottom: "4px", textTransform: "uppercase", letterSpacing: "0.8px" }}>
      {label}
    </div>
    {badge ? (
      <span style={{ display: "inline-block", padding: "3px 12px", borderRadius: "6px", fontSize: "12px", fontWeight: 700, backgroundColor: badge.bg, color: badge.color, border: `1px solid ${badge.border}` }}>
        {value}
      </span>
    ) : (
      <div style={{ fontSize: "14px", fontWeight: 600, color: theme.textColor, wordBreak: "break-word", lineHeight: "1.4" }}>
        {value || <span style={{ opacity: 0.25 }}>&mdash;</span>}
      </div>
    )}
  </div>
);

const shimmer = `
@keyframes detailShimmer {
  0% { background-position: -400px 0; }
  100% { background-position: 400px 0; }
}
`;

const SkeletonBlock = ({ width = "100%", height = "14px", radius = "6px", style = {} }) => (
  <div style={{
    width, height, borderRadius: radius,
    background: "linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 37%, #f0f0f0 63%)",
    backgroundSize: "800px 100%",
    animation: "detailShimmer 1.4s ease infinite",
    ...style,
  }} />
);

const SkeletonCard = ({ theme, rows = 4 }) => (
  <div style={{
    background: theme.cardBackground || "#fff",
    borderRadius: "14px",
    border: `1px solid ${theme.borderColor || "#f0f0f0"}`,
    borderLeft: "3px solid #e0e0e0",
    overflow: "hidden",
  }}>
    <div style={{ padding: "16px 20px", borderBottom: `1px solid ${theme.borderColor || "#f0f0f0"}`, display: "flex", alignItems: "center", gap: "10px" }}>
      <SkeletonBlock width="30px" height="30px" radius="8px" />
      <SkeletonBlock width="120px" height="14px" />
    </div>
    <div style={{ padding: "20px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px 16px" }}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i}>
          <SkeletonBlock width="60px" height="8px" style={{ marginBottom: 6 }} />
          <SkeletonBlock width={i % 3 === 0 ? "90%" : "70%"} height="14px" />
        </div>
      ))}
    </div>
  </div>
);

const DetailSkeleton = ({ theme }) => (
  <>
    <style>{shimmer}</style>
    {/* Header skeleton */}
    <div style={{
      background: "linear-gradient(135deg, #0f172a, #1e293b)",
      borderRadius: "16px",
      padding: "28px 32px",
      marginBottom: "32px",
    }}>
      <SkeletonBlock width="80px" height="10px" style={{ background: "rgba(255,255,255,0.08)", marginBottom: 10 }} />
      <SkeletonBlock width="280px" height="22px" style={{ background: "rgba(255,255,255,0.1)", marginBottom: 10 }} />
      <SkeletonBlock width="200px" height="12px" style={{ background: "rgba(255,255,255,0.06)" }} />
    </div>

    {/* Timeline skeleton */}
    <div style={{ paddingLeft: "40px", position: "relative" }}>
      <div style={{ position: "absolute", left: "15px", top: "16px", bottom: "16px", width: "2px", background: "#f0f0f0", borderRadius: "2px" }} />

      {/* Step 1 */}
      <div style={{ position: "relative", marginBottom: "32px" }}>
        <div style={{ position: "absolute", left: "-40px", top: "2px", width: "30px", height: "30px", borderRadius: "50%", background: "#e8e8e8" }} />
        <SkeletonBlock width="100px" height="10px" style={{ marginBottom: 14 }} />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
          <SkeletonCard theme={theme} rows={4} />
          <SkeletonCard theme={theme} rows={4} />
        </div>
      </div>

      {/* Step 2 */}
      <div style={{ position: "relative", marginBottom: "32px" }}>
        <div style={{ position: "absolute", left: "-40px", top: "2px", width: "30px", height: "30px", borderRadius: "50%", background: "#e8e8e8" }} />
        <SkeletonBlock width="130px" height="10px" style={{ marginBottom: 14 }} />
        <SkeletonCard theme={theme} rows={4} />
      </div>

      {/* Step 3 */}
      <div style={{ position: "relative", marginBottom: "32px" }}>
        <div style={{ position: "absolute", left: "-40px", top: "2px", width: "30px", height: "30px", borderRadius: "50%", background: "#e8e8e8" }} />
        <SkeletonBlock width="140px" height="10px" style={{ marginBottom: 14 }} />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0", borderRadius: "14px", overflow: "hidden", border: "1px solid #f0f0f0" }}>
          <div style={{ padding: "22px", borderRight: "1px solid #f0f0f0", background: theme.cardBackground || "#fff" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: 18 }}>
              <SkeletonBlock width="30px" height="30px" radius="8px" />
              <SkeletonBlock width="100px" height="13px" />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px 14px" }}>
              {[1,2,3,4].map(i => <div key={i}><SkeletonBlock width="50px" height="8px" style={{ marginBottom: 6 }} /><SkeletonBlock width="80%" height="14px" /></div>)}
            </div>
          </div>
          <div style={{ padding: "22px", background: theme.cardBackground || "#fff" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: 18 }}>
              <SkeletonBlock width="30px" height="30px" radius="8px" />
              <SkeletonBlock width="80px" height="13px" />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px 14px" }}>
              {[1,2,3,4].map(i => <div key={i}><SkeletonBlock width="50px" height="8px" style={{ marginBottom: 6 }} /><SkeletonBlock width="75%" height="14px" /></div>)}
            </div>
          </div>
        </div>
      </div>
    </div>
  </>
);

const TadaDetailView = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { theme } = useTheme();
  const { isPinned } = useContext(SidebarContext);
  const [tada, setTada] = useState(null);
  const [journalEntries, setJournalEntries] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchTada = async () => {
      setLoading(true);
      try {
        const res = await api.get(apiConfig.endpoints.getTadaClaimDetails(id));
        if (res.data?.success && res.data.claim) {
          const c = res.data.claim;
          setTada({
            id: c.TadaID,
            service_id: c.ServiceCallID,
            technician_id: String(c.TechnicianID),
            technician_name: c.TechnicianName,
            customer_name: c.CustomerName || "-",
            visit_date: c.VisitDate,
            created_date: c.CreatedAt,
            value: c.TotalAmount,
            remarks: c.Remarks,
            call_station_status: c.StationType,
            claim_status: c.ClaimStatus,
            payment_status: c.PaymentStatus || "unpaid",
            gl_code: c.GLCode || "-",
            manager_name: (c.ManagerName || "").replace(/\s*\(ID:.*\)\s*$/g, "").trim() || "-",
            approved_by: c.ApprovedBy || "-",
            approval_date: c.ApprovalDate,
            sap_doc_number: c.ApprovalJournalEntry || c.JournalDocEntry || "-",
            utr_number: c.UTRNumber || null,
            payment_journal_entry: c.PaymentJournalEntry || null,
            source_db: c.SourceDB,
            rejection_reason: c.RejectionReason,
            billFile: c.billFile,
            photourl: c.PhotoURL || "[]",
          });
          setJournalEntries(res.data.journalEntries || []);
          setPayments(res.data.payments || []);
        } else {
          setError("TADA claim not found");
        }
      } catch (err) {
        console.error("Failed to fetch TADA details:", err);
        setError("Failed to fetch TADA claim details");
      } finally {
        setLoading(false);
      }
    };

    fetchTada();
  }, [id]);

  const files = tada ? getFileList(tada) : [];

  const isImage = (url) => /\.(jpg|jpeg|png|gif|webp)$/i.test(url);

  return (
    <ThemeProvider theme={theme}>
      <Header />
      <Container
        fluid
        style={{
          backgroundColor: theme.backgroundColor,
          color: theme.textColor,
          minHeight: "100vh",
          overflowX: "hidden",
          paddingTop: "84px",
          paddingLeft: isPinned ? "20px" : "0",
          marginLeft: isPinned ? "210px" : "48px",
          transition: "margin-left 0.3s ease",
        }}
      >
        <Sidebar />

        <div style={{ padding: "20px", maxWidth: "1200px", margin: "0 auto" }}>
          {/* Back Button */}
          <button
            onClick={() => navigate(-1)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "8px 16px",
              backgroundColor: theme.cardBackground || "#fff",
              color: theme.textColor,
              border: `1px solid ${theme.borderColor || "#d9d9d9"}`,
              borderRadius: "8px",
              cursor: "pointer",
              fontSize: "14px",
              fontWeight: 500,
              marginBottom: "20px",
              boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
            }}
          >
            ← Go Back
          </button>

          {loading && <DetailSkeleton theme={theme} />}

          {error && (
            <div
              style={{
                textAlign: "center",
                padding: "60px 20px",
                backgroundColor: "#fff1f0",
                borderRadius: "12px",
                border: "1px solid #ffa39e",
              }}
            >
              <p style={{ fontSize: "16px", color: "#f5222d", margin: 0 }}>{error}</p>
              <button
                onClick={() => navigate(-1)}
                style={{
                  marginTop: "16px",
                  padding: "8px 20px",
                  backgroundColor: "#1890ff",
                  color: "#fff",
                  border: "none",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontSize: "14px",
                }}
              >
                Go Back
              </button>
            </div>
          )}

          {tada && !loading && (
            <>
              {/* Page Header */}
              <div style={{
                background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
                borderRadius: "16px",
                padding: "28px 32px",
                marginBottom: "32px",
                boxShadow: "0 4px 24px rgba(15, 23, 42, 0.2)",
                color: "#fff",
                position: "relative",
                overflow: "hidden",
              }}>
                {/* Subtle accent glow */}
                <div style={{ position: "absolute", top: "-40px", right: "-40px", width: "180px", height: "180px", borderRadius: "50%", background: "radial-gradient(circle, rgba(99,102,241,0.15), transparent 70%)" }} />
                <div style={{ position: "relative", display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "16px" }}>
                  <div>
                    <div style={{ fontSize: "11px", fontWeight: 600, opacity: 0.5, textTransform: "uppercase", letterSpacing: "1.5px", marginBottom: "6px" }}>TADA Claim</div>
                    <h2 style={{ margin: "0 0 8px 0", fontSize: "26px", fontWeight: 800, letterSpacing: "-0.5px" }}>
                      #{tada.id} &middot; {tada.technician_name}
                    </h2>
                    <div style={{ display: "flex", gap: "16px", flexWrap: "wrap", fontSize: "13px", opacity: 0.6 }}>
                      <span>ID: {tada.technician_id}</span>
                      <span>&middot;</span>
                      <span>SC: {tada.service_id || "-"}</span>
                      <span>&middot;</span>
                      <span>{tada.call_station_status === "inStation" ? "In Station" : "Out Station"}</span>
                    </div>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "8px" }}>
                    <div style={{ fontSize: "28px", fontWeight: 800, letterSpacing: "-0.5px" }}>
                      {tada.value ? `₹${Number(tada.value).toLocaleString("en-IN")}` : "-"}
                    </div>
                    <div style={{ display: "flex", gap: "8px" }}>
                      <span style={{ padding: "4px 14px", borderRadius: "6px", fontSize: "11px", fontWeight: 700, background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.15)", letterSpacing: "0.3px" }}>
                        {formatStatus(tada.claim_status)}
                      </span>
                      <span style={{ padding: "4px 14px", borderRadius: "6px", fontSize: "11px", fontWeight: 700, letterSpacing: "0.3px",
                        background: tada.payment_status === "paid" ? "rgba(82,196,26,0.2)" : "rgba(250,140,22,0.2)",
                        border: tada.payment_status === "paid" ? "1px solid rgba(82,196,26,0.3)" : "1px solid rgba(250,140,22,0.3)",
                      }}>
                        {formatStatus(tada.payment_status)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* ── Timeline Flow ── */}
              <div style={{ position: "relative", paddingLeft: "40px" }}>

                {/* Vertical timeline line */}
                <div style={{
                  position: "absolute",
                  left: "15px",
                  top: "16px",
                  bottom: "16px",
                  width: "2px",
                  background: `linear-gradient(180deg, #6366f1 0%, #4f46e5 40%, #059669 70%, #10b981 100%)`,
                  borderRadius: "2px",
                  opacity: 0.2,
                }} />

                {/* ── Step 1: Claim Details ── */}
                <div style={{ position: "relative", marginBottom: "32px" }}>
                  {/* Timeline dot */}
                  <div style={{ position: "absolute", left: "-40px", top: "2px", width: "30px", height: "30px", borderRadius: "50%", background: "#6366f1", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 0 0 4px rgba(99,102,241,0.12), 0 2px 8px rgba(99,102,241,0.25)" }}>
                    <span style={{ color: "#fff", fontSize: "11px", fontWeight: 800 }}>1</span>
                  </div>
                  <div style={{ fontSize: "10px", fontWeight: 800, color: "#6366f1", textTransform: "uppercase", letterSpacing: "1.5px", marginBottom: "14px", marginTop: "4px" }}>
                    Claim Details
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "16px" }}>
                    <Section title="Technician" icon={<FaUser size={13} color="#6366f1" />} theme={theme} accent="#6366f1">
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 16px" }}>
                        <Field label="Name" value={tada.technician_name} theme={theme} />
                        <Field label="ID" value={tada.technician_id} theme={theme} />
                        <Field label="Customer" value={tada.customer_name} theme={theme} />
                        <Field label="GL Code" value={tada.gl_code} theme={theme} />
                      </div>
                    </Section>

                    <Section title="Visit" icon={<FaClipboardList size={13} color="#6366f1" />} theme={theme} accent="#6366f1">
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 16px" }}>
                        <Field label="Service Call" value={tada.service_id} theme={theme} />
                        <Field label="Station" value={tada.call_station_status === "inStation" ? "In Station" : tada.call_station_status === "outStation" ? "Out Station" : tada.call_station_status} theme={theme} />
                        <Field label="Visit Date" value={formatDate(tada.visit_date)} theme={theme} />
                        <Field label="Created" value={formatDate(tada.created_date)} theme={theme} />
                      </div>
                      {tada.remarks && <Field label="Remarks" value={tada.remarks} theme={theme} />}
                    </Section>
                  </div>
                </div>

                {/* ── Step 2: Manager Approval ── */}
                <div style={{ position: "relative", marginBottom: "32px" }}>
                  <div style={{ position: "absolute", left: "-40px", top: "2px", width: "30px", height: "30px", borderRadius: "50%", background: "#4f46e5", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 0 0 4px rgba(79,70,229,0.12), 0 2px 8px rgba(79,70,229,0.25)" }}>
                    <span style={{ color: "#fff", fontSize: "11px", fontWeight: 800 }}>2</span>
                  </div>
                  <div style={{ fontSize: "10px", fontWeight: 800, color: "#4f46e5", textTransform: "uppercase", letterSpacing: "1.5px", marginBottom: "14px", marginTop: "4px" }}>
                    Manager Approval
                  </div>
                  <Section title="Approval" icon={<FaCheckCircle size={13} color="#4f46e5" />} theme={theme} accent="#4f46e5">
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "0 16px" }}>
                      <Field label="Status" value={formatStatus(tada.claim_status)} theme={theme} badge={statusColorMap[tada.claim_status] || statusColorMap.waiting} />
                      <Field label="Manager" value={tada.manager_name} theme={theme} />
                      <Field label="Approved By" value={tada.approved_by} theme={theme} />
                      <Field label="Date" value={formatDate(tada.approval_date)} theme={theme} />
                      {tada.rejection_reason && <div style={{ gridColumn: "1 / -1" }}><Field label="Rejection Reason" value={tada.rejection_reason} theme={theme} /></div>}
                    </div>
                  </Section>
                </div>

                {/* ── Step 3: Accounts & Finance ── */}
                <div style={{ position: "relative", marginBottom: "32px" }}>
                  <div style={{ position: "absolute", left: "-40px", top: "2px", width: "30px", height: "30px", borderRadius: "50%", background: "linear-gradient(135deg, #059669, #10b981)", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 0 0 4px rgba(16,185,129,0.12), 0 2px 8px rgba(16,185,129,0.25)" }}>
                    <span style={{ color: "#fff", fontSize: "11px", fontWeight: 800 }}>3</span>
                  </div>
                  <div style={{ fontSize: "10px", fontWeight: 800, color: "#059669", textTransform: "uppercase", letterSpacing: "1.5px", marginBottom: "14px", marginTop: "4px" }}>
                    Accounts &amp; Finance
                  </div>

                  {/* Connected journal + payment */}
                  <div style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
                    gap: "0",
                    borderRadius: "14px",
                    overflow: "hidden",
                    border: "1px solid rgba(16, 185, 129, 0.15)",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.04), 0 4px 20px rgba(16,185,129,0.04)",
                  }}>
                    {/* Journal Entry */}
                    <div style={{ padding: "22px", borderRight: "1px solid rgba(16,185,129,0.1)", borderLeft: "3px solid #4f46e5", background: theme.cardBackground || "#fff" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "18px" }}>
                        <div style={{ width: "30px", height: "30px", borderRadius: "8px", background: "rgba(79,70,229,0.08)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                          <FaFileInvoice size={13} color="#4f46e5" />
                        </div>
                        <div>
                          <div style={{ fontSize: "13px", fontWeight: 700, color: theme.titleColor || theme.textColor }}>Journal Entry</div>
                          <div style={{ fontSize: "10px", opacity: 0.4 }}>Approval journal posted to SAP</div>
                        </div>
                      </div>
                      {journalEntries.length > 0 ? journalEntries.map((je, idx) => (
                        <div key={je.id || idx} style={{
                          display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 14px",
                          ...(idx > 0 ? { borderTop: "1px dashed rgba(0,0,0,0.06)", paddingTop: "14px", marginTop: "10px" } : {}),
                        }}>
                          <Field label="SAP Doc Entry" value={je.sapDocEntry} theme={theme} />
                          <Field label="Journal No." value={je.sapJournalNumber} theme={theme} />
                          <Field label="Amount" value={je.amount ? `₹ ${Number(je.amount).toLocaleString("en-IN")}` : "-"} theme={theme} />
                          <Field label="GL Code" value={je.glCode} theme={theme} />
                          <Field label="Type" value={je.entryType === "bulk" ? "Bulk" : "Single"} theme={theme} />
                          <Field label="Posted" value={formatDate(je.createdAt)} theme={theme} />
                        </div>
                      )) : (
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 14px" }}>
                          <Field label="Journal Doc" value={tada.sap_doc_number} theme={theme} />
                          <Field label="Status" value={tada.sap_doc_number && tada.sap_doc_number !== "-" ? "Posted" : "Pending"} theme={theme}
                            badge={tada.sap_doc_number && tada.sap_doc_number !== "-" ? { bg: "#f6ffed", color: "#059669", border: "#b7eb8f" } : { bg: "#fffbe6", color: "#d48806", border: "#ffe58f" }} />
                        </div>
                      )}
                    </div>

                    {/* Payment */}
                    <div style={{ padding: "22px", borderLeft: "3px solid #10b981", background: theme.cardBackground || "#fff" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "18px" }}>
                        <div style={{ width: "30px", height: "30px", borderRadius: "8px", background: "rgba(16,185,129,0.08)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                          <FaCreditCard size={13} color="#10b981" />
                        </div>
                        <div>
                          <div style={{ fontSize: "13px", fontWeight: 700, color: theme.titleColor || theme.textColor }}>Payment</div>
                          <div style={{ fontSize: "10px", opacity: 0.4 }}>Outgoing payment to technician</div>
                        </div>
                      </div>
                      {payments.length > 0 ? payments.map((p, idx) => (
                        <div key={p.id || idx} style={{
                          display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 14px",
                          ...(idx > 0 ? { borderTop: "1px dashed rgba(0,0,0,0.06)", paddingTop: "14px", marginTop: "10px" } : {}),
                        }}>
                          <Field label="Status" value={formatStatus(p.status)} theme={theme}
                            badge={p.status === "submitted" ? { bg: "#f6ffed", color: "#059669", border: "#b7eb8f" } : { bg: "#fffbe6", color: "#d48806", border: "#ffe58f" }} />
                          <Field label="UTR Number" value={p.utrNumber} theme={theme} />
                          <Field label="SAP Doc No." value={p.sapDocNum} theme={theme} />
                          <Field label="Bank Account" value={p.bankAccount} theme={theme} />
                          <Field label="Amount" value={p.amount ? `₹ ${Number(p.amount).toLocaleString("en-IN")}` : "-"} theme={theme} />
                          <Field label="Payment Date" value={formatDate(p.docDate)} theme={theme} />
                        </div>
                      )) : (
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 14px" }}>
                          <Field label="Payment Status" value={formatStatus(tada.payment_status)} theme={theme} badge={paymentColorMap[tada.payment_status] || paymentColorMap.unpaid} />
                          <Field label="UTR Number" value={tada.utr_number} theme={theme} />
                        </div>
                      )}
                    </div>
                  </div>
                </div>

              {/* Close timeline wrapper */}
              </div>

              {/* Documents Section - Full Width */}
              {files.length > 0 && (
                <Section title={`Attached Documents (${files.length})`} icon={<FaPaperclip size={16} color="#1890ff" />} theme={theme}>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
                      gap: "24px",
                    }}
                  >
                    {files.map((file, index) => (
                      <div
                        key={index}
                        style={{
                          borderRadius: "14px",
                          border: `1px solid ${theme.borderColor || "#e8e8e8"}`,
                          overflow: "hidden",
                          backgroundColor: theme.cardBackground || "#fff",
                          boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
                          transition: "all 0.3s ease",
                          cursor: "pointer"
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.boxShadow = "0 8px 24px rgba(0,0,0,0.08)";
                          e.currentTarget.style.transform = "translateY(-4px)";
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.boxShadow = "0 2px 8px rgba(0,0,0,0.03)";
                          e.currentTarget.style.transform = "translateY(0)";
                        }}
                        onClick={() => window.open(file.url, '_blank')}
                      >
                        {isImage(file.url) ? (
                          <div style={{ position: "relative" }}>
                            <img
                              src={file.url}
                              alt={file.name || `Document ${index + 1}`}
                              style={{
                                width: "100%",
                                height: "200px",
                                objectFit: "cover",
                                display: "block",
                              }}
                              onError={(e) => {
                                e.target.style.display = "none";
                                e.target.nextSibling.style.display = "flex";
                              }}
                            />
                            <div
                              style={{
                                display: "none",
                                height: "200px",
                                alignItems: "center",
                                justifyContent: "center",
                                color: "#999",
                                fontSize: "14px",
                                backgroundColor: "rgba(0,0,0,0.02)"
                              }}
                            >
                              Failed to load image
                            </div>
                          </div>
                        ) : (
                          <div
                            style={{
                              display: "flex",
                              height: "200px",
                              alignItems: "center",
                              justifyContent: "center",
                              flexDirection: "column",
                              gap: "12px",
                              backgroundColor: "rgba(24, 144, 255, 0.02)",
                              color: "#1890ff",
                            }}
                          >
                            <FaFileAlt size={42} color="#1890ff" opacity={0.8} />
                            <span style={{ fontSize: "14px", fontWeight: 600 }}>View Document</span>
                          </div>
                        )}
                        <div
                          style={{
                            padding: "16px",
                            fontSize: "14px",
                            fontWeight: 500,
                            color: theme.textColor,
                            borderTop: `1px solid ${theme.borderColor || "#f0f0f0"}`,
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                          title={file.name}
                        >
                          {file.name || `Document ${index + 1}`}
                        </div>
                      </div>
                    ))}
                  </div>
                </Section>
              )}
            </>
          )}
        </div>
      </Container>
    </ThemeProvider>
  );
};

export default TadaDetailView;
