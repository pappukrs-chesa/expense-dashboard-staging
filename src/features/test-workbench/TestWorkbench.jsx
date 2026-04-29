import React, { useState, useEffect, useCallback, useContext, useRef } from "react";
import { ThemeProvider } from "styled-components";
import api from "../../config/axiosInstance";
import { apiConfig } from "../../config/apiConfig";
import { toast } from "../../shared/utils/toastUtils";
import { useTheme } from "../../shared/context/ThemeContext";
import { SidebarContext } from "../../shared/context/SidebarContext";
import Sidebar from "../../shared/layout/Sidebar/Sidebar";
import Header from "../../shared/layout/Header/Header";
import Footer from "../../shared/layout/Footer/Footer";
import {
  Container,
  StepCard,
  StepHeader,
  FormRow,
  FormGroup,
  RadioGroup,
  ActionBtn,
  ResultBox,
  ManualIdRow,
  StatusGrid,
  StatusCard,
  StatusBadge,
  RefreshBar,
  TimelineRow,
  OtpCode,
} from "./TestWorkbench.styles";

const SUBJECT_OPTIONS = [
  "Repair",
  "Installation",
  "Service",
  "Maintenance",
  "Calibration",
];

const getTodayIST = () => {
  const d = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
  return d.toISOString().split("T")[0];
};

const TestWorkbench = () => {
  const { theme } = useTheme();
  const { isPinned } = useContext(SidebarContext);

  // Step 1: Create SC
  const [sapDb, setSapDb] = useState("cdcsl"); // "cdcsl" or "chesa_inc"
  const [customers, setCustomers] = useState([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);
  const [customerSearch, setCustomerSearch] = useState("");
  const [scForm, setScForm] = useState({
    customerCode: "",
    customerName: "",
    customerPhone: "918809501517",
    subject: "Repair",
  });
  const [creatingSC, setCreatingSC] = useState(false);
  const [scResult, setScResult] = useState(null);
  const [scError, setScError] = useState(null);

  // Step 2: Allocate
  const [technicians, setTechnicians] = useState([]);
  const [loadingTechs, setLoadingTechs] = useState(false);
  const [allocMode, setAllocMode] = useState("schedule"); // "assign" or "schedule"
  const [allocForm, setAllocForm] = useState({
    serviceCallId: "",
    technicianID: "",
    visitDate: getTodayIST(),
    visitTime: "10:00",
    stationType: "inStation",
  });
  const [allocating, setAllocating] = useState(false);
  const [allocResult, setAllocResult] = useState(null);
  const [allocError, setAllocError] = useState(null);

  // Step 3: Status
  const [statusScId, setStatusScId] = useState("");
  const [statusData, setStatusData] = useState(null);
  const [statusLoading, setStatusLoading] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const intervalRef = useRef(null);

  // When SC is created, auto-fill Step 2 + Step 3
  useEffect(() => {
    if (scResult?.serviceCallId) {
      setAllocForm((f) => ({ ...f, serviceCallId: String(scResult.serviceCallId) }));
      setStatusScId(String(scResult.serviceCallId));
    }
  }, [scResult]);

  // Fetch customers from selected SAP DB
  const fetchCustomers = useCallback(async (search = "") => {
    setLoadingCustomers(true);
    try {
      const res = await api.get(apiConfig.endpoints.testCustomers, {
        params: { search, top: 50, sapDb },
      });
      setCustomers(res.data?.customers || []);
    } catch (err) {
      toast.error("Failed to load customers from SAP");
    } finally {
      setLoadingCustomers(false);
    }
  }, [sapDb]);

  // Auto-search with debounce as user types
  useEffect(() => {
    setScForm((f) => ({ ...f, customerCode: "", customerName: "" }));
    const timer = setTimeout(() => {
      fetchCustomers(customerSearch);
    }, customerSearch ? 500 : 0);
    return () => clearTimeout(timer);
  }, [customerSearch, fetchCustomers]);

  // When customer is selected from dropdown, auto-fill name/phone
  const handleCustomerSelect = (cardCode) => {
    const cust = customers.find((c) => c.CardCode === cardCode);
    if (cust) {
      setScForm((f) => ({
        ...f,
        customerCode: cust.CardCode,
        customerName: cust.CardName,
        customerPhone: cust.Phone ? (cust.Phone.startsWith("91") ? cust.Phone : `91${cust.Phone}`) : f.customerPhone,
      }));
    }
  };

  const handleSubjectChange = (subject) => {
    setScForm((f) => ({ ...f, subject }));
  };

  // Fetch technicians — calls the REAL GetTechnitian handler
  const fetchTechnicians = useCallback(async () => {
    setLoadingTechs(true);
    try {
      const res = await api.get(apiConfig.endpoints.testGetTechnicians);
      // Real GetTechnitian returns { value: [...] } with source field
      const allTechs = (res.data?.value || []).map((t) => ({
        ...t,
        displayName: `${t.FirstName} ${t.LastName}`.trim(),
      }));
      setTechnicians(allTechs);
    } catch (err) {
      toast.error("Failed to load technicians");
    } finally {
      setLoadingTechs(false);
    }
  }, []);

  useEffect(() => {
    fetchTechnicians();
  }, [fetchTechnicians]);

  // Step 1: Create service call
  const handleCreateSC = async () => {
    setCreatingSC(true);
    setScError(null);
    setScResult(null);
    try {
      const res = await api.post(apiConfig.endpoints.testCreateServiceCall, {
        customerCode: scForm.customerCode,
        customerName: scForm.customerName,
        customerPhone: scForm.customerPhone,
        subject: scForm.subject,
        problemType: scForm.subject === "Installation" ? 19 : 20,
        callType: 1,
        sapDb,
      });
      setScResult(res.data);
      toast.success(`Service call ${res.data.serviceCallId} created!`);
    } catch (err) {
      const msg = err.response?.data?.error?.message?.value || err.response?.data?.error || err.message;
      setScError(typeof msg === "string" ? msg : JSON.stringify(msg));
      toast.error("Failed to create service call");
    } finally {
      setCreatingSC(false);
    }
  };

  // Step 2: Allocate technician
  const handleAllocate = async () => {
    const tech = technicians.find((t) => String(t.EmployeeID) === allocForm.technicianID);
    if (!tech) {
      toast.error("Select a technician");
      return;
    }
    setAllocating(true);
    setAllocError(null);
    setAllocResult(null);

    try {
      if (allocMode === "assign") {
        // ── ASSIGN ONLY ── calls real patchEngineerToSupplementary
        // Just sets SupplementaryCode on the SC — no scheduling, no TADA, no notifications
        const res = await api.post(apiConfig.endpoints.testAssignOnly, {
          engineerNameFromSAP: tech.displayName,
          serviceCallId: Number(allocForm.serviceCallId),
          selectedDB: scResult?.source || sapDb,
        });
        setAllocResult({
          success: true,
          mode: "assign",
          message: res.data?.message || "Engineer assigned (supplementary code only)",
        });
        setStatusScId(allocForm.serviceCallId);
        toast.success("Engineer assigned (no scheduling)");

      } else {
        // ── ASSIGN + SCHEDULE ── calls real PatchTechnitian
        // Full flow: SAP scheduling, TADA draft, customer_update, OTP, notifications
        const [hh, mm] = allocForm.visitTime.split(":");
        const endHour = String(Math.min(parseInt(hh) + 1, 23)).padStart(2, "0");
        const startTimeFormatted = `${hh}:${mm}:00`;
        const endTimeFormatted = `${endHour}:${mm}:00`;

        const res = await api.patch(apiConfig.endpoints.testAllocate, {
          serviceCallID: Number(allocForm.serviceCallId),
          technicians: [{
            technicianID: tech.EmployeeID,
            technicianName: tech.displayName,
            technicianPhone: tech.MobilePhone,
            ExternalEmployeeNumber: tech.ExternalEmployeeNumber,
          }],
          customerName: scForm.customerName,
          customerPhone: scForm.customerPhone,
          startDate: allocForm.visitDate,
          endDate: allocForm.visitDate,
          startTime: startTimeFormatted,
          endTime: endTimeFormatted,
          selectedDB: scResult?.source || sapDb,
          call_station_status: allocForm.stationType,
          remarks: "Test workbench",
        });
        setAllocResult({
          success: true,
          mode: "schedule",
          message: res.data?.message,
          tadaClaimIds: res.data?.tada_claim_ids || [],
          stationType: res.data?.station_type,
          stationRecalculated: res.data?.station_recalculated,
          stationDistanceKm: res.data?.station_distance_km,
          stationWarnings: res.data?.station_warnings,
        });
        setStatusScId(allocForm.serviceCallId);
        toast.success("Technician scheduled (full flow)!");
      }
    } catch (err) {
      const msg = err.response?.data?.error?.message?.value || err.response?.data?.error || err.message;
      setAllocError(typeof msg === "string" ? msg : JSON.stringify(msg));
      toast.error(`Failed to ${allocMode === "assign" ? "assign" : "schedule"}`);
    } finally {
      setAllocating(false);
    }
  };

  // Step 3: Fetch status
  const fetchStatus = useCallback(async () => {
    if (!statusScId) return;
    setStatusLoading(true);
    try {
      const res = await api.get(apiConfig.endpoints.testVisitStatus, {
        params: { serviceCallId: statusScId },
      });
      setStatusData(res.data);
    } catch (err) {
      console.error("Status fetch error:", err);
    } finally {
      setStatusLoading(false);
    }
  }, [statusScId]);

  // Auto-refresh
  useEffect(() => {
    if (autoRefresh && statusScId) {
      fetchStatus();
      intervalRef.current = setInterval(fetchStatus, 10000);
    }
    return () => clearInterval(intervalRef.current);
  }, [autoRefresh, statusScId, fetchStatus]);

  const step1Done = !!scResult?.serviceCallId;
  const step2Done = !!allocResult?.success;

  return (
    <ThemeProvider theme={theme}>
      <Header />
      <Sidebar />
      <div
        style={{
          minHeight: "100vh",
          padding: "84px 28px 28px",
          marginLeft: isPinned ? "210px" : "48px",
          width: isPinned ? "calc(100% - 210px)" : "calc(100% - 48px)",
          transition: "margin-left 0.25s cubic-bezier(0.4, 0, 0.2, 1), width 0.25s cubic-bezier(0.4, 0, 0.2, 1)",
          background: "linear-gradient(180deg, #f0f2f8 0%, #f8f9fb 100%)",
        }}
      >
            <Container>
              <div style={{
                background: "white", border: "1px solid #e8ecf1", borderRadius: 12,
                padding: "14px 18px", marginBottom: 14, boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
              }}>
                <div style={{ fontSize: 12, color: "#64748b", lineHeight: 1.6 }}>
                  Test the full OTP-based visit verification flow end-to-end using the test SAP database.
                </div>
                <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 4 }}>
                  <strong style={{ color: "#475569" }}>Test customer:</strong>{" "}
                  <code style={{ background: "#f1f5f9", padding: "1px 6px", borderRadius: 4, color: "#4f46e5", fontSize: 11 }}>CTEST001</code>{" "}
                  — Pappu Kumar (Hajipur, 844503, 918809501517)
                </div>
              </div>

              {/* Step 1: Create Service Call */}
              <StepCard $active={!step1Done} $done={step1Done}>
                <StepHeader $done={step1Done}>
                  <span className="step-number">{step1Done ? "✓" : "1"}</span>
                  <h3>Create Service Call</h3>
                  {step1Done && (
                    <span className="step-badge" style={{ background: "#d4edda", color: "#155724" }}>
                      SC #{scResult.serviceCallId}
                    </span>
                  )}
                </StepHeader>
                {/* SAP DB selector */}
                <FormGroup>
                  <label>SAP Database</label>
                  <RadioGroup>
                    <label>
                      <input type="radio" name="sapDb" value="cdcsl" checked={sapDb === "cdcsl"} onChange={() => setSapDb("cdcsl")} />
                      CDCSL (test)
                    </label>
                    <label>
                      <input type="radio" name="sapDb" value="chesa_inc" checked={sapDb === "chesa_inc"} onChange={() => setSapDb("chesa_inc")} />
                      Chesa Inc (test)
                    </label>
                  </RadioGroup>
                </FormGroup>

                {/* Customer search */}
                <FormRow>
                  <FormGroup $flex={2}>
                    <label>
                      Customer (from {sapDb} test DB) {loadingCustomers && "(loading…)"}
                    </label>
                    <div style={{ display: "flex", gap: 6 }}>
                      <input
                        value={customerSearch}
                        onChange={(e) => setCustomerSearch(e.target.value)}
                        placeholder="Search by code or name…"
                        style={{ flex: 1 }}
                        onKeyDown={(e) => e.key === "Enter" && fetchCustomers(customerSearch)}
                      />
                      <ActionBtn
                        $variant="secondary"
                        onClick={() => fetchCustomers(customerSearch)}
                        disabled={loadingCustomers}
                        style={{ padding: "4px 10px", fontSize: 11 }}
                      >
                        Search
                      </ActionBtn>
                    </div>
                    <select
                      value={scForm.customerCode}
                      onChange={(e) => handleCustomerSelect(e.target.value)}
                      style={{ marginTop: 4 }}
                    >
                      <option value="">Select customer…</option>
                      {customers.map((c) => (
                        <option key={c.CardCode} value={c.CardCode}>
                          {c.CardCode} — {c.CardName} {c.City ? `(${c.City})` : ""} {c.ZipCode ? `[${c.ZipCode}]` : "[NO PINCODE]"}
                        </option>
                      ))}
                    </select>
                  </FormGroup>
                </FormRow>
                {scForm.customerCode && (
                  <div style={{ fontSize: 11, color: "#6b7280", margin: "4px 0 8px" }}>
                    Selected: <strong>{scForm.customerCode}</strong> — {scForm.customerName}
                  </div>
                )}
                <FormRow>
                  <FormGroup>
                    <label>Your Phone (for WhatsApp/SMS testing)</label>
                    <input
                      value={scForm.customerPhone}
                      onChange={(e) => setScForm((f) => ({ ...f, customerPhone: e.target.value }))}
                      placeholder="919XXXXXXXXX"
                    />
                    <span style={{ fontSize: 10, color: "#9ca3af" }}>
                      Overrides SAP phone — OTP and notifications go here
                    </span>
                  </FormGroup>
                </FormRow>
                <FormRow>
                  <FormGroup>
                    <label>Subject</label>
                    <input
                      list="subject-options"
                      value={scForm.subject}
                      onChange={(e) => handleSubjectChange(e.target.value)}
                      placeholder="Type or select…"
                    />
                    <datalist id="subject-options">
                      {SUBJECT_OPTIONS.map((s) => (
                        <option key={s} value={s} />
                      ))}
                    </datalist>
                  </FormGroup>
                </FormRow>
                <ActionBtn onClick={handleCreateSC} disabled={creatingSC}>
                  {creatingSC ? "Creating…" : "Create Service Call"}
                </ActionBtn>
                {scResult && (
                  <ResultBox>
                    Service Call <code>#{scResult.serviceCallId}</code> created in test SAP DB
                  </ResultBox>
                )}
                {scError && <ResultBox $error>{scError}</ResultBox>}
              </StepCard>

              {/* Step 2: Allocate Technician */}
              <StepCard $active={step1Done && !step2Done} $done={step2Done} $disabled={!step1Done && !allocForm.serviceCallId}>
                <StepHeader $done={step2Done}>
                  <span className="step-number">{step2Done ? "✓" : "2"}</span>
                  <h3>Allocate Technician</h3>
                  {step2Done && allocResult.mode === "schedule" && allocResult.tadaClaimIds?.length > 0 && (
                    <span className="step-badge" style={{ background: "#d1ecf1", color: "#0c5460" }}>
                      TADA #{allocResult.tadaClaimIds.join(", #")}
                    </span>
                  )}
                  {step2Done && allocResult.mode === "assign" && (
                    <span className="step-badge" style={{ background: "#fff3cd", color: "#856404" }}>
                      Assigned (no schedule)
                    </span>
                  )}
                </StepHeader>

                {/* Mode toggle */}
                <FormGroup>
                  <label>Mode</label>
                  <RadioGroup>
                    <label>
                      <input
                        type="radio"
                        name="allocMode"
                        value="assign"
                        checked={allocMode === "assign"}
                        onChange={() => setAllocMode("assign")}
                      />
                      Assign Only
                      <span style={{ fontSize: 10, color: "#9ca3af", marginLeft: 4 }}>(SupplementaryCode only — no TADA, no OTP)</span>
                    </label>
                    <label>
                      <input
                        type="radio"
                        name="allocMode"
                        value="schedule"
                        checked={allocMode === "schedule"}
                        onChange={() => setAllocMode("schedule")}
                      />
                      Assign + Schedule
                      <span style={{ fontSize: 10, color: "#9ca3af", marginLeft: 4 }}>(full flow — TADA, OTP, notifications)</span>
                    </label>
                  </RadioGroup>
                </FormGroup>

                <ManualIdRow>
                  <FormGroup $flex="0 0 160px" style={{ marginBottom: 0 }}>
                    <label>Service Call ID</label>
                    <input
                      value={allocForm.serviceCallId}
                      onChange={(e) => setAllocForm((f) => ({ ...f, serviceCallId: e.target.value }))}
                      placeholder="SC ID"
                    />
                  </FormGroup>
                  {!step1Done && <span className="or-divider">← from Step 1 or enter manually</span>}
                </ManualIdRow>

                <FormRow>
                  <FormGroup $flex={2}>
                    <label>Technician {loadingTechs && "(loading…)"}</label>
                    <select
                      value={allocForm.technicianID}
                      onChange={(e) => setAllocForm((f) => ({ ...f, technicianID: e.target.value }))}
                    >
                      <option value="">Select technician…</option>
                      {technicians.map((t) => (
                        <option key={`${t.source}-${t.EmployeeID}`} value={t.EmployeeID}>
                          {t.displayName} ({t.ExternalEmployeeNumber || t.EmployeeID}) [{t.source}]
                        </option>
                      ))}
                    </select>
                  </FormGroup>
                </FormRow>

                {/* Schedule fields — only visible in "schedule" mode */}
                {allocMode === "schedule" && (
                  <>
                    <FormRow>
                      <FormGroup>
                        <label>Visit Date</label>
                        <input type="date" value={allocForm.visitDate} onChange={(e) => setAllocForm((f) => ({ ...f, visitDate: e.target.value }))} />
                      </FormGroup>
                      <FormGroup>
                        <label>Visit Time</label>
                        <input type="time" value={allocForm.visitTime} onChange={(e) => setAllocForm((f) => ({ ...f, visitTime: e.target.value }))} />
                      </FormGroup>
                      <FormGroup>
                        <label>Station Type (fallback — server recalculates)</label>
                        <RadioGroup>
                          <label>
                            <input
                              type="radio"
                              name="stationType"
                              value="inStation"
                              checked={allocForm.stationType === "inStation"}
                              onChange={(e) => setAllocForm((f) => ({ ...f, stationType: e.target.value }))}
                            />
                            In Station
                          </label>
                          <label>
                            <input
                              type="radio"
                              name="stationType"
                              value="outStation"
                              checked={allocForm.stationType === "outStation"}
                              onChange={(e) => setAllocForm((f) => ({ ...f, stationType: e.target.value }))}
                            />
                            Out Station
                          </label>
                        </RadioGroup>
                      </FormGroup>
                    </FormRow>
                  </>
                )}

                <ActionBtn onClick={handleAllocate} disabled={allocating || !allocForm.serviceCallId}>
                  {allocating
                    ? (allocMode === "assign" ? "Assigning…" : "Scheduling…")
                    : (allocMode === "assign" ? "Assign Only" : "Assign + Schedule")
                  }
                </ActionBtn>
                {allocResult && (
                  <ResultBox>
                    {allocResult.message}
                    {allocResult.mode === "schedule" && allocResult.tadaClaimIds?.length > 0 && (
                      <> | TADA: <code>#{allocResult.tadaClaimIds.join(", #")}</code></>
                    )}
                    {allocResult.stationType && <> | Station: <code>{allocResult.stationType}</code></>}
                    {allocResult.stationRecalculated && allocResult.stationDistanceKm != null && (
                      <> ({allocResult.stationDistanceKm} km)</>
                    )}
                    {allocResult.stationWarnings?.map((w, i) => (
                      <div key={i} style={{ fontSize: 11, color: "#b45309", marginTop: 4 }}>⚠ {w}</div>
                    ))}
                  </ResultBox>
                )}
                {allocError && <ResultBox $error>{allocError}</ResultBox>}
              </StepCard>

              {/* Step 3: Status Dashboard */}
              <StepCard $active={step2Done || !!statusScId}>
                <StepHeader>
                  <span className="step-number">3</span>
                  <h3>Flow Status Dashboard</h3>
                </StepHeader>

                <RefreshBar>
                  <ManualIdRow style={{ marginBottom: 0 }}>
                    <FormGroup $flex="0 0 140px" style={{ marginBottom: 0 }}>
                      <input
                        value={statusScId}
                        onChange={(e) => setStatusScId(e.target.value)}
                        placeholder="SC ID"
                        style={{ fontSize: "12px", padding: "4px 8px" }}
                      />
                    </FormGroup>
                  </ManualIdRow>
                  <ActionBtn $variant="secondary" onClick={fetchStatus} disabled={statusLoading || !statusScId} style={{ padding: "4px 12px" }}>
                    {statusLoading ? "…" : "Refresh"}
                  </ActionBtn>
                  <label className="auto-refresh" style={{ cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={autoRefresh}
                      onChange={(e) => setAutoRefresh(e.target.checked)}
                    />
                    Auto (10s)
                  </label>
                </RefreshBar>

                {statusLoading && !statusData && (
                  <div style={{
                    padding: "30px 0", textAlign: "center",
                  }}>
                    {[1,2,3].map((i) => (
                      <div key={i} style={{
                        height: 14, background: "linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%)",
                        backgroundSize: "200% 100%", animation: "shimmer 1.5s infinite linear",
                        borderRadius: 6, marginBottom: 8, width: `${70 + i * 8}%`,
                      }} />
                    ))}
                    <style>{`@keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }`}</style>
                  </div>
                )}

                {statusData && (
                  <>
                    {/* Visit rows */}
                    {statusData.visits?.length > 0 ? (
                      statusData.visits.map((v) => (
                        <div key={v.id} style={{ marginBottom: 12, padding: "10px 12px", background: "rgba(0,0,0,0.02)", borderRadius: 6 }}>
                          <TimelineRow>
                            <span className="tech-name">{v.technician_name}</span>
                            <span className="date">{v.visit_date?.split("T")[0]}</span>
                            <StatusBadge $status={v.status}>{v.status}</StatusBadge>
                          </TimelineRow>
                          <StatusGrid>
                            <StatusCard>
                              <div className="label">Visit Status</div>
                              <div className="value"><StatusBadge $status={v.status}>{v.status}</StatusBadge></div>
                            </StatusCard>
                            <StatusCard>
                              <div className="label">OTP Status</div>
                              <div className="value">
                                {v.otp_status ? (
                                  <StatusBadge $status={v.otp_status}>{v.otp_status}</StatusBadge>
                                ) : (
                                  <span style={{ color: "#9ca3af", fontSize: 12 }}>No OTP yet</span>
                                )}
                              </div>
                            </StatusCard>
                            {v.otp_code && (
                              <StatusCard>
                                <div className="label">OTP Code</div>
                                <div className="value"><OtpCode>{v.otp_code}</OtpCode></div>
                              </StatusCard>
                            )}
                            <StatusCard>
                              <div className="label">WhatsApp</div>
                              <div className="value" style={{ fontSize: 12 }}>
                                {v.whatsapp_response || <span style={{ color: "#9ca3af" }}>NULL</span>}
                              </div>
                            </StatusCard>
                            <StatusCard>
                              <div className="label">Station Type</div>
                              <div className="value" style={{ fontSize: 12 }}>{v.call_station_status || "—"}</div>
                            </StatusCard>
                          </StatusGrid>
                        </div>
                      ))
                    ) : (
                      <p style={{ fontSize: 12, color: "#9ca3af" }}>No visit records found for SC #{statusScId}</p>
                    )}

                    {/* TADA Claims */}
                    {statusData.tadaClaims?.length > 0 && (
                      <div style={{ marginTop: 10 }}>
                        <h4 style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>TADA Claims</h4>
                        {statusData.tadaClaims.map((tc) => (
                          <TimelineRow key={tc.id}>
                            <span style={{ fontWeight: 600, minWidth: 60 }}>#{tc.id}</span>
                            <span className="tech-name">{tc.technician_name}</span>
                            <span className="date">{tc.visit_date?.split("T")[0]}</span>
                            <StatusBadge $status={tc.claim_status}>{tc.claim_status}</StatusBadge>
                            <span style={{ fontSize: 11, color: "#6b7280" }}>{tc.station_type}</span>
                            <span style={{ fontSize: 11, color: "#6b7280" }}>₹{tc.total_amount}</span>
                          </TimelineRow>
                        ))}
                      </div>
                    )}
                  </>
                )}

                {!statusData && !statusLoading && statusScId && (
                  <div style={{ textAlign: "center", padding: "20px 0", color: "#94a3b8", fontSize: 13 }}>
                    Click <strong>Refresh</strong> to load status for SC #{statusScId}
                  </div>
                )}
              </StepCard>
            </Container>
      </div>
      <Footer />
    </ThemeProvider>
  );
};

export default TestWorkbench;
