import React, { useState, useEffect, useCallback, useRef } from "react";
import api from "../../config/axiosInstance";
import { toast } from "../../shared/utils/toastUtils";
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

const DB_OPTIONS = [
  { value: "ashva_live", label: "Ashva Live" },
];

const BankList = ({ theme }) => {
  const scrollRef = useRef(null);

  const [banks, setBanks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterDb, setFilterDb] = useState("ashva_live");

  // Sync
  const [syncing, setSyncing] = useState(false);
  const [syncReport, setSyncReport] = useState(null);

  // Fetch from SAP
  const [fetchingSap, setFetchingSap] = useState(false);
  const [fetchReport, setFetchReport] = useState(null);

  // Clone
  const [cloneModal, setCloneModal] = useState(false);
  const [cloneSource, setCloneSource] = useState("");
  const [cloneTarget, setCloneTarget] = useState("");
  const [cloning, setCloning] = useState(false);
  const [cloneReport, setCloneReport] = useState(null);

  const handleHardRefresh = async () => {
    try {
      await api.get("/cache/clear");
    } catch (err) {
      console.warn("Cache clear failed, fetching anyway:", err.message);
    }
    fetchBanks();
  };

  // ── Fetch banks ──
  const fetchBanks = useCallback(async () => {
    try {
      setLoading(true);
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (filterDb) params.source_db = filterDb;
      const res = await api.get("/bank-management", { params });
      setBanks(res.data?.data || []);
    } catch (err) {
      toast.error("Failed to load banks");
    } finally {
      setLoading(false);
    }
  }, [search, filterDb]);

  useEffect(() => {
    const timer = setTimeout(() => fetchBanks(), 300);
    return () => clearTimeout(timer);
  }, [fetchBanks]);

  // ── Fetch from SAP (full reconciliation — preview / apply) ──
  const [applyingFetch, setApplyingFetch] = useState(false);

  const handleFetchFromSap = async () => {
    const dbType = filterDb || "ashva_live";
    setFetchingSap(true);
    setFetchReport(null);
    try {
      const res = await api.post("/bank-management/fetch-sap", { dbType });
      if (res.data?.success) {
        setFetchReport(res.data.report);
        toast.success(res.data.message);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to fetch from SAP");
    } finally {
      setFetchingSap(false);
    }
  };

  const handleApplyFetch = async () => {
    setApplyingFetch(true);
    try {
      const dbType = filterDb || "ashva_live";
      const res = await api.post("/bank-management/fetch-sap", { dbType, apply: true });
      if (res.data?.success) {
        setFetchReport({ ...res.data.report, _applied: true });
        toast.success(res.data.message);
        fetchBanks();
      }
    } catch (err) {
      toast.error("Apply failed");
    } finally {
      setApplyingFetch(false);
    }
  };

  // ── Sync all (preview / apply) ──
  const [applying, setApplying] = useState(false);

  const handleSync = async () => {
    setSyncing(true);
    setSyncReport(null);
    try {
      const payload = filterDb ? { dbType: filterDb } : {};
      const res = await api.post("/bank-management/sync", payload);
      if (res.data?.success) {
        setSyncReport(res.data.report);
        const r = res.data.report;
        toast.success(`Sync preview: ${r.valid} valid, ${r.changed} changed, ${r.deactivated} to deactivate, ${r.errors} errors`);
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
      const res = await api.post("/bank-management/sync", payload);
      if (res.data?.success) {
        setSyncReport(res.data.report);
        const r = res.data.report;
        toast.success(`Applied: ${r.updated} updated, ${r.deactivated} deactivated`);
        fetchBanks();
      }
    } catch (err) {
      toast.error("Apply failed");
    } finally {
      setApplying(false);
    }
  };

  // ── Clone ──
  const openClone = () => {
    setCloneSource(filterDb || "ashva_live");
    setCloneTarget("");
    setCloneReport(null);
    setCloneModal(true);
  };

  const handleClone = async () => {
    if (!cloneSource || !cloneTarget) {
      toast.error("Select both source and target databases");
      return;
    }
    if (cloneSource === cloneTarget) {
      toast.error("Source and target must be different");
      return;
    }
    setCloning(true);
    setCloneReport(null);
    try {
      const res = await api.post("/bank-management/clone", {
        sourceDb: cloneSource,
        targetDb: cloneTarget,
      });
      if (res.data?.success) {
        setCloneReport(res.data.report);
        const r = res.data.report;
        toast.success(`Clone done: ${r.cloned} cloned, ${r.skipped} skipped, ${r.failed} failed`);
        fetchBanks();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || err.response?.data?.error || "Clone failed");
    } finally {
      setCloning(false);
    }
  };

  const getDbLabel = (val) => DB_OPTIONS.find((d) => d.value === val)?.label || val;

  return (
    <Container>
      <TopBar>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
          <SearchInput
            type="text"
            placeholder="Search by code, name, or branch..."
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
        <div style={{ display: "flex", gap: "6px" }}>
          <Tooltip text="Clear cache and reload banks from database">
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
                        <span style={{ color }}>{r.bank_name}</span>
                        {" "}(Code: {r.bank_code})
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
              <div style={{ color: "#10b981", padding: "6px 0" }}>All banks are in sync with SAP. No changes needed.</div>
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
          <div style={{ display: "flex", gap: "14px", marginBottom: "6px", flexWrap: "wrap" }}>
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
                const color = r.action === "add" ? "#10b981"
                  : r.action === "update" ? "#3b82f6"
                  : r.action === "reactivate" ? "#8b5cf6"
                  : r.action === "deactivate" ? "#ef4444"
                  : "#f59e0b";
                return (
                  <div key={i} style={{ padding: "4px 0", borderBottom: "1px solid #f0f2f5" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: "8px" }}>
                      <span>
                        <span style={{ color }}>{r.bank_name}</span>
                        {" "}(Code: {r.bank_code})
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

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "6px 0" }}>
        <span style={{ fontSize: "12px", color: theme.textColor === "#ffffff" ? "#9ca3af" : "#6b7280" }}>
          Total Records: <strong>{banks.length}</strong>
          {filterDb && <> (filtered by {getDbLabel(filterDb)})</>}
        </span>
      </div>
      <TableWrapper ref={scrollRef}>
        <Table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Bank Code</th>
              <th>Bank Name</th>
              <th>Branch</th>
              <th>BPL ID</th>
              <th>Database</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="7" style={{ padding: 0 }}>
                  <TableSkeleton columns={7} rows={8} />
                </td>
              </tr>
            ) : banks.length === 0 ? (
              <tr>
                <td colSpan="7" style={{ textAlign: "center", padding: "40px 14px" }}>
                  <div style={{ fontSize: 36, marginBottom: 8, opacity: 0.25 }}>&#127974;</div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: "#475569" }}>No banks found</div>
                  <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 4 }}>Try changing your search or database filter</div>
                </td>
              </tr>
            ) : (
              banks.map((row) => (
                <tr key={row.id}>
                  <td>{row.id}</td>
                  <td><code style={{ fontSize: "12px" }}>{row.bank_code}</code></td>
                  <td>{row.bank_name}</td>
                  <td>{row.branch_name || <span style={{ color: "#9ca3af" }}>--</span>}</td>
                  <td>{row.bpl_id != null ? row.bpl_id : <span style={{ color: "#9ca3af" }}>--</span>}</td>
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

      {/* Clone Modal */}
      {cloneModal && (
        <Overlay onClick={() => setCloneModal(false)}>
          <ModalBox onClick={(e) => e.stopPropagation()} style={{ maxWidth: "480px" }}>
            <ModalTitle>
              <h3>Clone Banks to Another Database</h3>
              <button onClick={() => setCloneModal(false)}>&times;</button>
            </ModalTitle>

            <p style={{ fontSize: "12px", color: "#6b7280", marginBottom: "12px" }}>
              Copy all active bank entries from the source database to the target.
              Only banks that exist in the target SAP database will be cloned.
            </p>

            <FormGroup>
              <label>Source Database</label>
              <select
                value={cloneSource}
                onChange={(e) => setCloneSource(e.target.value)}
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
                value={cloneTarget}
                onChange={(e) => setCloneTarget(e.target.value)}
              >
                <option value="">Select target</option>
                {DB_OPTIONS.filter((d) => d.value !== cloneSource).map((d) => (
                  <option key={d.value} value={d.value}>{d.label}</option>
                ))}
              </select>
            </FormGroup>

            {cloneReport && (
              <div style={{
                marginTop: "10px", padding: "10px", borderRadius: "6px",
                border: "1px solid #e0e0e0", fontSize: "12px",
                background: theme.cardBackground, maxHeight: "200px", overflowY: "auto",
              }}>
                <div style={{ display: "flex", gap: "12px", marginBottom: "6px", flexWrap: "wrap" }}>
                  <span>Total: <strong>{cloneReport.total}</strong></span>
                  <span style={{ color: "#10b981" }}>Cloned: <strong>{cloneReport.cloned}</strong></span>
                  <span style={{ color: "#9ca3af" }}>Skipped: <strong>{cloneReport.skipped}</strong></span>
                  <span style={{ color: "#ef4444" }}>Failed: <strong>{cloneReport.failed}</strong></span>
                </div>
                {cloneReport.results.map((r, i) => (
                  <div key={i} style={{
                    padding: "3px 0", borderBottom: "1px solid #f0f2f5",
                    color: r.status === "cloned" ? "#10b981"
                      : r.status === "failed" ? "#ef4444" : "#9ca3af",
                  }}>
                    {r.bank_name} (Code: {r.bank_code}) — {r.status}: {r.message || ""}
                  </div>
                ))}
              </div>
            )}

            <ModalActions>
              <CancelBtn onClick={() => setCloneModal(false)}>Close</CancelBtn>
              <SaveBtn
                onClick={handleClone}
                disabled={cloning || !cloneSource || !cloneTarget}
              >
                {cloning ? "Cloning..." : "Clone All"}
              </SaveBtn>
            </ModalActions>
          </ModalBox>
        </Overlay>
      )}
    </Container>
  );
};

export default BankList;
