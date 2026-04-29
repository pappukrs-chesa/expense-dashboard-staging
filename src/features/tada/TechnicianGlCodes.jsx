import React, { useState, useEffect, useCallback, useContext, useRef } from "react";
import { ThemeProvider } from "styled-components";
import api from "../../config/axiosInstance";
import { toast } from "../../shared/utils/toastUtils";
import { useTheme } from "../../shared/context/ThemeContext";
import { SidebarContext } from "../../shared/context/SidebarContext";
import Sidebar from "../../shared/layout/Sidebar/Sidebar";
import Header from "../../shared/layout/Header/Header";
import Footer from "../../shared/layout/Footer/Footer";
import TableSkeleton from "../../shared/components/TableSkeleton/TableSkeleton";
import {
  Container,
  TopBar,
  SearchInput,
  AddButton,
  TableWrapper,
  Table,
  StatusDot,
  Overlay,
  ModalBox,
  ModalTitle,
  FormGroup,
  ModalActions,
  SaveBtn,
  CancelBtn,
} from "../vendors/Vendors.styles";
import TableScrollNav from "../../shared/components/TableScrollNav/TableScrollNav";
import Tooltip from "../../shared/components/Tooltip/Tooltip";
import BankList from "./BankList";

const DB_OPTIONS = [
  { value: "ashva_live", label: "Ashva Live" },
];

const TechnicianGlCodes = () => {
  const { theme } = useTheme();
  const { isPinned } = useContext(SidebarContext);
  const scrollRef = useRef(null);

  const [activeView, setActiveView] = useState("gl-codes");

  const [glCodes, setGlCodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterDb, setFilterDb] = useState("ashva_live");
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState("asc");

  // Sync
  const [syncing, setSyncing] = useState(false);
  const [syncReport, setSyncReport] = useState(null);

  // Fetch from SAP
  const [fetchingSap, setFetchingSap] = useState(false);
  const [fetchReport, setFetchReport] = useState(null);
  const [fetchRefCode, setFetchRefCode] = useState("");
  const [needsRefCode, setNeedsRefCode] = useState(false);
  const [lastUsedRefCode, setLastUsedRefCode] = useState("");

  // Replicate
  const [replicateModal, setReplicateModal] = useState(false);
  const [replicateTarget, setReplicateTarget] = useState("");
  const [replicateSource, setReplicateSource] = useState("");
  const [replicating, setReplicating] = useState(false);
  const [replicateReport, setReplicateReport] = useState(null);
  const [replicateRefCode, setReplicateRefCode] = useState("");
  const [refCodeValidation, setRefCodeValidation] = useState(null);
  const [refCodeValidating, setRefCodeValidating] = useState(false);

  const handleHardRefresh = async () => {
    try {
      await api.get("/cache/clear");
    } catch (err) {
      console.warn("Cache clear failed, fetching anyway:", err.message);
    }
    fetchGlCodes();
  };

  // ── Fetch GL codes ──
  const fetchGlCodes = useCallback(async () => {
    try {
      setLoading(true);
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (filterDb) params.source_db = filterDb;
      const res = await api.get("/technician-gl-codes", { params });
      setGlCodes(res.data?.data || []);
    } catch (err) {
      toast.error("Failed to load GL codes");
    } finally {
      setLoading(false);
    }
  }, [search, filterDb]);

  useEffect(() => {
    const timer = setTimeout(() => fetchGlCodes(), 300);
    return () => clearTimeout(timer);
  }, [fetchGlCodes]);

  // ── Sync all (preview / apply) ──
  const [applying, setApplying] = useState(false);

  const handleSync = async () => {
    setSyncing(true);
    setSyncReport(null);
    try {
      const payload = filterDb ? { dbType: filterDb } : {};
      const res = await api.post("/technician-gl-codes/sync", payload);
      if (res.data?.success) {
        setSyncReport(res.data.report);
        const r = res.data.report;
        const parts = [`${r.valid} valid`, `${r.changed} changed`, `${r.deactivated} to deactivate`, `${r.errors} errors`];
        if (r.linked > 0) parts.push(`${r.linked} SAP IDs to link`);
        toast.success(`Sync preview: ${parts.join(", ")}`);
      }
    } catch (err) {
      toast.error("Sync failed");
    } finally {
      setSyncing(false);
    }
  };

  const handleApplySync = async () => {
    setApplying(true);
    try {
      const payload = { apply: true };
      if (filterDb) payload.dbType = filterDb;
      const res = await api.post("/technician-gl-codes/sync", payload);
      if (res.data?.success) {
        setSyncReport(res.data.report);
        const r = res.data.report;
        toast.success(`Applied: ${r.updated} updated, ${r.deactivated} deactivated, ${r.linked} linked`);
        fetchGlCodes();
      }
    } catch (err) {
      toast.error("Apply failed");
    } finally {
      setApplying(false);
    }
  };

  // ── Fetch from SAP (full reconciliation — preview / apply) ──
  const [applyingFetch, setApplyingFetch] = useState(false);

  const handleFetchFromSap = async () => {
    if (needsRefCode && !fetchRefCode.trim()) {
      toast.error("Enter a reference GL code first");
      return;
    }
    const dbType = filterDb || "ashva_live";
    setFetchingSap(true);
    setFetchReport(null);
    try {
      const payload = { dbType };
      const refToUse = fetchRefCode.trim() || lastUsedRefCode;
      if (refToUse) payload.referenceCode = refToUse;
      const res = await api.post("/technician-gl-codes/fetch-sap", payload);
      if (res.data?.success) {
        setFetchReport(res.data.report);
        toast.success(res.data.message);
        setNeedsRefCode(false);
        // Save the ref code for apply — don't lose it
        if (refToUse) setLastUsedRefCode(refToUse);
        setFetchRefCode("");
      }
    } catch (err) {
      const data = err.response?.data;
      if (data?.needsReferenceCode) {
        setNeedsRefCode(true);
        toast.error("Enter a reference GL code — no existing mappings found for this database");
      } else {
        toast.error(data?.message || data?.error || "Failed to fetch from SAP");
      }
    } finally {
      setFetchingSap(false);
    }
  };

  const handleApplyFetch = async () => {
    setApplyingFetch(true);
    try {
      const dbType = filterDb || "ashva_live";
      const payload = { dbType, apply: true };
      const refToUse = fetchRefCode.trim() || lastUsedRefCode;
      if (refToUse) payload.referenceCode = refToUse;
      const res = await api.post("/technician-gl-codes/fetch-sap", payload);
      if (res.data?.success) {
        setFetchReport({ ...res.data.report, _applied: true });
        toast.success(res.data.message);
        fetchGlCodes();
      }
    } catch (err) {
      toast.error("Apply failed");
    } finally {
      setApplyingFetch(false);
    }
  };

  // ── Replicate to another DB ──
  const openReplicate = () => {
    setReplicateSource(filterDb || "ashva_live");
    setReplicateTarget("");
    setReplicateReport(null);
    setReplicateRefCode("");
    setRefCodeValidation(null);
    setReplicateModal(true);
  };

  const validateRefCode = async () => {
    if (!replicateRefCode.trim() || !replicateTarget) return;
    setRefCodeValidating(true);
    setRefCodeValidation(null);
    try {
      const res = await api.get(`/technician-gl-codes/validate-gl/${encodeURIComponent(replicateRefCode.trim())}`, {
        params: { dbType: replicateTarget },
      });
      if (res.data?.valid) {
        setRefCodeValidation({ valid: true, name: res.data.data?.name });
      } else {
        setRefCodeValidation({ valid: false, message: res.data?.error || "GL code not found in target DB" });
      }
    } catch (err) {
      setRefCodeValidation({ valid: false, message: err.response?.data?.message || "Validation failed" });
    } finally {
      setRefCodeValidating(false);
    }
  };

  const handleReplicate = async () => {
    if (!replicateSource || !replicateTarget) {
      toast.error("Select both source and target databases");
      return;
    }
    if (replicateSource === replicateTarget) {
      toast.error("Source and target must be different");
      return;
    }
    if (!replicateRefCode.trim()) {
      toast.error("Reference GL code is required — enter an existing GL code from the target database");
      return;
    }
    setReplicating(true);
    setReplicateReport(null);
    try {
      const res = await api.post("/technician-gl-codes/replicate", {
        sourceDb: replicateSource,
        targetDb: replicateTarget,
        referenceCode: replicateRefCode.trim(),
      });
      if (res.data?.success) {
        setReplicateReport(res.data.report);
        const r = res.data.report;
        toast.success(`Replicate done: ${r.created} created, ${r.existed} existed, ${r.skipped} skipped, ${r.failed} failed`);
        fetchGlCodes();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || err.response?.data?.error || "Replicate failed");
    } finally {
      setReplicating(false);
    }
  };

  const getDbLabel = (val) => DB_OPTIONS.find((d) => d.value === val)?.label || val;

  const handleSort = (key) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const sortedGlCodes = React.useMemo(() => {
    if (!sortKey) return glCodes;
    return [...glCodes].sort((a, b) => {
      const aVal = a[sortKey] ?? "";
      const bVal = b[sortKey] ?? "";
      const cmp = typeof aVal === "number" && typeof bVal === "number"
        ? aVal - bVal
        : String(aVal).localeCompare(String(bVal), undefined, { numeric: true });
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [glCodes, sortKey, sortDir]);

  const SortTh = ({ field, children }) => (
    <th
      onClick={() => handleSort(field)}
      style={{
        cursor: "pointer", userSelect: "none", whiteSpace: "nowrap",
        color: sortKey === field ? "#0f172a" : undefined,
      }}
    >
      {children}
      {sortKey === field ? (
        <span style={{ color: "#4f46e5", fontWeight: 800, marginLeft: 4 }}>
          {sortDir === "asc" ? "\u2191" : "\u2193"}
        </span>
      ) : (
        <span style={{ opacity: 0.3, marginLeft: 4 }}>{"\u2195"}</span>
      )}
    </th>
  );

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
          <div style={{ display: "flex", alignItems: "center", gap: "16px", marginBottom: "12px" }}>
            <div style={{
              display: "inline-flex", borderRadius: "10px", overflow: "hidden",
              border: "1px solid #e2e8f0", background: "#f1f5f9", padding: "3px",
            }}>
              <button
                onClick={() => setActiveView("gl-codes")}
                style={{
                  padding: "8px 20px", fontSize: "13px", fontWeight: 600,
                  border: "none", cursor: "pointer", borderRadius: "8px",
                  background: activeView === "gl-codes" ? "white" : "transparent",
                  color: activeView === "gl-codes" ? "#0f172a" : "#64748b",
                  boxShadow: activeView === "gl-codes" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
                  transition: "all 0.2s",
                }}
              >
                Technician GL Codes
              </button>
              <button
                onClick={() => setActiveView("bank-list")}
                style={{
                  padding: "8px 20px", fontSize: "13px", fontWeight: 600,
                  border: "none", cursor: "pointer", borderRadius: "8px",
                  background: activeView === "bank-list" ? "white" : "transparent",
                  color: activeView === "bank-list" ? "#0f172a" : "#64748b",
                  boxShadow: activeView === "bank-list" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
                  transition: "all 0.2s",
                }}
              >
                Bank List
              </button>
            </div>
          </div>

          {activeView === "bank-list" && <BankList theme={theme} />}

          {activeView === "gl-codes" && <>
          <TopBar>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
              <SearchInput
                type="text"
                placeholder="Search by name, ID, or GL code..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <select
                value={filterDb}
                onChange={(e) => setFilterDb(e.target.value)}
                style={{
                  padding: "5px 10px",
                  border: "1px solid #e0e0e0",
                  borderRadius: "5px",
                  fontSize: "12.5px",
                  background: theme.cardBackground,
                  color: theme.textColor,
                }}
              >
                <option value="">All Databases</option>
                {DB_OPTIONS.map((d) => (
                  <option key={d.value} value={d.value}>{d.label}</option>
                ))}
              </select>
            </div>
            <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
              {needsRefCode && (
                <div style={{ display: "flex", gap: "4px", alignItems: "center" }}>
                  <input
                    type="text"
                    value={fetchRefCode}
                    onChange={(e) => setFetchRefCode(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleFetchFromSap()}
                    placeholder="Ref GL code (e.g. 72148)"
                    style={{
                      padding: "5px 8px", fontSize: "12px", width: "160px",
                      border: "1px solid #f59e0b", borderRadius: "5px",
                      background: theme.cardBackground, color: theme.textColor,
                    }}
                    autoFocus
                  />
                  <button
                    onClick={() => { setNeedsRefCode(false); setFetchRefCode(""); }}
                    style={{
                      background: "none", border: "none", cursor: "pointer",
                      fontSize: "16px", color: theme.textColor, padding: "0 2px",
                    }}
                  >
                    &times;
                  </button>
                </div>
              )}
              <Tooltip text="Clear cache and reload GL codes from database">
                <AddButton
                  onClick={handleHardRefresh}
                  style={{ background: "#3b82f6" }}
                >
                  Refresh
                </AddButton>
              </Tooltip>
              <Tooltip text="Disabled — contact admin">
                <AddButton disabled style={{ background: "#d1d5db", cursor: "not-allowed", opacity: 0.5 }}>
                  Fetch from SAP
                </AddButton>
              </Tooltip>
              <Tooltip text="Disabled — contact admin">
                <AddButton disabled style={{ background: "#d1d5db", cursor: "not-allowed", opacity: 0.5 }}>
                  Clone to DB
                </AddButton>
              </Tooltip>
              <Tooltip text="Disabled — contact admin">
                <AddButton disabled style={{ background: "#d1d5db", cursor: "not-allowed", opacity: 0.5 }}>
                  Sync All
                </AddButton>
              </Tooltip>
            </div>
          </TopBar>

          {/* Fetch from SAP Report */}
          {fetchReport && (() => {
            const hasChanges = fetchReport.added > 0 || fetchReport.updated > 0 || fetchReport.deactivated > 0 || fetchReport.reactivated > 0;
            const isApplied = !!fetchReport._applied;
            return (
            <div style={{
              marginBottom: "10px", padding: "10px", borderRadius: "6px",
              border: `1px solid ${hasChanges && !isApplied ? "#f59e0b" : "#10b981"}`,
              fontSize: "12px",
              background: theme.cardBackground,
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                <strong>Fetch from SAP {hasChanges && !isApplied ? "(Preview — changes pending)" : isApplied ? "(Applied)" : ""}</strong>
                <button
                  onClick={() => setFetchReport(null)}
                  style={{ background: "none", border: "none", cursor: "pointer", fontSize: "14px", color: theme.textColor }}
                >
                  &times;
                </button>
              </div>
              <div style={{ display: "flex", gap: "12px", marginBottom: "6px", flexWrap: "wrap" }}>
                <span>SAP Total: <strong>{fetchReport.sapTotal}</strong></span>
                {fetchReport.added > 0 && <span style={{ color: "#10b981" }}>To Add: <strong>{fetchReport.added}</strong></span>}
                {fetchReport.updated > 0 && <span style={{ color: "#3b82f6" }}>To Update: <strong>{fetchReport.updated}</strong></span>}
                {fetchReport.reactivated > 0 && <span style={{ color: "#8b5cf6" }}>To Reactivate: <strong>{fetchReport.reactivated}</strong></span>}
                {fetchReport.deactivated > 0 && <span style={{ color: "#ef4444" }}>To Deactivate: <strong>{fetchReport.deactivated}</strong></span>}
                <span style={{ color: "#9ca3af" }}>Unchanged: <strong>{fetchReport.unchanged}</strong></span>
              </div>
              {fetchReport.results.length > 0 && (
                <div style={{ maxHeight: "250px", overflowY: "auto" }}>
                  {fetchReport.results.map((r, i) => {
                    let color = "#10b981";
                    if (r.action === "update") color = "#3b82f6";
                    else if (r.action === "reactivate") color = "#8b5cf6";
                    else if (r.action === "deactivate") color = "#ef4444";
                    else if (r.action === "error") color = "#ef4444";
                    return (
                      <div key={i} style={{ padding: "4px 0", borderBottom: "1px solid #f0f2f5" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", gap: "8px" }}>
                          <span>
                            <span style={{ color }}>{r.sap_name || r.technician_name || r.gl_code}</span>
                            {" "}— GL: <code style={{ fontSize: "11px" }}>{r.gl_code}</code>
                          </span>
                          <span style={{ color, whiteSpace: "nowrap", fontSize: "11px", fontWeight: 600 }}>
                            {r.action}
                          </span>
                        </div>
                        {r.changes?.map((c, ci) => (
                          <div key={ci} style={{ fontSize: "11px", color: "#6b7280", paddingLeft: "12px" }}>
                            <span style={{ color: "#9ca3af" }}>{c.field}:</span>{" "}
                            {c.from != null ? <span style={{ color: "#ef4444", textDecoration: "line-through" }}>{c.from}</span> : <span style={{ color: "#9ca3af" }}>—</span>}
                            {" → "}
                            <span style={{ color: "#10b981" }}>{c.to ?? "—"}</span>
                            {c.reason && <span style={{ color: "#9ca3af" }}> ({c.reason})</span>}
                          </div>
                        ))}
                        {r.action === "error" && (
                          <div style={{ fontSize: "11px", color: "#ef4444", paddingLeft: "12px" }}>{r.message}</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
              {fetchReport.results.length === 0 && (
                <div style={{ color: "#10b981", padding: "6px 0" }}>Everything is in sync. No changes needed.</div>
              )}
              {hasChanges && !isApplied && (
                <div style={{ marginTop: "8px", display: "flex", gap: "8px", alignItems: "center" }}>
                  <button
                    onClick={handleApplyFetch}
                    disabled={applyingFetch}
                    style={{
                      padding: "6px 14px", background: applyingFetch ? "#93c5fd" : "#ef4444",
                      color: "white", border: "none", borderRadius: "5px",
                      fontSize: "12px", fontWeight: 600, cursor: applyingFetch ? "not-allowed" : "pointer",
                    }}
                  >
                    {applyingFetch ? "Applying..." : "Apply Changes to DB"}
                  </button>
                  <span style={{ fontSize: "11px", color: "#6b7280" }}>
                    {fetchReport.added + fetchReport.updated + fetchReport.deactivated + fetchReport.reactivated} record(s) will be changed
                  </span>
                </div>
              )}
            </div>
            );
          })()}

          {/* Sync Report */}
          {syncReport && (
            <div style={{
              marginBottom: "10px", padding: "10px", borderRadius: "6px",
              border: `1px solid ${syncReport.changed > 0 || syncReport.deactivated > 0 ? "#f59e0b" : "#e0e0e0"}`,
              fontSize: "12px",
              background: theme.cardBackground,
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                <strong>Sync Report {syncReport.changed > 0 || syncReport.deactivated > 0 ? "(Preview — changes pending)" : ""}</strong>
                <button
                  onClick={() => setSyncReport(null)}
                  style={{ background: "none", border: "none", cursor: "pointer", fontSize: "14px", color: theme.textColor }}
                >
                  &times;
                </button>
              </div>
              <div style={{ display: "flex", gap: "16px", marginBottom: "6px", flexWrap: "wrap" }}>
                <span>Total: <strong>{syncReport.total}</strong></span>
                <span style={{ color: "#10b981" }}>Valid: <strong>{syncReport.valid}</strong></span>
                {syncReport.changed > 0 && (
                  <span style={{ color: "#f59e0b" }}>Changed: <strong>{syncReport.changed}</strong></span>
                )}
                {syncReport.deactivated > 0 && (
                  <span style={{ color: "#ef4444" }}>To Deactivate: <strong>{syncReport.deactivated}</strong></span>
                )}
                {syncReport.linked > 0 && (
                  <span style={{ color: "#3b82f6" }}>SAP IDs to Link: <strong>{syncReport.linked}</strong></span>
                )}
                <span style={{ color: "#f59e0b" }}>Errors: <strong>{syncReport.errors}</strong></span>
                {syncReport.updated > 0 && (
                  <span style={{ color: "#10b981" }}>Applied: <strong>{syncReport.updated}</strong></span>
                )}
              </div>
              <div style={{ maxHeight: "250px", overflowY: "auto" }}>
                {syncReport.results
                  .filter((r) => r.changes?.length > 0 || r.status === "error")
                  .map((r) => {
                    let color = "#10b981";
                    if (r.status === "deactivate") color = "#ef4444";
                    else if (r.status === "changed") color = "#f59e0b";
                    else if (r.status === "error") color = "#f59e0b";
                    return (
                      <div key={r.id} style={{
                        padding: "4px 0", borderBottom: "1px solid #f0f2f5",
                      }}>
                        <div style={{ display: "flex", justifyContent: "space-between", gap: "8px" }}>
                          <span>
                            <span style={{ color }}>{r.technician_name}</span>
                            {" "}(ID: {r.technician_id}) — GL: {r.gl_code}
                          </span>
                          <span style={{ color, whiteSpace: "nowrap", fontSize: "11px", fontWeight: 600 }}>
                            {r.status}
                          </span>
                        </div>
                        {r.changes?.map((c, ci) => (
                          <div key={ci} style={{ fontSize: "11px", color: "#6b7280", paddingLeft: "12px" }}>
                            <span style={{ color: "#9ca3af" }}>{c.field}:</span>{" "}
                            <span style={{ color: "#ef4444", textDecoration: "line-through" }}>{c.from || "—"}</span>
                            {" → "}
                            <span style={{ color: "#10b981" }}>{c.to ?? "—"}</span>
                            {c.reason && <span style={{ color: "#9ca3af" }}> ({c.reason})</span>}
                          </div>
                        ))}
                        {r.status === "error" && (
                          <div style={{ fontSize: "11px", color: "#ef4444", paddingLeft: "12px" }}>{r.message}</div>
                        )}
                      </div>
                    );
                  })}
                {syncReport.results.filter((r) => r.changes?.length > 0 || r.status === "error").length === 0 && (
                  <div style={{ color: "#10b981", padding: "6px 0" }}>All GL codes are in sync with SAP. No changes needed.</div>
                )}
              </div>
              {(syncReport.changed > 0 || syncReport.deactivated > 0) && !syncReport.updated && (
                <div style={{ marginTop: "8px", display: "flex", gap: "8px", alignItems: "center" }}>
                  <button
                    onClick={handleApplySync}
                    disabled={applying}
                    style={{
                      padding: "6px 14px", background: applying ? "#93c5fd" : "#ef4444",
                      color: "white", border: "none", borderRadius: "5px",
                      fontSize: "12px", fontWeight: 600, cursor: applying ? "not-allowed" : "pointer",
                    }}
                  >
                    {applying ? "Applying..." : "Apply Changes to DB"}
                  </button>
                  <span style={{ fontSize: "11px", color: "#6b7280" }}>
                    This will update {syncReport.changed + syncReport.deactivated} record(s) in the database
                  </span>
                </div>
              )}
            </div>
          )}

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "10px 0 8px" }}>
            <span style={{ fontSize: "13px", color: "#64748b", fontWeight: 500 }}>
              <strong style={{ color: "#0f172a" }}>{sortedGlCodes.length}</strong> records
              {filterDb && <span style={{ marginLeft: 6, padding: "2px 8px", background: "#eef2ff", color: "#4f46e5", borderRadius: 4, fontSize: 11, fontWeight: 600 }}>{getDbLabel(filterDb)}</span>}
            </span>
          </div>
          <TableWrapper ref={scrollRef}>
            <Table>
              <thead>
                <tr>
                  <SortTh field="id">ID</SortTh>
                  <SortTh field="technician_name">Technician Name</SortTh>
                  <SortTh field="technician_id">Tech ID</SortTh>
                  <SortTh field="sap_employee_id">SAP Emp ID</SortTh>
                  <SortTh field="gl_code">GL Code</SortTh>
                  <SortTh field="hr_employee_code">HR Emp Code</SortTh>
                  <SortTh field="source_db">Source DB</SortTh>
                  <SortTh field="is_active">Status</SortTh>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="8" style={{ padding: 0 }}>
                      <TableSkeleton columns={7} rows={10} />
                    </td>
                  </tr>
                ) : sortedGlCodes.length === 0 ? (
                  <tr>
                    <td colSpan="8" style={{ textAlign: "center", padding: "40px 14px" }}>
                      <div style={{ fontSize: 36, marginBottom: 8, opacity: 0.25 }}>&#128269;</div>
                      <div style={{ fontSize: 14, fontWeight: 600, color: "#475569" }}>No GL code mappings found</div>
                      <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 4 }}>Try changing your search or database filter</div>
                    </td>
                  </tr>
                ) : (
                  sortedGlCodes.map((row) => (
                    <tr key={row.id}>
                      <td>{row.id}</td>
                      <td>{row.technician_name || <span style={{ color: "#9ca3af" }}>--</span>}</td>
                      <td>{row.technician_id}</td>
                      <td>{row.sap_employee_id || <span style={{ color: "#9ca3af" }}>--</span>}</td>
                      <td><code style={{ fontSize: "12px" }}>{row.gl_code}</code></td>
                      <td style={{ fontFamily: "monospace", fontSize: 12 }}>{row.hr_employee_code || <span style={{ color: "#9ca3af" }}>--</span>}</td>
                      <td>
                        <span style={{
                          padding: "2px 6px", borderRadius: "3px", fontSize: "11px",
                          background: row.source_db?.includes("live") ? "#fef3c7" : "#e0e7ff",
                          color: row.source_db?.includes("live") ? "#92400e" : "#3730a3",
                        }}>
                          {getDbLabel(row.source_db)}
                        </span>
                      </td>
                      <td>
                        <StatusDot active={row.is_active} />
                        {row.is_active ? "Active" : "Inactive"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </Table>
          </TableWrapper>
          <TableScrollNav scrollRef={scrollRef} />

          </>}
        </Container>

        {/* Replicate Modal — outside Container to avoid clipping */}
        {activeView === "gl-codes" && replicateModal && (
          <Overlay onClick={() => setReplicateModal(false)}>
            <ModalBox onClick={(e) => e.stopPropagation()} style={{ maxWidth: "480px" }}>
              <ModalTitle>
                <h3>Clone GL Codes to Another Database</h3>
                <button onClick={() => setReplicateModal(false)}>&times;</button>
              </ModalTitle>

              <p style={{ fontSize: "12px", color: "#6b7280", marginBottom: "12px" }}>
                This will copy all active GL code mappings from the source database to the target.
                GL accounts that don't exist in the target SAP database will be created automatically.
              </p>

              <FormGroup>
                <label>Source Database</label>
                <select
                  value={replicateSource}
                  onChange={(e) => setReplicateSource(e.target.value)}
                >
                  <option value="">Select source</option>
                  {DB_OPTIONS.map((d) => (
                    <option key={d.value} value={d.value}>{d.label}</option>
                  ))}
                </select>
              </FormGroup>

              <FormGroup>
                <label>Target Database</label>
                <select
                  value={replicateTarget}
                  onChange={(e) => {
                    setReplicateTarget(e.target.value);
                    setRefCodeValidation(null);
                  }}
                >
                  <option value="">Select target</option>
                  {DB_OPTIONS.filter((d) => d.value !== replicateSource).map((d) => (
                    <option key={d.value} value={d.value}>{d.label}</option>
                  ))}
                </select>
              </FormGroup>

              <FormGroup>
                <label>Reference GL Code (in target DB) *</label>
                <div style={{ display: "flex", gap: "6px" }}>
                  <input
                    type="text"
                    value={replicateRefCode}
                    onChange={(e) => {
                      setReplicateRefCode(e.target.value);
                      setRefCodeValidation(null);
                    }}
                    placeholder="e.g. 36512 — existing GL in target"
                    style={{ flex: 1 }}
                  />
                  <button
                    onClick={validateRefCode}
                    disabled={refCodeValidating || !replicateRefCode.trim() || !replicateTarget}
                    style={{
                      padding: "5px 10px", background: refCodeValidating ? "#93c5fd" : "#3b82f6",
                      color: "white", border: "none", borderRadius: "5px",
                      fontSize: "12px", cursor: (refCodeValidating || !replicateTarget) ? "not-allowed" : "pointer",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {refCodeValidating ? "..." : "Validate"}
                  </button>
                </div>
                <div style={{ fontSize: "11px", color: "#6b7280", marginTop: "3px" }}>
                  Enter a GL code that already exists in the target database. New GL accounts will be created under the same parent account.
                </div>
                {refCodeValidation && (
                  <div style={{
                    fontSize: "11px", marginTop: "4px",
                    color: refCodeValidation.valid ? "#059669" : "#ef4444",
                  }}>
                    {refCodeValidation.valid
                      ? `Valid in ${getDbLabel(replicateTarget)} — ${refCodeValidation.name}`
                      : refCodeValidation.message || "GL code not found in target DB"}
                  </div>
                )}
              </FormGroup>

              {replicateReport && (
                <div style={{
                  marginTop: "10px", padding: "10px", borderRadius: "6px",
                  border: "1px solid #e0e0e0", fontSize: "12px",
                  background: theme.cardBackground, maxHeight: "200px", overflowY: "auto",
                }}>
                  <div style={{ display: "flex", gap: "12px", marginBottom: "6px", flexWrap: "wrap" }}>
                    <span>Total: <strong>{replicateReport.total}</strong></span>
                    <span style={{ color: "#10b981" }}>Created: <strong>{replicateReport.created}</strong></span>
                    <span style={{ color: "#3b82f6" }}>Existed: <strong>{replicateReport.existed}</strong></span>
                    <span style={{ color: "#9ca3af" }}>Skipped: <strong>{replicateReport.skipped}</strong></span>
                    <span style={{ color: "#ef4444" }}>Failed: <strong>{replicateReport.failed}</strong></span>
                  </div>
                  {replicateReport.results.map((r, i) => (
                    <div key={i} style={{
                      padding: "3px 0", borderBottom: "1px solid #f0f2f5",
                      color: r.status === "created" ? "#10b981"
                        : r.status === "existed" ? "#3b82f6"
                        : r.status === "failed" ? "#ef4444" : "#9ca3af",
                    }}>
                      {r.technician_name} (GL: {r.gl_code}) — {r.status}: {r.message || ""}
                    </div>
                  ))}
                </div>
              )}

              <ModalActions>
                <CancelBtn onClick={() => setReplicateModal(false)}>Close</CancelBtn>
                <SaveBtn
                  onClick={handleReplicate}
                  disabled={replicating || !replicateSource || !replicateTarget}
                >
                  {replicating ? "Cloning..." : "Clone All"}
                </SaveBtn>
              </ModalActions>
            </ModalBox>
          </Overlay>
        )}
      </div>
      <Footer theme={theme} isPinned={isPinned} />
    </ThemeProvider>
  );
};

export default TechnicianGlCodes;
