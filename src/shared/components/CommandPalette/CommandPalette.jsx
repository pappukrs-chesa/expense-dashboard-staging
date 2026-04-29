import React, { useState, useEffect, useRef, useCallback, useMemo, useContext } from "react";
import { useNavigate } from "react-router-dom";
import styled, { keyframes } from "styled-components";
import api from "../../../config/axiosInstance";
import { SearchContext } from "../../context/SearchContext";
import {
  FaHome, FaGlobeAmericas, FaCheckCircle, FaHistory, FaCodeBranch,
  FaFileInvoiceDollar, FaTags, FaTruck, FaIdBadge, FaUser, FaDonate,
  FaSearch,
} from "react-icons/fa";

const fadeIn = keyframes`from { opacity: 0; } to { opacity: 1; }`;
const slideDown = keyframes`from { transform: translateY(-20px); opacity: 0; } to { transform: translateY(0); opacity: 1; }`;
const shimmer = keyframes`0% { background-position: 200% 0; } 100% { background-position: -200% 0; }`;

// ── Styled ──
const Overlay = styled.div`
  position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); backdrop-filter: blur(8px);
  display: flex; align-items: flex-start; justify-content: center; z-index: 5000;
  padding-top: min(12vh, 80px); animation: ${fadeIn} 0.15s ease;
`;
const PaletteCard = styled.div`
  background: white; border-radius: 16px; width: 640px; max-width: 94vw;
  max-height: 75vh; display: flex; flex-direction: column;
  box-shadow: 0 25px 80px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(0,0,0,0.06);
  overflow: hidden; animation: ${slideDown} 0.2s cubic-bezier(0.16, 1, 0.3, 1);
`;
const SearchRow = styled.div`
  display: flex; align-items: center; padding: 16px 20px; border-bottom: 1px solid #f1f5f9; gap: 12px; flex-shrink: 0;
`;
const SearchInput = styled.input`
  flex: 1; border: none; outline: none; font-size: 16px; color: #0f172a;
  background: transparent; font-weight: 500;
  &::placeholder { color: #cbd5e1; font-weight: 400; }
`;
const Kbd = styled.kbd`
  font-size: 11px; color: #94a3b8; background: #f1f5f9; border: 1px solid #e2e8f0;
  border-radius: 4px; padding: 2px 6px; font-family: inherit; font-weight: 500;
`;
const ResultsArea = styled.div`flex: 1; overflow-y: auto; padding: 12px 16px;`;

const GroupCard = styled.div`
  background: white; border: 1px solid #e8ecf1; border-radius: 12px;
  overflow: hidden; margin-bottom: 12px; transition: border-color 0.15s;
  &:hover { border-color: #c7d2fe; }
`;
const GroupHeader = styled.div`
  background: #f8fafc; padding: 10px 16px; display: flex; justify-content: space-between;
  align-items: center; border-bottom: 1px solid #f1f5f9; cursor: pointer;
  &:hover { background: #f1f5f9; }
  .left { display: flex; align-items: center; gap: 10px; }
  .icon { width: 28px; height: 28px; border-radius: 8px; display: flex; align-items: center;
    justify-content: center; font-size: 13px; background: ${({ $bg }) => $bg || "#eef2ff"}; }
  .label { font-size: 14px; font-weight: 700; color: #0f172a; }
  .count { font-size: 11px; font-weight: 700; color: white; background: #4f46e5;
    padding: 2px 8px; border-radius: 10px; min-width: 20px; text-align: center; }
  .arrow { color: #94a3b8; font-size: 12px; transition: transform 0.15s; }
`;
const GroupBody = styled.div`padding: 0;`;
const ResultRow = styled.div`
  display: flex; align-items: center; gap: 12px; padding: 10px 16px; cursor: pointer;
  border-bottom: 1px solid #f8fafc; transition: all 0.1s;
  &:last-child { border-bottom: none; }
  &:hover { background: #f8faff; transform: translateX(3px); }
  .content { flex: 1; min-width: 0; }
  .title { font-size: 13px; font-weight: 600; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .meta { display: flex; gap: 6px; margin-top: 3px; flex-wrap: wrap; }
  .tag { font-size: 10px; font-weight: 500; color: #64748b; background: #f1f5f9; padding: 1px 7px; border-radius: 4px; }
  .tag-status { font-size: 10px; font-weight: 600; padding: 1px 7px; border-radius: 4px; }
  .amount { font-size: 13px; font-weight: 700; color: #0f172a; flex-shrink: 0; font-variant-numeric: tabular-nums; }
`;
const ViewAllRow = styled.div`
  padding: 8px 16px; text-align: center; font-size: 12px; font-weight: 600; color: #4f46e5;
  cursor: pointer; border-top: 1px solid #f1f5f9; transition: background 0.1s;
  &:hover { background: #eef2ff; }
`;
const NavItem = styled.div`
  display: flex; align-items: center; gap: 12px; padding: 10px 16px; cursor: pointer;
  border-radius: 8px; transition: all 0.1s; margin-bottom: 2px;
  &:hover { background: #f8faff; }
  .icon { width: 32px; height: 32px; border-radius: 8px; display: flex; align-items: center;
    justify-content: center; font-size: 14px; background: #f1f5f9; }
  .title { font-size: 13px; font-weight: 600; color: #0f172a; }
  .subtitle { font-size: 11px; color: #94a3b8; }
`;
const SectionLabel = styled.div`
  font-size: 10px; font-weight: 700; color: #94a3b8; text-transform: uppercase;
  letter-spacing: 0.6px; padding: 8px 4px 6px; margin-top: 4px;
`;
const FooterBar = styled.div`
  display: flex; align-items: center; gap: 16px; padding: 10px 20px;
  border-top: 1px solid #f1f5f9; font-size: 11px; color: #94a3b8; flex-shrink: 0;
  .key { background: #f1f5f9; border: 1px solid #e2e8f0; border-radius: 4px;
    padding: 1px 5px; font-size: 10px; font-weight: 600; color: #64748b; }
  .hint { margin-left: auto; color: #cbd5e1; }
`;
const EmptyState = styled.div`
  padding: 40px 20px; text-align: center; color: #94a3b8;
  .icon { font-size: 32px; opacity: 0.3; margin-bottom: 8px; }
  .text { font-size: 13px; font-weight: 500; }
  .hint { font-size: 12px; margin-top: 4px; color: #cbd5e1; }
`;
const ShimmerBar = styled.div`
  height: ${({ $h }) => $h || "14px"}; width: ${({ $w }) => $w || "100%"};
  background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%);
  background-size: 200% 100%; animation: ${shimmer} 1.5s infinite linear;
  border-radius: 6px; margin-bottom: ${({ $mb }) => $mb || "6px"};
`;

// ── Config ──
const NAV_PAGES = [
  { title: "Home", subtitle: "Dashboard", path: "/home", icon: <FaHome /> },
  { title: "Global Expenses", subtitle: "All expenses", path: "/global-expenses", icon: <FaGlobeAmericas /> },
  { title: "TADA Claims", subtitle: "Approve & track claims", path: "/tada-approval", icon: <FaCheckCircle /> },
  { title: "Production Expenses", subtitle: "Expense management", path: "/expenses-production", icon: <FaFileInvoiceDollar /> },
  { title: "Categories", subtitle: "Expense categories", path: "/categories", icon: <FaTags /> },
  { title: "Vendors", subtitle: "Vendor management", path: "/vendors", icon: <FaTruck /> },
  { title: "GL Code Mapping", subtitle: "Technician GL codes", path: "/tada-gl-codes", icon: <FaCodeBranch /> },
  { title: "Employee GL Map", subtitle: "Employee mapping", path: "/admin-employee-glcode", icon: <FaIdBadge /> },
  { title: "Profile", subtitle: "Account & session", path: "/profile", icon: <FaUser /> },
];

const STATUS_COLORS = {
  paid: { bg: "#ecfdf5", color: "#059669" }, draft: { bg: "#fffbeb", color: "#d97706" },
  waiting: { bg: "#fffbeb", color: "#d97706" }, pending: { bg: "#fffbeb", color: "#d97706" },
  manager_approved: { bg: "#eff6ff", color: "#2563eb" }, accounts_approved: { bg: "#f0fdfa", color: "#0d9488" },
  approved: { bg: "#eff6ff", color: "#2563eb" }, PostedToSAP: { bg: "#eef2ff", color: "#4f46e5" },
  rejected: { bg: "#fef2f2", color: "#dc2626" },
};

const DATA_GROUPS = [
  {
    key: "tada", label: "TADA Claims", icon: <FaDonate />, headerBg: "#eef2ff",
    endpoint: "/tada-claims",
    parse: (res) => Array.isArray(res.data) ? res.data : res.data?.data || [],
    format: (item) => ({
      id: item.TadaID || item.id,
      title: item.TechnicianName || item.technician_name || "Unknown",
      tags: [
        item.ServiceCallID || item.service_call_id ? `SC: ${item.ServiceCallID || item.service_call_id}` : null,
        item.StationType || item.station_type,
        item.CustomerName || item.customer_name,
        item.Remarks || item.remarks,
        item.GLCode || item.gl_code,
      ].filter(Boolean),
      status: item.ClaimStatus || item.claim_status || "",
      amount: parseFloat(item.TotalAmount || item.value || 0),
    }),
    pages: [
      { path: "/tada-approval", label: "TADA Claims" },
      { path: "/global-expenses", label: "Global Expenses" },
    ],
  },
  {
    key: "prod", label: "Production Expenses", icon: <FaFileInvoiceDollar />, headerBg: "#ecfdf5",
    endpoint: "/production-expenses",
    parse: (res) => res.data?.data || [],
    format: (item) => ({
      id: item.id,
      title: item.vendor || item.category || "Unknown",
      tags: [item.category, item.bill_description, item.gl_code].filter(Boolean),
      status: item.status || "",
      amount: parseFloat(item.amount || 0),
    }),
    pages: [
      { path: "/expenses-production", label: "Production Expenses" },
      { path: "/global-expenses", label: "Global Expenses" },
    ],
  },
];

const fmtCurr = (v) => `\u20B9${parseFloat(v || 0).toLocaleString("en-IN")}`;

// ── Component ──
const CommandPalette = ({ open, onClose }) => {
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [groupResults, setGroupResults] = useState({});
  const inputRef = useRef(null);
  const navigate = useNavigate();
  const debounceRef = useRef(null);
  const { setSearchTerm } = useContext(SearchContext);

  useEffect(() => {
    if (open) {
      setQuery(""); setGroupResults({});
      fetchedRef.current = false; rawDataRef.current = {};
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  // Cache raw data so we only fetch once per open
  const rawDataRef = useRef({});
  const fetchedRef = useRef(false);

  const fetchAllData = useCallback(async () => {
    if (fetchedRef.current) return rawDataRef.current;
    setSearching(true);
    try {
      const results = await Promise.all(
        DATA_GROUPS.map(g =>
          api.get(g.endpoint, { params: { limit: 500 } })
            .then(res => ({ key: g.key, data: g.parse(res) }))
            .catch(() => ({ key: g.key, data: [] }))
        )
      );
      const map = {};
      results.forEach(r => { map[r.key] = r.data; });
      rawDataRef.current = map;
      fetchedRef.current = true;
      return map;
    } catch { return {}; }
    finally { setSearching(false); }
  }, []);

  // Client-side filter — only return items that actually match the query
  const doSearch = useCallback(async (q) => {
    if (!q || q.length < 2) { setGroupResults({}); return; }
    setSearching(true);
    try {
      const allData = await fetchAllData();
      const lq = q.toLowerCase();
      const filtered = {};
      DATA_GROUPS.forEach(g => {
        const data = allData[g.key] || [];
        filtered[g.key] = data.filter(item => {
          const fmt = g.format(item);
          const searchable = [
            String(fmt.id || ""),
            fmt.title,
            ...fmt.tags,
            fmt.status,
          ].join(" ").toLowerCase();
          return searchable.includes(lq);
        });
      });
      setGroupResults(filtered);
    } catch { }
    finally { setSearching(false); }
  }, [fetchAllData]);

  useEffect(() => {
    clearTimeout(debounceRef.current);
    if (query.length >= 2) debounceRef.current = setTimeout(() => doSearch(query), 350);
    else setGroupResults({});
    return () => clearTimeout(debounceRef.current);
  }, [query, doSearch]);

  const goToPage = (path) => {
    setSearchTerm(query);
    navigate(path);
    onClose();
  };

  const hasResults = Object.values(groupResults).some(arr => arr.length > 0);
  const q = query.toLowerCase().trim();
  const matchedPages = q ? NAV_PAGES.filter(p => p.title.toLowerCase().includes(q) || p.subtitle.toLowerCase().includes(q)) : [];

  if (!open) return null;

  return (
    <Overlay onClick={onClose}>
      <PaletteCard onClick={(e) => e.stopPropagation()}>
        <SearchRow>
          <FaSearch style={{ color: "#94a3b8", fontSize: 16, flexShrink: 0, opacity: searching ? 0.4 : 1 }} />
          <SearchInput
            ref={inputRef} value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}
            placeholder="Search by name, ID, amount, service call..."
          />
          <Kbd>ESC</Kbd>
        </SearchRow>

        <ResultsArea>
          {/* Empty query — Quick Nav */}
          {!q && (
            <>
              <SectionLabel>Quick Navigation</SectionLabel>
              {NAV_PAGES.map(p => (
                <NavItem key={p.path} onClick={() => { navigate(p.path); onClose(); }}>
                  <div className="icon">{p.icon}</div>
                  <div>
                    <div className="title">{p.title}</div>
                    <div className="subtitle">{p.subtitle}</div>
                  </div>
                </NavItem>
              ))}
            </>
          )}

          {/* Searching shimmer */}
          {q && searching && !hasResults && (
            <div style={{ padding: "8px 0" }}>
              {[1, 2].map(i => (
                <GroupCard key={i}>
                  <div style={{ padding: 14 }}>
                    <ShimmerBar $w="140px" $h="16px" $mb="10px" />
                    <ShimmerBar $w="100%" $h="48px" $mb="8px" />
                    <ShimmerBar $w="100%" $h="48px" $mb="8px" />
                    <ShimmerBar $w="60%" $h="48px" />
                  </div>
                </GroupCard>
              ))}
            </div>
          )}

          {/* No results */}
          {q && !searching && !hasResults && matchedPages.length === 0 && (
            <EmptyState>
              <div className="icon"><FaSearch /></div>
              <div className="text">No results for "{query}"</div>
              <div className="hint">Try a different name, ID, or keyword</div>
            </EmptyState>
          )}

          {/* Matched pages */}
          {matchedPages.length > 0 && (
            <>
              <SectionLabel>Pages</SectionLabel>
              {matchedPages.map(p => (
                <NavItem key={p.path} onClick={() => { navigate(p.path); onClose(); }}>
                  <div className="icon">{p.icon}</div>
                  <div>
                    <div className="title">{p.title}</div>
                    <div className="subtitle">{p.subtitle}</div>
                  </div>
                </NavItem>
              ))}
            </>
          )}

          {/* Data group cards — like service dashboard */}
          {DATA_GROUPS.map(group => {
            const data = groupResults[group.key] || [];
            if (data.length === 0) return null;

            return (
              <GroupCard key={group.key}>
                <GroupHeader $bg={group.headerBg}>
                  <div className="left">
                    <div className="icon">{group.icon}</div>
                    <div className="label">{group.label}</div>
                  </div>
                  <div className="count">{data.length}</div>
                </GroupHeader>
                <GroupBody>
                  {data.slice(0, 5).map((item, i) => {
                    const fmt = group.format(item);
                    const sc = STATUS_COLORS[fmt.status] || { bg: "#f1f5f9", color: "#64748b" };
                    return (
                      <ResultRow key={`${group.key}-${i}`} onClick={() => goToPage(group.pages[0].path)}>
                        <div className="content">
                          <div className="title">#{fmt.id} — {fmt.title}</div>
                          <div className="meta">
                            {fmt.tags.slice(0, 3).map((t, j) => <span className="tag" key={j}>{t}</span>)}
                            {fmt.status && (
                              <span className="tag-status" style={{ background: sc.bg, color: sc.color }}>
                                {fmt.status.replace(/_/g, " ")}
                              </span>
                            )}
                          </div>
                        </div>
                        {fmt.amount > 0 && <div className="amount">{fmtCurr(fmt.amount)}</div>}
                      </ResultRow>
                    );
                  })}
                  {data.length > 5 && (
                    <ViewAllRow onClick={() => goToPage(group.pages[0].path)}>
                      View all {data.length} results in {group.pages[0].label} &rarr;
                    </ViewAllRow>
                  )}
                </GroupBody>

                {/* Available in these pages */}
                {group.pages.length > 1 && (
                  <div style={{ padding: "8px 12px", borderTop: "1px solid #f1f5f9", display: "flex", gap: 6, flexWrap: "wrap" }}>
                    <span style={{ fontSize: 10, color: "#94a3b8", fontWeight: 600, lineHeight: "22px" }}>Also in:</span>
                    {group.pages.slice(1).map(p => (
                      <span
                        key={p.path}
                        onClick={() => goToPage(p.path)}
                        style={{
                          fontSize: 11, fontWeight: 600, color: "#4f46e5", background: "#eef2ff",
                          padding: "2px 10px", borderRadius: 6, cursor: "pointer",
                          transition: "background 0.1s",
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.background = "#ddd6fe"; }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = "#eef2ff"; }}
                      >
                        {p.label}
                      </span>
                    ))}
                  </div>
                )}
              </GroupCard>
            );
          })}
        </ResultsArea>

        <FooterBar>
          <span><span className="key">ESC</span> Close</span>
          {hasResults && <span className="hint">Click a result to open page with search pre-filled</span>}
        </FooterBar>
      </PaletteCard>
    </Overlay>
  );
};

export default CommandPalette;
