import React, { useState, useEffect, useCallback } from "react";
import { Container } from "react-bootstrap";
import api from "../../config/axiosInstance";
import Sidebar from "../../shared/layout/Sidebar/Sidebar";
import Header from "../../shared/layout/Header/Header";
import Footer from "../../shared/layout/Footer/Footer";
import styled from "styled-components";
import {
  FaCheckCircle,
  FaTimesCircle,
  FaExclamationTriangle,
  FaForward,
  FaSyncAlt,
  FaServer,
  FaDatabase,
  FaUsers,
  FaShieldAlt,
} from "react-icons/fa";

// ── Styled Components ──

const PageWrapper = styled.div`
  display: flex;
  min-height: 100vh;
  background: #f0f2f5;
`;

const Content = styled.div`
  flex: 1;
  padding: 20px;
  padding-top: 84px;
  overflow-x: hidden;

  @media (max-width: 768px) {
    padding: 12px;
  }
`;

const PageTitle = styled.h2`
  font-size: 22px;
  font-weight: 700;
  color: #1a1a2e;
  margin-bottom: 20px;
  display: flex;
  align-items: center;
  gap: 10px;
`;

const SummaryGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 14px;
  margin-bottom: 24px;
`;

const SummaryCard = styled.div`
  background: #fff;
  border-radius: 12px;
  padding: 18px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
  border-left: 4px solid ${({ color }) => color || "#6c757d"};
  display: flex;
  flex-direction: column;
  gap: 4px;
`;

const SummaryLabel = styled.div`
  font-size: 12px;
  color: #6c757d;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.5px;
`;

const SummaryValue = styled.div`
  font-size: 28px;
  font-weight: 700;
  color: ${({ color }) => color || "#1a1a2e"};
`;

const SystemReadyBanner = styled.div`
  background: ${({ ready }) => (ready ? "linear-gradient(135deg, #d4edda, #c3e6cb)" : "linear-gradient(135deg, #f8d7da, #f5c6cb)")};
  border: 1px solid ${({ ready }) => (ready ? "#28a745" : "#dc3545")};
  border-radius: 12px;
  padding: 16px 24px;
  margin-bottom: 24px;
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 16px;
  font-weight: 600;
  color: ${({ ready }) => (ready ? "#155724" : "#721c24")};
`;

const SapRow = styled.div`
  display: flex;
  gap: 14px;
  margin-bottom: 20px;
  flex-wrap: wrap;
`;

const SapCard = styled.div`
  background: #fff;
  border-radius: 10px;
  padding: 14px 18px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
  min-width: 250px;
`;

const TableContainer = styled.div`
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
  overflow: hidden;
`;

const TableHeader = styled.div`
  padding: 16px 20px;
  background: #f8f9fa;
  border-bottom: 1px solid #e9ecef;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
`;

const FilterTabs = styled.div`
  display: flex;
  gap: 6px;
`;

const FilterTab = styled.button`
  padding: 5px 14px;
  border-radius: 20px;
  border: 1px solid ${({ active }) => (active ? "#1a1a2e" : "#dee2e6")};
  background: ${({ active }) => (active ? "#1a1a2e" : "#fff")};
  color: ${({ active }) => (active ? "#fff" : "#495057")};
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    border-color: #1a1a2e;
  }
`;

const RefreshBtn = styled.button`
  padding: 6px 16px;
  border-radius: 8px;
  border: 1px solid #0d6efd;
  background: #0d6efd;
  color: #fff;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 6px;
  transition: all 0.2s;

  &:hover {
    background: #0b5ed7;
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  svg {
    animation: ${({ loading }) => (loading ? "spin 1s linear infinite" : "none")};
  }

  @keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }
`;

const StyledTable = styled.table`
  width: 100%;
  border-collapse: collapse;

  th {
    padding: 10px 14px;
    font-size: 11px;
    font-weight: 600;
    color: #6c757d;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    background: #f8f9fa;
    border-bottom: 2px solid #e9ecef;
    text-align: left;
    white-space: nowrap;
  }

  td {
    padding: 10px 14px;
    font-size: 13px;
    color: #212529;
    border-bottom: 1px solid #f0f0f0;
    vertical-align: top;
  }

  tr:hover td {
    background: #f8f9fc;
  }
`;

const StatusBadge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 10px;
  border-radius: 12px;
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;

  ${({ status }) => {
    switch (status) {
      case "pass":
        return "background: #d4edda; color: #155724;";
      case "warn":
        return "background: #fff3cd; color: #856404;";
      case "fail":
        return "background: #f8d7da; color: #721c24;";
      case "skip":
        return "background: #d1ecf1; color: #0c5460;";
      default:
        return "background: #e2e3e5; color: #383d41;";
    }
  }}
`;

const ChecksList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
`;

const CheckItem = styled.div`
  font-size: 11px;
  display: flex;
  align-items: center;
  gap: 4px;
  color: ${({ status }) => (status === "pass" ? "#28a745" : status === "fail" ? "#dc3545" : status === "warn" ? "#ffc107" : "#6c757d")};
`;

const ElapsedBadge = styled.span`
  font-size: 12px;
  color: #6c757d;
  font-weight: 400;
`;

const LoadingOverlay = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px;
  color: #6c757d;
  gap: 14px;

  svg {
    animation: spin 1s linear infinite;
    font-size: 30px;
    color: #0d6efd;
  }
`;

const EmptyState = styled.div`
  padding: 40px;
  text-align: center;
  color: #6c757d;
`;

// ── Component ──

const SystemHealth = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState("all");

  const fetchHealth = useCallback(async (clearCache = false) => {
    setLoading(true);
    setError(null);
    try {
      if (clearCache) {
        await api.get("/cache/clear").catch(() => {});
      }
      const res = await api.get("/system-health", {
        params: { _t: Date.now() },
      });
      setData(res.data);
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHealth();
  }, [fetchHealth]);

  const statusIcon = (status) => {
    switch (status) {
      case "pass": return <FaCheckCircle color="#28a745" size={12} />;
      case "fail": return <FaTimesCircle color="#dc3545" size={12} />;
      case "warn": return <FaExclamationTriangle color="#ffc107" size={12} />;
      case "skip": return <FaForward color="#17a2b8" size={12} />;
      default: return null;
    }
  };

  const filteredEngineers = data?.engineers?.filter((eng) => {
    if (filter === "all") return true;
    return eng.status === filter;
  }) || [];

  return (
    <PageWrapper>
      <Sidebar />
      <Content>
        <Header />
        <Container fluid>
          <PageTitle>
            <FaShieldAlt color="#0d6efd" /> System Health Check
            {data && <ElapsedBadge>({(data.elapsed_ms / 1000).toFixed(1)}s)</ElapsedBadge>}
          </PageTitle>

          {/* System Ready Banner */}
          {data && (
            <SystemReadyBanner ready={data.summary.system_ready}>
              {data.summary.system_ready ? (
                <><FaCheckCircle size={22} /> System Ready — All production engineers verified. TADA flow will work without issues.</>
              ) : (
                <><FaTimesCircle size={22} /> System Not Ready — {data.summary.fail} engineer(s) have critical issues that will break TADA flow.</>
              )}
            </SystemReadyBanner>
          )}

          {/* SAP Connections */}
          {data && (
            <SapRow>
              <SapCard>
                <FaServer size={18} color={data.sap_connections.chesa_inc_live.connected ? "#28a745" : "#dc3545"} />
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>Chesa Inc LIVE</div>
                  <div style={{ fontSize: 12, color: "#6c757d" }}>
                    {data.sap_connections.chesa_inc_live.connected
                      ? `Connected — ${data.sap_connections.chesa_inc_live.employees} employees`
                      : `Failed — ${data.sap_connections.chesa_inc_live.error}`}
                  </div>
                </div>
              </SapCard>
              <SapCard>
                <FaServer size={18} color={data.sap_connections.cdcsl_live.connected ? "#28a745" : "#dc3545"} />
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>CDCSL LIVE</div>
                  <div style={{ fontSize: 12, color: "#6c757d" }}>
                    {data.sap_connections.cdcsl_live.connected
                      ? `Connected — ${data.sap_connections.cdcsl_live.employees} employees`
                      : `Failed — ${data.sap_connections.cdcsl_live.error}`}
                  </div>
                </div>
              </SapCard>
              <SapCard>
                <FaDatabase size={18} color="#6f42c1" />
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>GL Codes (Chesa Inc Live)</div>
                  <div style={{ fontSize: 12, color: "#6c757d" }}>{data.gl_codes.total_active} active mappings</div>
                </div>
              </SapCard>
            </SapRow>
          )}

          {/* Summary Cards */}
          {data && (
            <SummaryGrid>
              <SummaryCard color="#1a1a2e">
                <SummaryLabel><FaUsers size={10} /> Total Engineers</SummaryLabel>
                <SummaryValue>{data.summary.total_engineers}</SummaryValue>
              </SummaryCard>
              <SummaryCard color="#28a745">
                <SummaryLabel>Pass</SummaryLabel>
                <SummaryValue color="#28a745">{data.summary.pass}</SummaryValue>
              </SummaryCard>
              <SummaryCard color="#ffc107">
                <SummaryLabel>Warnings</SummaryLabel>
                <SummaryValue color="#856404">{data.summary.warn}</SummaryValue>
              </SummaryCard>
              <SummaryCard color="#dc3545">
                <SummaryLabel>Failures</SummaryLabel>
                <SummaryValue color="#dc3545">{data.summary.fail}</SummaryValue>
              </SummaryCard>
              <SummaryCard color="#17a2b8">
                <SummaryLabel>Test (Skipped)</SummaryLabel>
                <SummaryValue color="#0c5460">{data.summary.skipped_test}</SummaryValue>
              </SummaryCard>
            </SummaryGrid>
          )}

          {/* Engineer Table */}
          <TableContainer>
            <TableHeader>
              <FilterTabs>
                {["all", "pass", "warn", "fail", "skip"].map((f) => (
                  <FilterTab key={f} active={filter === f} onClick={() => setFilter(f)}>
                    {f === "all" ? `All (${data?.engineers?.length || 0})` : `${f.charAt(0).toUpperCase() + f.slice(1)} (${data?.engineers?.filter((e) => e.status === f).length || 0})`}
                  </FilterTab>
                ))}
              </FilterTabs>
              <RefreshBtn onClick={() => fetchHealth(true)} disabled={loading} loading={loading ? 1 : 0}>
                <FaSyncAlt size={12} /> {loading ? "Checking..." : "Re-check"}
              </RefreshBtn>
            </TableHeader>

            {loading && !data ? (
              <LoadingOverlay>
                <FaSyncAlt />
                <div>Running system health check...</div>
                <div style={{ fontSize: 12 }}>Connecting to SAP LIVE databases...</div>
              </LoadingOverlay>
            ) : error ? (
              <EmptyState>
                <FaTimesCircle color="#dc3545" size={24} />
                <div style={{ marginTop: 10, color: "#dc3545" }}>Error: {error}</div>
                <RefreshBtn onClick={() => fetchHealth(true)} style={{ margin: "14px auto 0" }}>
                  <FaSyncAlt size={12} /> Retry
                </RefreshBtn>
              </EmptyState>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <StyledTable>
                  <thead>
                    <tr>
                      <th>Status</th>
                      <th>Engineer</th>
                      <th>Phone</th>
                      <th>Chesa Inc SAP ID</th>
                      <th>CDCSL SAP ID</th>
                      <th>Ext Code</th>
                      <th>GL Code</th>
                      <th>Checks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredEngineers.map((eng) => (
                      <tr key={eng.engineer_id}>
                        <td>
                          <StatusBadge status={eng.status}>
                            {statusIcon(eng.status)} {eng.status.toUpperCase()}
                          </StatusBadge>
                        </td>
                        <td style={{ fontWeight: 600 }}>{eng.name}</td>
                        <td style={{ fontFamily: "monospace", fontSize: 12 }}>{eng.phone}</td>
                        <td style={{ fontFamily: "monospace", fontSize: 12 }}>{eng.chesa_inc_SAP_id}</td>
                        <td style={{ fontFamily: "monospace", fontSize: 12 }}>{eng.cdcsl_SAP_id}</td>
                        <td style={{ fontFamily: "monospace", fontSize: 12, fontWeight: 600 }}>{eng.chesa_inc_ext_code}</td>
                        <td>
                          {eng.gl_code ? (
                            <span style={{ fontFamily: "monospace", fontWeight: 600, color: "#28a745" }}>{eng.gl_code}</span>
                          ) : (
                            <span style={{ color: "#dc3545", fontWeight: 600 }}>MISSING</span>
                          )}
                        </td>
                        <td>
                          <ChecksList>
                            {eng.checks
                              .filter((c) => c.status !== "pass" || eng.status !== "pass")
                              .slice(0, eng.status === "pass" ? 0 : undefined)
                              .map((c, i) => (
                                <CheckItem key={i} status={c.status}>
                                  {statusIcon(c.status)}
                                  <span>
                                    {c.message}
                                    {c.sap && c.db ? ` (SAP: ${c.sap} → DB: ${c.db})` : ""}
                                    {c.value && c.status === "pass" ? "" : ""}
                                  </span>
                                </CheckItem>
                              ))}
                            {eng.status === "pass" && (
                              <CheckItem status="pass">
                                <FaCheckCircle size={10} /> All checks passed
                              </CheckItem>
                            )}
                          </ChecksList>
                        </td>
                      </tr>
                    ))}
                    {filteredEngineers.length === 0 && (
                      <tr>
                        <td colSpan={8} style={{ textAlign: "center", padding: 30, color: "#6c757d" }}>
                          No engineers match this filter
                        </td>
                      </tr>
                    )}
                  </tbody>
                </StyledTable>
              </div>
            )}
          </TableContainer>

          {data && (
            <div style={{ marginTop: 14, fontSize: 12, color: "#6c757d", textAlign: "right" }}>
              Last checked: {new Date(data.timestamp).toLocaleString()} — {(data.elapsed_ms / 1000).toFixed(1)}s
            </div>
          )}
        </Container>
        <Footer />
      </Content>
    </PageWrapper>
  );
};

export default SystemHealth;
