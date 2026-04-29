import React, { useState, useEffect, useCallback, useContext } from "react";
import { Container } from "react-bootstrap";
import { SidebarContext } from "../../shared/context/SidebarContext";
import { useTheme } from "../../shared/context/ThemeContext";
import { useAuth } from "../auth/AuthContext";
import Header from "../../shared/layout/Header/Header";
import Sidebar from "../../shared/layout/Sidebar/Sidebar";
import api from "../../config/axiosInstance";
import { apiConfig } from "../../config/apiConfig";
import {
  ActivityContainer,
  ActionButton,
  TitleContainer,
  TableWrapper,
} from "./TadaStatus.styles";
import { Tag, Modal, Input, Spin, Empty, Badge, Tooltip, Checkbox, message } from "antd";
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  ReloadOutlined,
  WarningOutlined,
} from "@ant-design/icons";

const { TextArea } = Input;

const VisitConflicts = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const { isPinned } = useContext(SidebarContext);

  const [conflicts, setConflicts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState({});
  const [bulkLoading, setBulkLoading] = useState(false);

  // Selection
  const [selectedIds, setSelectedIds] = useState(new Set());

  // Bulk confirm modal
  const [bulkConfirmModalOpen, setBulkConfirmModalOpen] = useState(false);

  // Reject modal
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectingClaim, setRejectingClaim] = useState(null);
  const [rejectReason, setRejectReason] = useState("");

  // Confirm modal
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [confirmingClaim, setConfirmingClaim] = useState(null);

  // Detail modal
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [detailClaim, setDetailClaim] = useState(null);

  const fetchConflicts = useCallback(async () => {
    setLoading(true);
    try {
      await api.get("/cache/clear").catch(() => {});
      const res = await api.get(apiConfig.endpoints.visitConflicts);
      const data = res.data?.data || [];
      setConflicts(data);
      setSelectedIds(new Set());
    } catch (err) {
      console.error("Failed to fetch visit conflicts:", err);
      message.error("Failed to fetch visit conflicts");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchConflicts();
  }, [fetchConflicts]);

  // ── Selection handlers ─────────────────────────────────────────────
  const toggleSelect = (tadaId) => {
    const id = Number(tadaId);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === conflicts.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(conflicts.map((c) => Number(c.TadaID))));
    }
  };

  // ── Bulk confirm ──────────────────────────────────────────────────
  const handleBulkConfirm = async () => {
    setBulkConfirmModalOpen(false);
    setBulkLoading(true);

    const ids = Array.from(selectedIds);
    let successCount = 0;
    let failCount = 0;

    for (const tadaId of ids) {
      try {
        await api.post(apiConfig.endpoints.resolveVisitConflict, {
          tada_claim_id: tadaId,
          resolution: "confirmed",
          reason: "Visit confirmed by manager (bulk)",
          resolved_by: user?.name || "Manager",
          resolved_by_id: user?.id || user?.username,
        });
        successCount++;
      } catch (err) {
        console.error(`Bulk confirm failed for #${tadaId}:`, err);
        failCount++;
      }
    }

    if (successCount > 0) message.success(`${successCount} visit(s) confirmed`);
    if (failCount > 0) message.error(`${failCount} confirmation(s) failed`);

    setBulkLoading(false);
    setSelectedIds(new Set());
    fetchConflicts();
  };

  // ── Confirm visit ─────────────────────────────────────────────────
  const openConfirmModal = (conflict) => {
    setConfirmingClaim(conflict);
    setConfirmModalOpen(true);
  };

  const handleConfirm = async () => {
    if (!confirmingClaim) return;
    const tadaId = confirmingClaim.TadaID;
    setConfirmModalOpen(false);
    setActionLoading((prev) => ({ ...prev, [tadaId]: "confirming" }));

    try {
      await api.post(apiConfig.endpoints.resolveVisitConflict, {
        tada_claim_id: tadaId,
        resolution: "confirmed",
        reason: "Visit confirmed by manager",
        resolved_by: user?.name || "Manager",
        resolved_by_id: user?.id || user?.username,
      });

      message.success(`TADA #${tadaId} — visit confirmed, moved to waiting`);
      setConflicts((prev) => prev.filter((c) => c.TadaID !== tadaId));
    } catch (err) {
      const errMsg = err.response?.data?.message || err.message;
      message.error(`Failed to confirm: ${errMsg}`);
    } finally {
      setActionLoading((prev) => ({ ...prev, [tadaId]: null }));
      setConfirmingClaim(null);
    }
  };

  // ── Reject ────────────────────────────────────────────────────────
  const openRejectModal = (conflict) => {
    setRejectingClaim(conflict);
    setRejectReason("");
    setRejectModalOpen(true);
  };

  const handleReject = async () => {
    if (!rejectingClaim) return;
    const tadaId = rejectingClaim.TadaID;

    setActionLoading((prev) => ({ ...prev, [tadaId]: "rejecting" }));
    setRejectModalOpen(false);

    try {
      await api.post(apiConfig.endpoints.resolveVisitConflict, {
        tada_claim_id: tadaId,
        resolution: "rejected",
        reason: rejectReason || "Visit conflict rejected by manager",
        resolved_by: user?.name || "Manager",
        resolved_by_id: user?.id || user?.username,
      });

      message.success(`TADA #${tadaId} rejected`);
      setConflicts((prev) => prev.filter((c) => c.TadaID !== tadaId));
    } catch (err) {
      const errMsg = err.response?.data?.message || err.message;
      message.error(`Failed to reject: ${errMsg}`);
    } finally {
      setActionLoading((prev) => ({ ...prev, [tadaId]: null }));
      setRejectingClaim(null);
    }
  };

  // ── Detail modal ──────────────────────────────────────────────────
  const openDetailModal = (conflict) => {
    setDetailClaim(conflict);
    setDetailModalOpen(true);
  };

  // ── Helpers ───────────────────────────────────────────────────────
  const formatDate = (d) => {
    if (!d) return "-";
    return new Date(d).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatAmount = (val) => {
    if (!val && val !== 0) return "-";
    return `\u20B9${Number(val).toLocaleString("en-IN")}`;
  };

  const getConflictReason = (conflict) => {
    if (conflict.WhatsappResponse === "NO") {
      return { text: "Customer said NO", color: "red" };
    }
    return { text: "No response (overdue)", color: "orange" };
  };

  return (
    <>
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
            <TitleContainer theme={theme}>
              <div>
                <h5 style={{ margin: 0, fontWeight: 700, color: theme.titleColor }}>
                  Visit Conflicts
                </h5>
                <span style={{ fontSize: 12, opacity: 0.7 }}>
                  Resolve visits where customer didn't confirm
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <Badge count={conflicts.length} showZero color="#f5222d" overflowCount={999}>
                  <Tag color="red" style={{ fontSize: 13, padding: "2px 10px" }}>
                    <WarningOutlined /> Conflicts
                  </Tag>
                </Badge>

                {selectedIds.size > 0 && (
                  <ActionButton
                    theme={theme}
                    icon={<CheckCircleOutlined />}
                    loading={bulkLoading}
                    onClick={() => setBulkConfirmModalOpen(true)}
                    style={{ background: "#52c41a", borderColor: "#52c41a" }}
                  >
                    Confirm Selected ({selectedIds.size})
                  </ActionButton>
                )}

                <ActionButton
                  theme={theme}
                  icon={<ReloadOutlined />}
                  onClick={fetchConflicts}
                  loading={loading}
                >
                  Refresh
                </ActionButton>
              </div>
            </TitleContainer>

            {loading ? (
              <div style={{ textAlign: "center", padding: 60 }}>
                <Spin size="large" />
              </div>
            ) : conflicts.length === 0 ? (
              <Empty description="No visit conflicts" style={{ padding: 60 }} />
            ) : (
              <TableWrapper theme={theme}>
                <table>
                  <thead>
                    <tr>
                      <th style={{ width: 40, textAlign: "center" }}>
                        <Checkbox
                          checked={conflicts.length > 0 && selectedIds.size === conflicts.length}
                          indeterminate={selectedIds.size > 0 && selectedIds.size < conflicts.length}
                          onChange={toggleSelectAll}
                        />
                      </th>
                      <th>#</th>
                      <th>TADA ID</th>
                      <th>Service Call</th>
                      <th>Technician</th>
                      <th>Customer</th>
                      <th>Phone</th>
                      <th>Visit Date</th>
                      <th>Amount</th>
                      <th>Conflict Reason</th>
                      <th style={{ textAlign: "center" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {conflicts.map((conflict, idx) => {
                      const tadaId = Number(conflict.TadaID);
                      const isConfirming = actionLoading[tadaId] === "confirming";
                      const isRejecting = actionLoading[tadaId] === "rejecting";
                      const isBusy = isConfirming || isRejecting || bulkLoading;
                      const reason = getConflictReason(conflict);
                      const isSelected = selectedIds.has(tadaId);

                      return (
                        <tr
                          key={tadaId}
                          style={{
                            backgroundColor: isSelected ? "rgba(24, 144, 255, 0.06)" : undefined,
                          }}
                        >
                          <td style={{ textAlign: "center" }}>
                            <Checkbox
                              checked={isSelected}
                              onChange={() => toggleSelect(tadaId)}
                            />
                          </td>
                          <td>{idx + 1}</td>
                          <td>
                            <a
                              href="#"
                              onClick={(e) => {
                                e.preventDefault();
                                openDetailModal(conflict);
                              }}
                              style={{ color: "#1890ff", fontWeight: 600 }}
                            >
                              {tadaId}
                            </a>
                          </td>
                          <td>{conflict.ServiceCallID || "-"}</td>
                          <td>
                            <div style={{ fontWeight: 500 }}>{conflict.TechnicianName || "-"}</div>
                            <div style={{ fontSize: 11, opacity: 0.6 }}>
                              ID: {conflict.TechnicianID || "-"}
                            </div>
                          </td>
                          <td>{conflict.CustomerName || "-"}</td>
                          <td>
                            {conflict.CustomerPhone ? (
                              <a href={`tel:${conflict.CustomerPhone}`} style={{ color: "#1890ff" }}>
                                {conflict.CustomerPhone}
                              </a>
                            ) : "-"}
                          </td>
                          <td>{formatDate(conflict.VisitDate)}</td>
                          <td style={{ fontWeight: 600 }}>
                            {formatAmount(conflict.TotalAmount)}
                          </td>
                          <td>
                            <Tag color={reason.color}>{reason.text}</Tag>
                          </td>
                          <td style={{ textAlign: "center" }}>
                            <div style={{ display: "flex", gap: 6, justifyContent: "center" }}>
                              <Tooltip title="Confirm Visit">
                                <ActionButton
                                  theme={theme}
                                  size="small"
                                  icon={<CheckCircleOutlined />}
                                  loading={isConfirming}
                                  disabled={isBusy}
                                  onClick={() => openConfirmModal(conflict)}
                                  style={{ background: "#52c41a", borderColor: "#52c41a" }}
                                >
                                  Confirm
                                </ActionButton>
                              </Tooltip>
                              <Tooltip title="Reject Visit">
                                <ActionButton
                                  theme={theme}
                                  size="small"
                                  icon={<CloseCircleOutlined />}
                                  loading={isRejecting}
                                  disabled={isBusy}
                                  onClick={() => openRejectModal(conflict)}
                                  style={{ background: "#f5222d", borderColor: "#f5222d" }}
                                >
                                  Reject
                                </ActionButton>
                              </Tooltip>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </TableWrapper>
            )}
          </ActivityContainer>
        </Container>
      </div>

      {/* Bulk Confirm Modal */}
      <Modal
        title="Bulk Confirm Visits"
        open={bulkConfirmModalOpen}
        onOk={handleBulkConfirm}
        onCancel={() => setBulkConfirmModalOpen(false)}
        okText={`Confirm ${selectedIds.size} Visit(s)`}
        okButtonProps={{ style: { background: "#52c41a", borderColor: "#52c41a" } }}
      >
        <p>Are you sure you want to confirm <strong>{selectedIds.size}</strong> selected visit(s)? This is <strong>irreversible</strong> — all selected TADAs will move to <strong>waiting</strong>.</p>
        <div style={{ maxHeight: 200, overflowY: "auto", marginTop: 12 }}>
          {Array.from(selectedIds).map((id) => {
            const conflict = conflicts.find((c) => Number(c.TadaID) === id);
            return conflict ? (
              <div
                key={id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  padding: "4px 0",
                  borderBottom: "1px solid #f0f0f0",
                  fontSize: 13,
                }}
              >
                <span>#{conflict.TadaID} — {conflict.TechnicianName}</span>
                <span style={{ fontWeight: 600 }}>{formatAmount(conflict.TotalAmount)}</span>
              </div>
            ) : null;
          })}
        </div>
        <div style={{ marginTop: 12, fontWeight: 600, textAlign: "right" }}>
          Total: {formatAmount(
            Array.from(selectedIds).reduce((sum, id) => {
              const c = conflicts.find((c) => Number(c.TadaID) === id);
              return sum + (c?.TotalAmount || 0);
            }, 0)
          )}
        </div>
      </Modal>

      {/* Confirm Modal */}
      <Modal
        title={`Confirm Visit — TADA #${confirmingClaim?.TadaID}`}
        open={confirmModalOpen}
        onOk={handleConfirm}
        onCancel={() => {
          setConfirmModalOpen(false);
          setConfirmingClaim(null);
        }}
        okText="Yes, Confirm Visit"
        okButtonProps={{ style: { background: "#52c41a", borderColor: "#52c41a" } }}
      >
        <p>Are you sure the technician visited the customer? This action is <strong>irreversible</strong> — the TADA will move to <strong>waiting</strong> for approval.</p>
        <div style={{ background: "#f6ffed", border: "1px solid #b7eb8f", borderRadius: 6, padding: 12, marginTop: 12 }}>
          <p style={{ marginBottom: 6 }}><strong>Technician:</strong> {confirmingClaim?.TechnicianName}</p>
          <p style={{ marginBottom: 6 }}><strong>Customer:</strong> {confirmingClaim?.CustomerName}</p>
          <p style={{ marginBottom: 6 }}><strong>Visit Date:</strong> {formatDate(confirmingClaim?.VisitDate)}</p>
          <p style={{ marginBottom: 0 }}><strong>Amount:</strong> {formatAmount(confirmingClaim?.TotalAmount)}</p>
        </div>
      </Modal>

      {/* Reject Modal */}
      <Modal
        title={`Reject Visit — TADA #${rejectingClaim?.TadaID}`}
        open={rejectModalOpen}
        onOk={handleReject}
        onCancel={() => {
          setRejectModalOpen(false);
          setRejectingClaim(null);
        }}
        okText="Reject"
        okButtonProps={{ danger: true }}
      >
        <p style={{ marginBottom: 8 }}>
          <strong>Technician:</strong> {rejectingClaim?.TechnicianName}
        </p>
        <p style={{ marginBottom: 8 }}>
          <strong>Customer:</strong> {rejectingClaim?.CustomerName}
        </p>
        <p style={{ marginBottom: 8 }}>
          <strong>Amount:</strong> {formatAmount(rejectingClaim?.TotalAmount)}
        </p>
        <TextArea
          rows={3}
          placeholder="Enter rejection reason..."
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
        />
      </Modal>

      {/* Detail Modal */}
      <Modal
        title={`Visit Conflict — TADA #${detailClaim?.TadaID}`}
        open={detailModalOpen}
        onCancel={() => setDetailModalOpen(false)}
        footer={null}
        width={500}
      >
        {detailClaim && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px 20px" }}>
            <DetailField label="TADA ID" value={detailClaim.TadaID} />
            <DetailField label="Service Call" value={detailClaim.ServiceCallID} />
            <DetailField label="Technician" value={detailClaim.TechnicianName} />
            <DetailField label="Technician ID" value={detailClaim.TechnicianID} />
            <DetailField label="Customer" value={detailClaim.CustomerName} />
            <DetailField label="Phone" value={detailClaim.CustomerPhone} />
            <DetailField label="Station Type" value="In Station" />
            <DetailField label="Visit Date" value={formatDate(detailClaim.VisitDate)} />
            <DetailField label="Scheduled Date" value={formatDate(detailClaim.ScheduledVisitDate)} />
            <DetailField label="Scheduled Time" value={detailClaim.ScheduledVisitTime || "-"} />
            <DetailField label="Amount" value={formatAmount(detailClaim.TotalAmount)} />
            <DetailField label="Visit #" value={detailClaim.VisitNumber || 1} />
            <div style={{ gridColumn: "1 / -1" }}>
              <DetailField
                label="Conflict Reason"
                value={
                  <Tag color={getConflictReason(detailClaim).color}>
                    {getConflictReason(detailClaim).text}
                  </Tag>
                }
              />
            </div>
            <DetailField label="Source DB" value={detailClaim.SourceDB} />
            <DetailField label="Created" value={formatDate(detailClaim.CreatedAt)} />
          </div>
        )}
      </Modal>
    </>
  );
};

const getConflictReasonStatic = (conflict) => {
  if (conflict?.WhatsappResponse === "NO") {
    return { text: "Customer said NO", color: "red" };
  }
  return { text: "No response (overdue)", color: "orange" };
};

const DetailField = ({ label, value }) => (
  <div>
    <div style={{ fontSize: 11, opacity: 0.6, marginBottom: 2 }}>{label}</div>
    <div style={{ fontSize: 13, fontWeight: 500 }}>{value || "-"}</div>
  </div>
);

export default VisitConflicts;
