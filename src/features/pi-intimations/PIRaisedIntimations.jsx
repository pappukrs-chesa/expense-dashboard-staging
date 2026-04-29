import React, { useContext, useEffect, useState, useMemo, useCallback } from "react";
import { apiNoPrefix as api } from "../../config/axiosInstance";
import financeApi from "../../config/axiosInstance";
import { apiConfig } from "../../config/apiConfig";
import { toast, Toaster } from "../../shared/utils/toastUtils";
import { ThemeProvider } from "styled-components";
import { Container } from "react-bootstrap";
import { useTheme } from "../../shared/context/ThemeContext";
import { SidebarContext } from "../../shared/context/SidebarContext";
import { useAuth } from "../auth/AuthContext";

import Sidebar from "../../shared/layout/Sidebar/Sidebar";
import Header from "../../shared/layout/Header/Header";
import Footer from "../../shared/layout/Footer/Footer";

import {
  ActivityContainer,
  FilterContainer,
  Select,
  RefreshButton,
  AccordionSection,
  AccordionHeader,
  AccordionTitle,
  CountBadge,
  ChevronIcon,
  AccordionBody,
  TableWrapper,
  Table,
  SortableTh,
  StatusBadge,
  DeleteRequestBadge,
  ActionGroup,
  ApproveBtn,
  RejectBtn,
  PaidBtn,
  DeleteBtn,
  ViewBtn,
  Modal,
  ModalContent,
  ModalHeader,
  CloseButton,
  ModalActions,
  ConfirmBtn,
  CancelBtn,
  FormGroup,
  InfoStrip,
  LinesTable,
  EmptyState,
  Spinner,
} from "./PIRaisedIntimations.styles";

/* ──────────────────── helpers ──────────────────── */

const DATE_GROUPS = ["Today", "Yesterday", "This Week", "Older"];

const getDateGroup = (dateStr) => {
  const date = new Date(dateStr);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - today.getDay()); // Sunday

  if (date >= today) return "Today";
  if (date >= yesterday) return "Yesterday";
  if (date >= weekStart) return "This Week";
  return "Older";
};

const formatCurrency = (val) => {
  const n = Number(val);
  if (isNaN(n)) return "-";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(n);
};

const formatTime = (dateStr) => {
  const d = new Date(dateStr);
  return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
};

const formatDate = (dateStr) => {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

/* ──────────────────── component ──────────────────── */

const PIRaisedIntimations = () => {
  const { theme } = useTheme();
  const { isPinned } = useContext(SidebarContext);
  const { user } = useAuth();

  // data
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(new Set());

  // filters
  const [filters, setFilters] = useState({ status: "pending", type: "" });

  // accordion expand state — Today open by default
  const [expanded, setExpanded] = useState({ Today: true, Yesterday: false, "This Week": false, Older: false });

  // sort
  const [sortConfig, setSortConfig] = useState({ key: "submitted_at", dir: "desc" });

  // modals
  const [rejectModal, setRejectModal] = useState({ open: false, item: null, remarks: "" });
  const [paymentModal, setPaymentModal] = useState({ open: false, item: null, bankAccount: "", utrNumber: "" });
  const [bankAccounts, setBankAccounts] = useState([]);
  const [bankLoading, setBankLoading] = useState(false);
  const [balanceInfo, setBalanceInfo] = useState(null);
  const [balanceLoading, setBalanceLoading] = useState(false);
  const [linesModal, setLinesModal] = useState({ open: false, item: null });
  const [proformaModal, setProformaModal] = useState({ open: false, files: [], item: null });

  /* ── Fetch ── */
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.status) params.append("status", filters.status);
      if (filters.type) params.append("intimation_type", filters.type);

      const res = await api.get(`${apiConfig.endpoints.getPaymentIntimations}?${params}`);
      if (res.data?.success) {
        setData(res.data.data || []);
      } else {
        setData([]);
        toast.error("Failed to load intimations");
      }
    } catch (err) {
      console.error("Fetch PI error:", err);
      setData([]);
      toast.error(err.response?.data?.error || "Failed to load intimations");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  /* ── Sort logic ── */
  const handleSort = (key) => {
    setSortConfig((prev) =>
      prev.key === key ? { key, dir: prev.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" }
    );
  };

  const sortIndicator = (key) => {
    if (sortConfig.key !== key) return "";
    return sortConfig.dir === "asc" ? " \u25B2" : " \u25BC";
  };

  const sortedData = useMemo(() => {
    const sorted = [...data];
    sorted.sort((a, b) => {
      let aVal = a[sortConfig.key];
      let bVal = b[sortConfig.key];

      if (sortConfig.key === "requested_amount") {
        aVal = Number(aVal) || 0;
        bVal = Number(bVal) || 0;
      } else if (sortConfig.key === "submitted_at") {
        aVal = new Date(aVal).getTime();
        bVal = new Date(bVal).getTime();
      } else {
        aVal = String(aVal || "").toLowerCase();
        bVal = String(bVal || "").toLowerCase();
      }

      if (aVal < bVal) return sortConfig.dir === "asc" ? -1 : 1;
      if (aVal > bVal) return sortConfig.dir === "asc" ? 1 : -1;
      return 0;
    });
    return sorted;
  }, [data, sortConfig]);

  /* ── Group by date ── */
  const grouped = useMemo(() => {
    const groups = { Today: [], Yesterday: [], "This Week": [], Older: [] };
    sortedData.forEach((item) => {
      const group = getDateGroup(item.submitted_at);
      groups[group].push(item);
    });
    return groups;
  }, [sortedData]);

  /* ── Toggle accordion ── */
  const toggleSection = (section) => {
    setExpanded((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  /* ── Actions ── */
  const setActionBusy = (id, busy) => {
    setActionLoading((prev) => {
      const next = new Set(prev);
      busy ? next.add(id) : next.delete(id);
      return next;
    });
  };

  const reviewedBy = user?.name || user?.username || user || "Unknown";

  const handleApprove = async (item) => {
    setActionBusy(item.id, true);
    try {
      const res = await api.patch(`${apiConfig.endpoints.approveIntimation}/${item.id}/approve`, {
        reviewed_by: reviewedBy,
      });
      if (res.data?.success) {
        toast.success(`Intimation #${item.id} approved`);
        fetchData();
      } else {
        toast.error(res.data?.error || "Approval failed");
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Approval failed");
    } finally {
      setActionBusy(item.id, false);
    }
  };

  const openRejectModal = (item) => {
    setRejectModal({ open: true, item, remarks: "" });
  };

  const handleRejectConfirm = async () => {
    const { item, remarks } = rejectModal;
    setActionBusy(item.id, true);
    try {
      const res = await api.patch(`${apiConfig.endpoints.rejectIntimation}/${item.id}/reject`, {
        reviewed_by: reviewedBy,
        remarks: remarks || undefined,
      });
      if (res.data?.success) {
        toast.success(`Intimation #${item.id} rejected`);
        setRejectModal({ open: false, item: null, remarks: "" });
        fetchData();
      } else {
        toast.error(res.data?.error || "Rejection failed");
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Rejection failed");
    } finally {
      setActionBusy(item.id, false);
    }
  };

  const openPaymentModal = async (item) => {
    setPaymentModal({ open: true, item, bankAccount: "", utrNumber: "" });
    setBalanceInfo(null);

    // Fetch bank accounts + balance in parallel
    setBankLoading(true);
    setBalanceLoading(true);

    const DB_TYPE = apiConfig.chesaIncDatabase;

    const [bankRes, balanceRes] = await Promise.allSettled([
      financeApi.get(`/bank-accounts?dbType=${DB_TYPE}`),
      api.get(`/payment_intimation/${item.id}/balance`),
    ]);

    if (bankRes.status === "fulfilled" && bankRes.value.data?.success) {
      setBankAccounts(bankRes.value.data.data || []);
    } else {
      toast.error("Failed to load bank accounts");
    }
    setBankLoading(false);

    if (balanceRes.status === "fulfilled" && balanceRes.value.data?.success) {
      setBalanceInfo(balanceRes.value.data);
    } else {
      console.warn("Could not fetch balance:", balanceRes.reason?.message || "unknown");
    }
    setBalanceLoading(false);
  };

  const handlePaymentConfirm = async () => {
    const { item, bankAccount, utrNumber } = paymentModal;
    if (!bankAccount) { toast.error("Please select a bank account"); return; }
    if (!utrNumber.trim()) { toast.error("Please enter UTR number"); return; }

    setActionBusy(item.id, true);
    try {
      const res = await api.patch(`/payment_intimation/${item.id}/sap-payment`, {
        bankAccount,
        utrNumber: utrNumber.trim(),
        dbType: apiConfig.chesaIncDatabase,
        reviewed_by: reviewedBy,
      });
      if (res.data?.success) {
        toast.success(`Payment posted to SAP — Doc #${res.data.sapDocNum}`);
        setPaymentModal({ open: false, item: null, bankAccount: "", utrNumber: "" });
        fetchData();
      } else {
        toast.error(res.data?.error || "Payment failed");
      }
    } catch (err) {
      toast.error(err.response?.data?.message || err.response?.data?.error || "SAP payment failed");
    } finally {
      setActionBusy(item.id, false);
    }
  };

  const handleProcessDelete = async (item) => {
    setActionBusy(item.id, true);
    try {
      const res = await api.patch(`${apiConfig.endpoints.processDeleteIntimation}/${item.id}/process-delete`, {
        reviewed_by: reviewedBy,
      });
      if (res.data?.success) {
        toast.success(`Intimation #${item.id} deleted`);
        fetchData();
      } else {
        toast.error(res.data?.error || "Delete failed");
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Delete failed");
    } finally {
      setActionBusy(item.id, false);
    }
  };

  /* ── View Lines Modal ── */
  const openLinesModal = (item) => {
    setLinesModal({ open: true, item });
  };

  /* ── View Proforma Modal ── */
  const openProformaModal = (item) => {
    let files = [];
    try {
      files = typeof item.proforma_invoice_file === "string"
        ? JSON.parse(item.proforma_invoice_file)
        : item.proforma_invoice_file || [];
    } catch { files = []; }
    setProformaModal({ open: true, files, item });
  };

  /* ── Render action buttons per row ── */
  const renderActions = (item) => {
    const busy = actionLoading.has(item.id);

    return (
      <ActionGroup>
        {/* Approve: only if pending */}
        {item.status === "pending" && (
          <ApproveBtn disabled={busy} onClick={() => handleApprove(item)}>
            Approve
          </ApproveBtn>
        )}

        {/* Reject: if pending or approved */}
        {["pending", "approved"].includes(item.status) && (
          <RejectBtn disabled={busy} onClick={() => openRejectModal(item)}>
            Reject
          </RejectBtn>
        )}

        {/* Pay via SAP: only if approved */}
        {item.status === "approved" && (
          <PaidBtn disabled={busy} onClick={() => openPaymentModal(item)}>
            Pay
          </PaidBtn>
        )}

        {/* Process Delete: if delete_requested */}
        {item.delete_requested === 1 && !["paid", "rejected", "deleted"].includes(item.status) && (
          <DeleteBtn disabled={busy} onClick={() => handleProcessDelete(item)}>
            Process Delete
          </DeleteBtn>
        )}

        {/* View Lines: advance type with lines */}
        {item.intimation_type === "advance" && item.lines?.length > 0 && (
          <ViewBtn onClick={() => openLinesModal(item)}>
            Lines ({item.lines.length})
          </ViewBtn>
        )}

        {/* View Proforma */}
        {item.proforma_invoice_file && (
          <ViewBtn onClick={() => openProformaModal(item)}>
            Proforma
          </ViewBtn>
        )}
      </ActionGroup>
    );
  };

  /* ── Render a single table section ── */
  const renderTable = (items) => {
    if (items.length === 0) {
      return <EmptyState>No intimations in this period</EmptyState>;
    }

    return (
      <TableWrapper>
        <Table>
          <thead>
            <tr>
              <th>#</th>
              <SortableTh onClick={() => handleSort("intimation_type")}>
                Type{sortIndicator("intimation_type")}
              </SortableTh>
              <SortableTh onClick={() => handleSort("vendor_name")}>
                Vendor{sortIndicator("vendor_name")}
              </SortableTh>
              <th>PO / Invoice</th>
              <SortableTh onClick={() => handleSort("requested_amount")}>
                Amount{sortIndicator("requested_amount")}
              </SortableTh>
              <th>Submitted By</th>
              <SortableTh onClick={() => handleSort("submitted_at")}>
                Time{sortIndicator("submitted_at")}
              </SortableTh>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, idx) => (
              <tr key={item.id}>
                <td>{idx + 1}</td>
                <td style={{ textTransform: "capitalize" }}>{item.intimation_type}</td>
                <td title={item.vendor_code}>
                  {item.vendor_name}
                  <br />
                  <span style={{ fontSize: "10px", color: "#999" }}>{item.vendor_code}</span>
                </td>
                <td>{item.intimation_type === "credit" ? item.invoice_number : item.po_number || "-"}</td>
                <td>{formatCurrency(item.requested_amount)}</td>
                <td>{item.submitted_by}</td>
                <td>
                  {formatDate(item.submitted_at)}
                  <br />
                  <span style={{ fontSize: "10px", color: "#999" }}>{formatTime(item.submitted_at)}</span>
                </td>
                <td>
                  <StatusBadge status={item.status}>{item.status}</StatusBadge>
                  {item.delete_requested === 1 && <DeleteRequestBadge>DEL REQ</DeleteRequestBadge>}
                </td>
                <td>{renderActions(item)}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      </TableWrapper>
    );
  };

  /* ──────────────────── RENDER ──────────────────── */

  return (
    <ThemeProvider theme={theme}>
      <Toaster position="top-right" toastOptions={{ duration: 5000 }} />
      <Header />
      <div className="layout-wrapper" style={{ display: "flex", flexDirection: "column", width: "100%" }}>
        <Container
          fluid
          style={{
            backgroundColor: theme.backgroundColor,
            color: theme.textColor,
            minHeight: "100vh",
            padding: "20px",
            paddingTop: "84px",
            marginLeft: isPinned ? "210px" : "48px",
            transition: "margin-left 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
            width: isPinned ? "calc(100% - 210px)" : "calc(100% - 48px)",
          }}
          className="main-content-container"
        >
          <Sidebar />

          <ActivityContainer>
            <h2>PI Raised Intimations</h2>

            {/* ── Filters ── */}
            <FilterContainer>
              <Select value={filters.status} onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))}>
                <option value="">All Status</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="paid">Paid</option>
                <option value="rejected">Rejected</option>
                <option value="deleted">Deleted</option>
              </Select>

              <Select value={filters.type} onChange={(e) => setFilters((p) => ({ ...p, type: e.target.value }))}>
                <option value="">All Types</option>
                <option value="credit">Credit</option>
                <option value="advance">Advance</option>
              </Select>

              <RefreshButton onClick={fetchData} disabled={loading}>
                Refresh
              </RefreshButton>
            </FilterContainer>

            {/* ── Content ── */}
            {loading ? (
              <Spinner />
            ) : data.length === 0 ? (
              <EmptyState>No intimations found for the selected filters.</EmptyState>
            ) : (
              DATE_GROUPS.map((section) => {
                const items = grouped[section];
                if (items.length === 0) return null;

                return (
                  <AccordionSection key={section}>
                    <AccordionHeader onClick={() => toggleSection(section)}>
                      <AccordionTitle>
                        <ChevronIcon $open={expanded[section]}>&#9660;</ChevronIcon>
                        {section}
                        <CountBadge>{items.length}</CountBadge>
                      </AccordionTitle>
                    </AccordionHeader>
                    <AccordionBody $open={expanded[section]}>
                      {renderTable(items)}
                    </AccordionBody>
                  </AccordionSection>
                );
              })
            )}
          </ActivityContainer>
        </Container>
      </div>
      <Footer theme={theme} isPinned={isPinned} />

      {/* ── Reject Modal ── */}
      {rejectModal.open && (
        <Modal onClick={() => setRejectModal({ open: false, item: null, remarks: "" })}>
          <ModalContent onClick={(e) => e.stopPropagation()}>
            <ModalHeader>
              <h3>Reject Intimation #{rejectModal.item?.id}</h3>
              <CloseButton onClick={() => setRejectModal({ open: false, item: null, remarks: "" })}>
                &times;
              </CloseButton>
            </ModalHeader>

            <InfoStrip>
              <span><strong>Vendor:</strong> {rejectModal.item?.vendor_name}</span>
              <span><strong>Amount:</strong> {formatCurrency(rejectModal.item?.requested_amount)}</span>
              <span><strong>Type:</strong> {rejectModal.item?.intimation_type}</span>
            </InfoStrip>

            <FormGroup>
              <label>Remarks (optional)</label>
              <textarea
                rows={3}
                value={rejectModal.remarks}
                onChange={(e) => setRejectModal((p) => ({ ...p, remarks: e.target.value }))}
                placeholder="Enter reason for rejection..."
              />
            </FormGroup>

            <ModalActions>
              <CancelBtn onClick={() => setRejectModal({ open: false, item: null, remarks: "" })}>
                Cancel
              </CancelBtn>
              <ConfirmBtn
                $variant="danger"
                disabled={actionLoading.has(rejectModal.item?.id)}
                onClick={handleRejectConfirm}
              >
                {actionLoading.has(rejectModal.item?.id) ? "Rejecting..." : "Confirm Reject"}
              </ConfirmBtn>
            </ModalActions>
          </ModalContent>
        </Modal>
      )}

      {/* ── Lines Modal ── */}
      {linesModal.open && (
        <Modal onClick={() => setLinesModal({ open: false, item: null })}>
          <ModalContent $wide onClick={(e) => e.stopPropagation()}>
            <ModalHeader>
              <h3>Line Items — PO {linesModal.item?.po_number}</h3>
              <CloseButton onClick={() => setLinesModal({ open: false, item: null })}>
                &times;
              </CloseButton>
            </ModalHeader>

            <InfoStrip>
              <span><strong>Vendor:</strong> {linesModal.item?.vendor_name} ({linesModal.item?.vendor_code})</span>
              <span><strong>Status:</strong> <StatusBadge status={linesModal.item?.status}>{linesModal.item?.status}</StatusBadge></span>
              <span><strong>Total:</strong> {formatCurrency(linesModal.item?.requested_amount)}</span>
              <span><strong>Submitted:</strong> {linesModal.item?.submitted_by} on {formatDate(linesModal.item?.submitted_at)}</span>
            </InfoStrip>

            <TableWrapper>
              <LinesTable>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Item Code</th>
                    <th>Description</th>
                    <th>Qty</th>
                    <th>Price</th>
                    <th>Line Total</th>
                  </tr>
                </thead>
                <tbody>
                  {(linesModal.item?.lines || []).map((line, i) => (
                    <tr key={line.id || i}>
                      <td>{line.line_num}</td>
                      <td>{line.item_code || "-"}</td>
                      <td style={{ whiteSpace: "normal", minWidth: "180px" }}>{line.item_description || "-"}</td>
                      <td>{Math.round(line.quantity)}</td>
                      <td>{formatCurrency(line.price)}</td>
                      <td>{formatCurrency(line.line_total)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={5} style={{ textAlign: "right" }}>Total</td>
                    <td>{formatCurrency(linesModal.item?.requested_amount)}</td>
                  </tr>
                </tfoot>
              </LinesTable>
            </TableWrapper>

            <ModalActions>
              <CancelBtn onClick={() => setLinesModal({ open: false, item: null })}>Close</CancelBtn>
            </ModalActions>
          </ModalContent>
        </Modal>
      )}

      {/* ── Proforma Modal ── */}
      {proformaModal.open && (
        <Modal onClick={() => setProformaModal({ open: false, files: [], item: null })}>
          <ModalContent $wide onClick={(e) => e.stopPropagation()}>
            <ModalHeader>
              <h3>Proforma Invoice — #{proformaModal.item?.id}</h3>
              <CloseButton onClick={() => setProformaModal({ open: false, files: [], item: null })}>
                &times;
              </CloseButton>
            </ModalHeader>

            <InfoStrip>
              <span><strong>Vendor:</strong> {proformaModal.item?.vendor_name}</span>
              <span><strong>Amount:</strong> {formatCurrency(proformaModal.item?.requested_amount)}</span>
            </InfoStrip>

            {proformaModal.files.length === 0 ? (
              <EmptyState>No proforma files attached</EmptyState>
            ) : (
              proformaModal.files.map((filename, i) => {
                const ext = filename.split(".").pop().toLowerCase();
                const fileUrl = `${apiConfig.baseURL}/uploads/payment_intimations/${filename}`;

                return (
                  <div key={i} style={{ marginBottom: "12px" }}>
                    <p style={{ fontSize: "12px", fontWeight: 600, marginBottom: "4px" }}>
                      File {i + 1}: {filename}
                    </p>
                    {["pdf"].includes(ext) ? (
                      <iframe
                        src={fileUrl}
                        title={filename}
                        style={{ width: "100%", height: "500px", border: "1px solid #e0e0e0", borderRadius: "6px" }}
                      />
                    ) : (
                      <img
                        src={fileUrl}
                        alt={filename}
                        style={{ maxWidth: "100%", borderRadius: "6px", border: "1px solid #e0e0e0" }}
                      />
                    )}
                  </div>
                );
              })
            )}

            <ModalActions>
              <CancelBtn onClick={() => setProformaModal({ open: false, files: [], item: null })}>Close</CancelBtn>
            </ModalActions>
          </ModalContent>
        </Modal>
      )}

      {/* ── SAP Payment Modal ── */}
      {paymentModal.open && (
        <Modal onClick={() => setPaymentModal({ open: false, item: null, bankAccount: "", utrNumber: "" })}>
          <ModalContent onClick={(e) => e.stopPropagation()}>
            <ModalHeader>
              <h3>SAP Payment — Intimation #{paymentModal.item?.id}</h3>
              <CloseButton onClick={() => setPaymentModal({ open: false, item: null, bankAccount: "", utrNumber: "" })}>
                &times;
              </CloseButton>
            </ModalHeader>

            {/* Vendor & Payment Info Card */}
            <div style={{
              margin: "0 0 16px 0",
              borderRadius: "12px",
              overflow: "hidden",
              border: "1px solid #e0e0e0",
              boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
            }}>
              {/* Vendor Header */}
              <div style={{
                padding: "14px 16px",
                background: "linear-gradient(135deg, #1a237e 0%, #283593 100%)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}>
                <div>
                  <div style={{ color: "rgba(255,255,255,0.6)", fontSize: "10px", textTransform: "uppercase", letterSpacing: "1px", marginBottom: "4px" }}>Vendor</div>
                  <div style={{ color: "#fff", fontSize: "15px", fontWeight: 700 }}>{paymentModal.item?.vendor_name}</div>
                  <div style={{ color: "rgba(255,255,255,0.7)", fontSize: "11px", marginTop: "2px" }}>{paymentModal.item?.vendor_code}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ color: "rgba(255,255,255,0.6)", fontSize: "10px", textTransform: "uppercase", letterSpacing: "1px", marginBottom: "4px" }}>Paying</div>
                  <div style={{ color: "#fff", fontSize: "20px", fontWeight: 800 }}>{formatCurrency(paymentModal.item?.requested_amount)}</div>
                </div>
              </div>

              {/* Type & Document */}
              <div style={{
                padding: "10px 16px",
                background: "#f8f9fa",
                display: "flex",
                gap: "24px",
                alignItems: "center",
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <span style={{
                    padding: "3px 10px",
                    borderRadius: "20px",
                    fontSize: "11px",
                    fontWeight: 700,
                    textTransform: "uppercase",
                    letterSpacing: "0.5px",
                    background: paymentModal.item?.intimation_type === "credit" ? "#e3f2fd" : "#fff3e0",
                    color: paymentModal.item?.intimation_type === "credit" ? "#1565c0" : "#e65100",
                  }}>
                    {paymentModal.item?.intimation_type}
                  </span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "13px" }}>
                  <span style={{ color: "#6c757d" }}>{paymentModal.item?.intimation_type === "credit" ? "Invoice" : "PO"} #</span>
                  <span style={{ fontWeight: 700, color: "#212529" }}>
                    {paymentModal.item?.intimation_type === "credit" ? paymentModal.item?.invoice_number : paymentModal.item?.po_number}
                  </span>
                </div>
              </div>
            </div>

            {/* Balance Info from SAP */}
            {balanceLoading ? (
              <div style={{ padding: "16px", background: "linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%)", borderRadius: "12px", margin: "16px 0", fontSize: "13px", color: "#666", textAlign: "center" }}>
                <div style={{ display: "inline-block", width: "16px", height: "16px", border: "2px solid #6c757d", borderTop: "2px solid transparent", borderRadius: "50%", animation: "spin 1s linear infinite", marginRight: "8px", verticalAlign: "middle" }} />
                Fetching balance from SAP...
              </div>
            ) : balanceInfo ? (
              <div style={{
                margin: "16px 0",
                borderRadius: "12px",
                overflow: "hidden",
                border: balanceInfo.warning ? "1px solid #ffc107" : "1px solid #e0e0e0",
                boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
              }}>
                {/* Header */}
                <div style={{
                  padding: "10px 16px",
                  background: balanceInfo.isAdvance ? "linear-gradient(135deg, #fff3e0 0%, #ffe0b2 100%)" : balanceInfo.warning ? "linear-gradient(135deg, #fff3cd 0%, #ffe69c 100%)" : "linear-gradient(135deg, #e8f5e9 0%, #c8e6c9 100%)",
                  fontSize: "12px",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                  color: balanceInfo.isAdvance ? "#e65100" : balanceInfo.warning ? "#856404" : "#2e7d32",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}>
                  <span>{balanceInfo.isAdvance ? "Advance Payment" : "SAP Balance"} — {paymentModal.item?.intimation_type === "credit" ? `Invoice #${paymentModal.item?.invoice_number}` : `PO #${paymentModal.item?.po_number}`}</span>
                  {balanceInfo.warning && <span style={{ fontSize: "14px" }}>!</span>}
                </div>

                {/* Body */}
                <div style={{ padding: "16px", background: "#fff" }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ color: "#6c757d", fontSize: "13px" }}>{balanceInfo.isAdvance ? "PO Amount" : `Bill Amount (Invoice #${paymentModal.item?.invoice_number})`}</span>
                      <span style={{ fontWeight: 600, fontSize: "14px" }}>{formatCurrency(balanceInfo.docTotal)}</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ color: "#6c757d", fontSize: "13px" }}>{balanceInfo.isAdvance ? "Advance Already Paid" : "Already Paid"}</span>
                      <span style={{ fontWeight: 600, fontSize: "14px", color: balanceInfo.paidToDate > 0 ? "#0d6efd" : "#6c757d" }}>{formatCurrency(balanceInfo.paidToDate)}</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderTop: "1px dashed #dee2e6", borderBottom: "1px dashed #dee2e6" }}>
                      <span style={{ color: "#212529", fontSize: "13px", fontWeight: 600 }}>{balanceInfo.isAdvance ? "Remaining PO Budget" : "Open Balance"}</span>
                      <span style={{ fontWeight: 700, fontSize: "16px", color: "#0d6efd" }}>{formatCurrency(balanceInfo.openBalance)}</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ color: "#6c757d", fontSize: "13px" }}>This Payment</span>
                      <span style={{ fontWeight: 600, fontSize: "14px", color: "#e65100" }}>- {formatCurrency(balanceInfo.requestedAmount)}</span>
                    </div>
                  </div>

                  {/* Remaining after payment */}
                  {balanceInfo.remainingAfterPayment != null && (
                    <div style={{
                      marginTop: "12px",
                      padding: "12px 16px",
                      borderRadius: "8px",
                      background: balanceInfo.remainingAfterPayment < 0 ? "linear-gradient(135deg, #ffebee 0%, #ffcdd2 100%)" : balanceInfo.remainingAfterPayment === 0 ? "linear-gradient(135deg, #e8f5e9 0%, #c8e6c9 100%)" : "linear-gradient(135deg, #f3f4f6 0%, #e5e7eb 100%)",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}>
                      <span style={{ fontSize: "13px", fontWeight: 600, color: "#374151" }}>
                        {balanceInfo.remainingAfterPayment === 0 ? "Fully Settled" : "Remaining After Payment"}
                      </span>
                      <span style={{
                        fontWeight: 800,
                        fontSize: "18px",
                        color: balanceInfo.remainingAfterPayment < 0 ? "#dc3545" : balanceInfo.remainingAfterPayment === 0 ? "#198754" : "#374151",
                      }}>
                        {formatCurrency(balanceInfo.remainingAfterPayment)}
                      </span>
                    </div>
                  )}

                  {/* Warning */}
                  {balanceInfo.warning && (
                    <div style={{
                      marginTop: "10px",
                      padding: "8px 12px",
                      borderRadius: "6px",
                      background: "#fff3cd",
                      color: "#856404",
                      fontSize: "12px",
                      fontWeight: 600,
                    }}>
                      {balanceInfo.warning}
                    </div>
                  )}
                </div>
              </div>
            ) : null}

            <FormGroup>
              <label>Bank Account *</label>
              {bankLoading ? (
                <p style={{ fontSize: "13px", color: "#999" }}>Loading bank accounts...</p>
              ) : (
                <select
                  value={paymentModal.bankAccount}
                  onChange={(e) => setPaymentModal((p) => ({ ...p, bankAccount: e.target.value }))}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #d0d0d0", fontSize: "14px" }}
                >
                  <option value="">Select bank account</option>
                  {bankAccounts.map((bank) => (
                    <option key={bank.code || bank.Code} value={bank.code || bank.Code}>
                      {bank.code || bank.Code} - {bank.name || bank.Name}
                    </option>
                  ))}
                </select>
              )}
            </FormGroup>

            <FormGroup>
              <label>UTR Number *</label>
              <input
                type="text"
                value={paymentModal.utrNumber}
                onChange={(e) => setPaymentModal((p) => ({ ...p, utrNumber: e.target.value }))}
                placeholder="Enter UTR / transaction reference"
                style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #d0d0d0", fontSize: "14px" }}
              />
            </FormGroup>

            <ModalActions>
              <CancelBtn onClick={() => setPaymentModal({ open: false, item: null, bankAccount: "", utrNumber: "" })}>
                Cancel
              </CancelBtn>
              <ConfirmBtn
                disabled={actionLoading.has(paymentModal.item?.id) || !paymentModal.bankAccount || !paymentModal.utrNumber.trim() || (balanceInfo && !balanceInfo.canPay)}
                onClick={handlePaymentConfirm}
              >
                {actionLoading.has(paymentModal.item?.id) ? "Posting to SAP..." : (balanceInfo && !balanceInfo.canPay) ? "Insufficient Balance" : "Confirm Payment"}
              </ConfirmBtn>
            </ModalActions>
          </ModalContent>
        </Modal>
      )}
    </ThemeProvider>
  );
};

export default PIRaisedIntimations;
