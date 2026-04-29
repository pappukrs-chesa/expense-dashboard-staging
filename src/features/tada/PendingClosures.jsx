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
import { Tag, Modal, Input, Spin, Empty, Badge, Tooltip, message } from "antd";
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  ReloadOutlined,
  ClockCircleOutlined,
} from "@ant-design/icons";

const { TextArea } = Input;

const PendingClosures = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const { isPinned } = useContext(SidebarContext);

  const [closures, setClosures] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState({});

  // Close confirm modal
  const [closeModalOpen, setCloseModalOpen] = useState(false);
  const [closingItem, setClosingItem] = useState(null);

  // Revisit modal
  const [revisitModalOpen, setRevisitModalOpen] = useState(false);
  const [revisitItem, setRevisitItem] = useState(null);
  const [revisitReason, setRevisitReason] = useState("");

  const fetchClosures = useCallback(async () => {
    setLoading(true);
    try {
      await api.get("/cache/clear").catch(() => {});
      const res = await api.get(apiConfig.endpoints.pendingClosures);
      setClosures(res.data?.data || []);
    } catch (err) {
      console.error("Failed to fetch pending closures:", err);
      message.error("Failed to fetch pending closures");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchClosures();
  }, [fetchClosures]);

  // Close call
  const openCloseModal = (item) => {
    setClosingItem(item);
    setCloseModalOpen(true);
  };

  const handleClose = async () => {
    if (!closingItem) return;
    const scId = closingItem.serviceCallId;
    setCloseModalOpen(false);
    setActionLoading((p) => ({ ...p, [scId]: "closing" }));

    try {
      await api.post(apiConfig.endpoints.resolveClosure, {
        serviceCallId: scId,
        resolution: "close",
        resolved_by: user?.name || "Manager",
      });
      message.success(`SC #${scId} — closed by manager`);
      setClosures((p) => p.filter((c) => c.serviceCallId !== scId));
    } catch (err) {
      message.error(err.response?.data?.message || "Failed to close");
    } finally {
      setActionLoading((p) => ({ ...p, [scId]: null }));
      setClosingItem(null);
    }
  };

  // Send for revisit
  const openRevisitModal = (item) => {
    setRevisitItem(item);
    setRevisitReason("");
    setRevisitModalOpen(true);
  };

  const handleRevisit = async () => {
    if (!revisitItem) return;
    const scId = revisitItem.serviceCallId;
    setRevisitModalOpen(false);
    setActionLoading((p) => ({ ...p, [scId]: "revisiting" }));

    try {
      await api.post(apiConfig.endpoints.resolveClosure, {
        serviceCallId: scId,
        resolution: "revisit",
        reason: revisitReason || "Manager: needs another visit",
        resolved_by: user?.name || "Manager",
      });
      message.success(`SC #${scId} — sent back for revisit`);
      setClosures((p) => p.filter((c) => c.serviceCallId !== scId));
    } catch (err) {
      message.error(err.response?.data?.message || "Failed to process");
    } finally {
      setActionLoading((p) => ({ ...p, [scId]: null }));
      setRevisitItem(null);
    }
  };

  const formatDate = (d) => {
    if (!d) return "-";
    return new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  };

  const timeSince = (d) => {
    if (!d) return "-";
    const hrs = Math.round((Date.now() - new Date(d).getTime()) / 3600000);
    if (hrs < 1) return "< 1 hour";
    if (hrs < 24) return `${hrs} hour${hrs !== 1 ? "s" : ""} ago`;
    const days = Math.round(hrs / 24);
    return `${days} day${days !== 1 ? "s" : ""} ago`;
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
                  Pending Closures
                </h5>
                <span style={{ fontSize: 12, opacity: 0.7 }}>
                  Close requests awaiting customer response
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <Badge count={closures.length} showZero color="#fa8c16" overflowCount={999}>
                  <Tag color="orange" style={{ fontSize: 13, padding: "2px 10px" }}>
                    <ClockCircleOutlined /> Pending
                  </Tag>
                </Badge>
                <ActionButton theme={theme} icon={<ReloadOutlined />} onClick={fetchClosures} loading={loading}>
                  Refresh
                </ActionButton>
              </div>
            </TitleContainer>

            {loading ? (
              <div style={{ textAlign: "center", padding: 60 }}><Spin size="large" /></div>
            ) : closures.length === 0 ? (
              <Empty description="No pending closures" style={{ padding: 60 }} />
            ) : (
              <TableWrapper theme={theme} style={{ fontSize: "11.5px" }}>
                <table style={{ minWidth: 1000 }}>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Service Call</th>
                      <th>Technician</th>
                      <th>Customer Phone</th>
                      <th>Station</th>
                      <th>Visit Date</th>
                      <th>Source DB</th>
                      <th>Close Requested</th>
                      <th>Waiting Since</th>
                      <th style={{ textAlign: "center" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {closures.map((item, idx) => {
                      const scId = item.serviceCallId;
                      const isClosing = actionLoading[scId] === "closing";
                      const isRevisiting = actionLoading[scId] === "revisiting";
                      const isBusy = isClosing || isRevisiting;

                      return (
                        <tr key={scId + "-" + idx}>
                          <td>{idx + 1}</td>
                          <td style={{ fontWeight: 600 }}>SC-{scId}</td>
                          <td>
                            <div style={{ fontWeight: 500 }}>{item.technician_name || "-"}</div>
                            {item.technician_id && <div style={{ fontSize: 11, opacity: 0.6 }}>ID: {item.technician_id}</div>}
                          </td>
                          <td>
                            {item.customerPhone ? (
                              <a href={`tel:${item.customerPhone}`} style={{ color: "#1890ff" }}>{item.customerPhone}</a>
                            ) : "-"}
                          </td>
                          <td>
                            {item.call_station_status === "inStation" ? (
                              <Tag color="green">In Station</Tag>
                            ) : item.call_station_status === "outStation" ? (
                              <Tag color="orange">Out Station</Tag>
                            ) : "-"}
                          </td>
                          <td>{formatDate(item.visit_date)}</td>
                          <td>
                            <Tag color={item.selectedDB?.includes("chesa_inc") ? "blue" : "purple"}>
                              {item.selectedDB || "-"}
                            </Tag>
                          </td>
                          <td>{formatDate(item.created_date)}</td>
                          <td>
                            <Tag color="red">{timeSince(item.created_date)}</Tag>
                          </td>
                          <td style={{ textAlign: "center" }}>
                            <div style={{ display: "flex", gap: 6, justifyContent: "center" }}>
                              <Tooltip title="Close this call">
                                <ActionButton
                                  theme={theme}
                                  size="small"
                                  icon={<CheckCircleOutlined />}
                                  loading={isClosing}
                                  disabled={isBusy}
                                  onClick={() => openCloseModal(item)}
                                  style={{ background: "#52c41a", borderColor: "#52c41a" }}
                                >
                                  Close
                                </ActionButton>
                              </Tooltip>
                              <Tooltip title="Send back for another visit">
                                <ActionButton
                                  theme={theme}
                                  size="small"
                                  icon={<CloseCircleOutlined />}
                                  loading={isRevisiting}
                                  disabled={isBusy}
                                  onClick={() => openRevisitModal(item)}
                                  style={{ background: "#f5222d", borderColor: "#f5222d" }}
                                >
                                  Revisit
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

      {/* Close Confirm Modal */}
      <Modal
        title={`Close Service Call — SC #${closingItem?.serviceCallId}`}
        open={closeModalOpen}
        onOk={handleClose}
        onCancel={() => { setCloseModalOpen(false); setClosingItem(null); }}
        okText="Yes, Close Call"
        okButtonProps={{ style: { background: "#52c41a", borderColor: "#52c41a" } }}
      >
        <p>Customer hasn't responded to the close request. Are you sure you want to <strong>close this service call</strong>?</p>
        <div style={{ background: "#f6ffed", border: "1px solid #b7eb8f", borderRadius: 6, padding: 12, marginTop: 12 }}>
          <p style={{ marginBottom: 6 }}><strong>Service Call:</strong> SC-{closingItem?.serviceCallId}</p>
          <p style={{ marginBottom: 6 }}><strong>Technician:</strong> {closingItem?.technician_name || "-"}</p>
          <p style={{ marginBottom: 0 }}><strong>Customer Phone:</strong> {closingItem?.customerPhone || "-"}</p>
        </div>
      </Modal>

      {/* Revisit Modal */}
      <Modal
        title={`Send for Revisit — SC #${revisitItem?.serviceCallId}`}
        open={revisitModalOpen}
        onOk={handleRevisit}
        onCancel={() => { setRevisitModalOpen(false); setRevisitItem(null); }}
        okText="Send for Revisit"
        okButtonProps={{ danger: true }}
      >
        <p>The customer may not be satisfied. Send this call back to the technician for <strong>another visit</strong>.</p>
        <p style={{ marginBottom: 8 }}><strong>Technician:</strong> {revisitItem?.technician_name}</p>
        <TextArea
          rows={3}
          placeholder="Reason or feedback for the technician..."
          value={revisitReason}
          onChange={(e) => setRevisitReason(e.target.value)}
        />
      </Modal>
    </>
  );
};

export default PendingClosures;
