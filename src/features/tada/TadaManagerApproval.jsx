import React, { useState, useEffect, useCallback, useContext } from "react";
import { Container } from "react-bootstrap";
import { SidebarContext } from "../../shared/context/SidebarContext";
import { useTheme } from "../../shared/context/ThemeContext";
import { useAuth } from "../auth/AuthContext";
import Header from "../../shared/layout/Header/Header";
import Sidebar from "../../shared/layout/Sidebar/Sidebar";
import api from "../../config/axiosInstance";
import { apiConfig } from "../../config/apiConfig";
import { getStatusColor, buildFileUrl, getFileList } from "./utils/tadaUtils";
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
  FileImageOutlined,
  FileExcelOutlined,
} from "@ant-design/icons";
import ManagerExportModal from "./components/ManagerExportModal";

const { TextArea } = Input;

const TadaManagerApproval = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const { isPinned } = useContext(SidebarContext);

  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState({});
  const [bulkLoading, setBulkLoading] = useState(false);

  // Selection
  const [selectedIds, setSelectedIds] = useState(new Set());

  // Reject modal
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectingClaim, setRejectingClaim] = useState(null);
  const [rejectReason, setRejectReason] = useState("");

  // Bill viewer modal
  const [billModalOpen, setBillModalOpen] = useState(false);
  const [billFiles, setBillFiles] = useState([]);
  const [billClaimId, setBillClaimId] = useState(null);

  // Detail modal
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [detailClaim, setDetailClaim] = useState(null);

  // Single approve confirm modal
  const [approveModalOpen, setApproveModalOpen] = useState(false);
  const [approvingClaim, setApprovingClaim] = useState(null);

  // Bulk approve confirm modal
  const [bulkApproveModalOpen, setBulkApproveModalOpen] = useState(false);
  // Export modal
  const [exportModalOpen, setExportModalOpen] = useState(false);

  const fetchWaitingClaims = useCallback(async () => {
    setLoading(true);
    try {
      await api.get("/cache/clear").catch(() => {});
      const res = await api.get(apiConfig.endpoints.getTadaClaims, {
        params: { claim_status: "waiting" },
      });
      const data = Array.isArray(res.data) ? res.data : [];
      setClaims(data);
      setSelectedIds(new Set());
    } catch (err) {
      console.error("Failed to fetch waiting claims:", err);
      message.error("Failed to fetch waiting claims");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWaitingClaims();
  }, [fetchWaitingClaims]);

  // ── Selection handlers ──────────────────────────────────────────────
  const toggleSelect = (tadaId) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(tadaId)) next.delete(tadaId);
      else next.add(tadaId);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === claims.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(claims.map((c) => c.TadaID)));
    }
  };

  // ── Single approve ──────────────────────────────────────────────────
  const openApproveModal = (claim) => {
    setApprovingClaim(claim);
    setApproveModalOpen(true);
  };

  const handleApprove = async () => {
    if (!approvingClaim) return;
    const tadaId = approvingClaim.TadaID;
    setApproveModalOpen(false);
    setActionLoading((prev) => ({ ...prev, [tadaId]: "approving" }));

    try {
      await api.post(apiConfig.endpoints.getTadaClaims + "/submit-for-approval", {
        tada_claim_id: tadaId,
        manager_id: user?.id || user?.username || "test-manager",
        manager_name: user?.name || "Test Manager",
      });

      message.success(`TADA #${tadaId} approved`);
      setClaims((prev) => prev.filter((c) => c.TadaID !== tadaId));
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(tadaId);
        return next;
      });
    } catch (err) {
      const errMsg = err.response?.data?.error || err.message;
      message.error(`Failed to approve: ${errMsg}`);
    } finally {
      setActionLoading((prev) => ({ ...prev, [tadaId]: null }));
      setApprovingClaim(null);
    }
  };

  // ── Bulk approve ────────────────────────────────────────────────────
  const handleBulkApprove = async () => {
    setBulkApproveModalOpen(false);
    setBulkLoading(true);

    const ids = Array.from(selectedIds);
    let successCount = 0;
    let failCount = 0;

    for (const tadaId of ids) {
      try {
        await api.post(apiConfig.endpoints.getTadaClaims + "/submit-for-approval", {
          tada_claim_id: tadaId,
          manager_id: user?.id || user?.username || "test-manager",
          manager_name: user?.name || "Test Manager",
        });
        successCount++;
      } catch (err) {
        console.error(`Bulk approve failed for #${tadaId}:`, err);
        failCount++;
      }
    }

    if (successCount > 0) {
      message.success(`${successCount} TADA claim(s) approved`);
    }
    if (failCount > 0) {
      message.error(`${failCount} claim(s) failed to approve`);
    }

    setBulkLoading(false);
    fetchWaitingClaims();
  };

  // ── Reject ──────────────────────────────────────────────────────────
  const openRejectModal = (claim) => {
    setRejectingClaim(claim);
    setRejectReason("");
    setRejectModalOpen(true);
  };

  const handleReject = async () => {
    if (!rejectingClaim) return;
    const tadaId = rejectingClaim.TadaID;

    setActionLoading((prev) => ({ ...prev, [tadaId]: "rejecting" }));
    setRejectModalOpen(false);

    try {
      await api.post(apiConfig.endpoints.rejectTada, {
        TadaID: tadaId,
        rejection_reason: rejectReason || "Rejected by manager",
        rejected_by_name: user?.name || "Test Manager",
        rejected_by_user_id: user?.id || "test-manager",
      });

      message.success(`TADA #${tadaId} rejected`);
      setClaims((prev) => prev.filter((c) => c.TadaID !== tadaId));
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(tadaId);
        return next;
      });
    } catch (err) {
      const errMsg = err.response?.data?.message || err.message;
      message.error(`Failed to reject: ${errMsg}`);
    } finally {
      setActionLoading((prev) => ({ ...prev, [tadaId]: null }));
      setRejectingClaim(null);
    }
  };

  // ── Bill viewer ─────────────────────────────────────────────────────
  const openBillModal = (claim) => {
    const files = getFileList(claim);
    setBillFiles(files);
    setBillClaimId(claim.TadaID);
    setBillModalOpen(true);
  };

  // ── Detail modal ────────────────────────────────────────────────────
  const openDetailModal = (claim) => {
    setDetailClaim(claim);
    setDetailModalOpen(true);
  };

  // ── Export to Excel ─────────────────────────────────────────────────
  const handleExportExcel = () => {
    setExportModalOpen(true);
  };

  // ── Helpers ─────────────────────────────────────────────────────────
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

  const isAllSelected = claims.length > 0 && selectedIds.size === claims.length;
  const hasSelection = selectedIds.size > 0;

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
                  Manager TADA Approval
                </h5>
                <span style={{ fontSize: 12, opacity: 0.7 }}>
                  Approve or reject waiting TADA claims
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <Badge count={claims.length} showZero color="#fa8c16" overflowCount={999}>
                  <Tag color="orange" style={{ fontSize: 13, padding: "2px 10px" }}>
                    Waiting
                  </Tag>
                </Badge>

                {hasSelection && (
                  <ActionButton
                    theme={theme}
                    icon={<CheckCircleOutlined />}
                    loading={bulkLoading}
                    onClick={() => setBulkApproveModalOpen(true)}
                    style={{ background: "#52c41a", borderColor: "#52c41a" }}
                  >
                    Approve Selected ({selectedIds.size})
                  </ActionButton>
                )}

                <ActionButton
                  theme={theme}
                  icon={<FileExcelOutlined />}
                  onClick={handleExportExcel}
                  disabled={claims.length === 0}
                >
                  {hasSelection ? `Export (${selectedIds.size})` : "Export All"}
                </ActionButton>

                <ActionButton
                  theme={theme}
                  icon={<ReloadOutlined />}
                  onClick={fetchWaitingClaims}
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
            ) : claims.length === 0 ? (
              <Empty description="No waiting TADA claims" style={{ padding: 60 }} />
            ) : (
              <TableWrapper theme={theme}>
                <table>
                  <thead>
                    <tr>
                      <th style={{ width: 40, textAlign: "center" }}>
                        <Checkbox
                          checked={isAllSelected}
                          indeterminate={hasSelection && !isAllSelected}
                          onChange={toggleSelectAll}
                        />
                      </th>
                      <th>#</th>
                      <th>TADA ID</th>
                      <th>Service Call</th>
                      <th>Technician</th>
                      <th>Station</th>
                      <th>Visit Date</th>
                      <th>Amount</th>
                      <th>Remarks</th>
                      <th>Created</th>
                      <th>Bills</th>
                      <th style={{ textAlign: "center" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {claims.map((claim, idx) => {
                      const tadaId = claim.TadaID;
                      const isApproving = actionLoading[tadaId] === "approving";
                      const isRejecting = actionLoading[tadaId] === "rejecting";
                      const isBusy = isApproving || isRejecting || bulkLoading;
                      const files = getFileList(claim);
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
                                openDetailModal(claim);
                              }}
                              style={{ color: "#1890ff", fontWeight: 600 }}
                            >
                              {tadaId}
                            </a>
                          </td>
                          <td>{claim.ServiceCallID || "-"}</td>
                          <td>
                            <div style={{ fontWeight: 500 }}>{claim.TechnicianName || "-"}</div>
                            <div style={{ fontSize: 11, opacity: 0.6 }}>
                              ID: {claim.TechnicianID || "-"}
                            </div>
                          </td>
                          <td>{claim.StationType === "outStation" ? "Out Station" : claim.StationType === "inStation" ? "In Station" : claim.StationType || "-"}</td>
                          <td>{formatDate(claim.VisitDate)}</td>
                          <td style={{ fontWeight: 600 }}>
                            {formatAmount(claim.TotalAmount)}
                          </td>
                          <td>
                            <Tooltip title={claim.Remarks || "-"}>
                              <span
                                style={{
                                  maxWidth: 150,
                                  display: "inline-block",
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                }}
                              >
                                {claim.Remarks || "-"}
                              </span>
                            </Tooltip>
                          </td>
                          <td>{formatDate(claim.CreatedAt)}</td>
                          <td style={{ textAlign: "center" }}>
                            {files.length > 0 ? (
                              <Tooltip title="View Bills">
                                <FileImageOutlined
                                  style={{ fontSize: 18, color: "#1890ff", cursor: "pointer" }}
                                  onClick={() => openBillModal(claim)}
                                />
                              </Tooltip>
                            ) : (
                              <span style={{ opacity: 0.4 }}>-</span>
                            )}
                          </td>
                          <td style={{ textAlign: "center" }}>
                            <div style={{ display: "flex", gap: 6, justifyContent: "center" }}>
                              <Tooltip title="Approve">
                                <ActionButton
                                  theme={theme}
                                  size="small"
                                  icon={<CheckCircleOutlined />}
                                  loading={isApproving}
                                  disabled={isBusy}
                                  onClick={() => openApproveModal(claim)}
                                  style={{ background: "#52c41a", borderColor: "#52c41a" }}
                                >
                                  Approve
                                </ActionButton>
                              </Tooltip>
                              <Tooltip title="Reject">
                                <ActionButton
                                  theme={theme}
                                  size="small"
                                  icon={<CloseCircleOutlined />}
                                  loading={isRejecting}
                                  disabled={isBusy}
                                  onClick={() => openRejectModal(claim)}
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

      {/* Single Approve Confirm Modal */}
      <Modal
        title={`Approve TADA #${approvingClaim?.TadaID}`}
        open={approveModalOpen}
        onOk={handleApprove}
        onCancel={() => {
          setApproveModalOpen(false);
          setApprovingClaim(null);
        }}
        okText="Yes, Approve"
        okButtonProps={{ style: { background: "#52c41a", borderColor: "#52c41a" } }}
      >
        <p>Are you sure you want to approve this TADA claim? This action is <strong>irreversible</strong>.</p>
        <div style={{ background: "#f6ffed", border: "1px solid #b7eb8f", borderRadius: 6, padding: 12, marginTop: 12 }}>
          <p style={{ marginBottom: 6 }}><strong>Technician:</strong> {approvingClaim?.TechnicianName}</p>
          <p style={{ marginBottom: 6 }}><strong>Service Call:</strong> {approvingClaim?.ServiceCallID || "-"}</p>
          <p style={{ marginBottom: 6 }}><strong>Visit Date:</strong> {formatDate(approvingClaim?.VisitDate)}</p>
          <p style={{ marginBottom: 0 }}><strong>Amount:</strong> {formatAmount(approvingClaim?.TotalAmount)}</p>
        </div>
      </Modal>

      {/* Export Modal */}
      <ManagerExportModal
        open={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        allData={claims}
        selectedRowIds={Array.from(selectedIds)}
      />

      {/* Bulk Approve Confirm Modal */}
      <Modal
        title="Bulk Approve TADA Claims"
        open={bulkApproveModalOpen}
        onOk={handleBulkApprove}
        onCancel={() => setBulkApproveModalOpen(false)}
        okText={`Approve ${selectedIds.size} Claim(s)`}
        okButtonProps={{ style: { background: "#52c41a", borderColor: "#52c41a" } }}
      >
        <p>Are you sure you want to approve <strong>{selectedIds.size}</strong> selected TADA claim(s)?</p>
        <div style={{ maxHeight: 200, overflowY: "auto", marginTop: 12 }}>
          {Array.from(selectedIds).map((id) => {
            const claim = claims.find((c) => c.TadaID === id);
            return claim ? (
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
                <span>#{claim.TadaID} — {claim.TechnicianName}</span>
                <span style={{ fontWeight: 600 }}>{formatAmount(claim.TotalAmount)}</span>
              </div>
            ) : null;
          })}
        </div>
        <div style={{ marginTop: 12, fontWeight: 600, textAlign: "right" }}>
          Total: {formatAmount(
            Array.from(selectedIds).reduce((sum, id) => {
              const c = claims.find((c) => c.TadaID === id);
              return sum + (c?.TotalAmount || 0);
            }, 0)
          )}
        </div>
      </Modal>

      {/* Reject Modal */}
      <Modal
        title={`Reject TADA #${rejectingClaim?.TadaID}`}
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
          <strong>Amount:</strong> {formatAmount(rejectingClaim?.TotalAmount)}
        </p>
        <TextArea
          rows={3}
          placeholder="Enter rejection reason..."
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
        />
      </Modal>

      {/* Bill Viewer Modal */}
      <Modal
        title={`Bills — TADA #${billClaimId}`}
        open={billModalOpen}
        onCancel={() => setBillModalOpen(false)}
        footer={null}
        width={600}
      >
        {billFiles.length === 0 ? (
          <Empty description="No bills attached" />
        ) : (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
            {billFiles.map((file, i) => {
              const url = buildFileUrl(file);
              const isPdf = (typeof file === "string" ? file : file?.name || "")
                .toLowerCase()
                .endsWith(".pdf");

              return (
                <a key={i} href={url} target="_blank" rel="noopener noreferrer">
                  {isPdf ? (
                    <div
                      style={{
                        width: 120,
                        height: 120,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        background: "#f5f5f5",
                        borderRadius: 8,
                        border: "1px solid #e0e0e0",
                      }}
                    >
                      PDF
                    </div>
                  ) : (
                    <img
                      src={url}
                      alt={`Bill ${i + 1}`}
                      style={{
                        width: 120,
                        height: 120,
                        objectFit: "cover",
                        borderRadius: 8,
                        border: "1px solid #e0e0e0",
                      }}
                      onError={(e) => {
                        e.target.style.display = "none";
                      }}
                    />
                  )}
                </a>
              );
            })}
          </div>
        )}
      </Modal>

      {/* Detail Modal */}
      <Modal
        title={`TADA Claim #${detailClaim?.TadaID}`}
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
            <DetailField label="Station Type" value={detailClaim.StationType === "outStation" ? "Out Station" : detailClaim.StationType === "inStation" ? "In Station" : detailClaim.StationType} />
            <DetailField label="Source DB" value={detailClaim.SourceDB} />
            <DetailField label="Visit Date" value={formatDate(detailClaim.VisitDate)} />
            <DetailField label="Created" value={formatDate(detailClaim.CreatedAt)} />
            <DetailField label="Amount" value={formatAmount(detailClaim.TotalAmount)} />
            <DetailField label="GL Code" value={detailClaim.GLCode || detailClaim.gl_code} />
            <DetailField
              label="Status"
              value={
                <Tag color={getStatusColor(detailClaim.ClaimStatus)}>
                  {detailClaim.ClaimStatus}
                </Tag>
              }
            />
            <DetailField label="Manager" value={detailClaim.ManagerName} />
            <div style={{ gridColumn: "1 / -1" }}>
              <DetailField label="Remarks" value={detailClaim.Remarks} />
            </div>
          </div>
        )}
      </Modal>
    </>
  );
};

const DetailField = ({ label, value }) => (
  <div>
    <div style={{ fontSize: 11, opacity: 0.6, marginBottom: 2 }}>{label}</div>
    <div style={{ fontSize: 13, fontWeight: 500 }}>{value || "-"}</div>
  </div>
);

export default TadaManagerApproval;
