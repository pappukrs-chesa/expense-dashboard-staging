import React, { useState, useContext, useEffect, useMemo } from "react";
import styled, { keyframes } from "styled-components";
import Sidebar from "../../shared/layout/Sidebar/Sidebar";
import { SidebarContext } from "../../shared/context/SidebarContext";
import Header from "../../shared/layout/Header/Header";
import api from "../../config/axiosInstance";
import { apiConfig } from "../../config/apiConfig";
import Footer from "../../shared/layout/Footer/Footer";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as ReTooltip,
  ResponsiveContainer, BarChart, Bar, Cell,
} from "recharts";

// ── Skeleton shimmer ──
const shimmer = keyframes`0% { background-position: 200% 0; } 100% { background-position: -200% 0; }`;

const SkeletonBox = styled.div`
  background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%);
  background-size: 200% 100%;
  animation: ${shimmer} 1.5s infinite linear;
  border-radius: ${({ $r }) => $r || "8px"};
  width: ${({ $w }) => $w || "100%"};
  height: ${({ $h }) => $h || "16px"};
`;

// ── Layout ──
const PageWrapper = styled.div`
  min-height: 100vh;
  padding: 84px 28px 28px;
  margin-left: ${({ $isPinned }) => ($isPinned ? "210px" : "48px")};
  width: ${({ $isPinned }) => ($isPinned ? "calc(100% - 210px)" : "calc(100% - 48px)")};
  transition: margin-left 0.25s cubic-bezier(0.4, 0, 0.2, 1), width 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  background: linear-gradient(180deg, #f0f2f8 0%, #f8f9fb 100%);

  @media (max-width: 992px) { margin-left: 0; width: 100%; padding: 80px 16px 16px; }
`;

const FilterBar = styled.div`
  display: flex; align-items: center; gap: 8px; margin-bottom: 18px; flex-wrap: wrap;
`;

const PeriodChip = styled.button`
  padding: 6px 14px; border-radius: 8px; font-size: 12px; font-weight: 600; cursor: pointer;
  border: 1px solid ${({ $active }) => $active ? "#4f46e5" : "#e2e8f0"};
  background: ${({ $active }) => $active ? "#eef2ff" : "white"};
  color: ${({ $active }) => $active ? "#4f46e5" : "#64748b"};
  transition: all 0.15s;
  &:hover { border-color: #4f46e5; color: #4f46e5; }
`;

const SectionLabel = styled.div`
  font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;
  color: #94a3b8; margin-bottom: 10px; margin-top: 4px;
`;

const PipelineGrid = styled.div`
  display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-bottom: 18px;
  @media (max-width: 767px) { gap: 10px; }
  @media (max-width: 475px) { grid-template-columns: repeat(2, 1fr); }
`;

const StatCard = styled.div`
  background: white; border: 1px solid #e8ecf1; border-radius: 12px;
  padding: 18px 20px; position: relative; overflow: hidden; transition: all 0.2s;
  &:hover { border-color: ${({ $accent }) => $accent || "#e8ecf1"};
    box-shadow: 0 4px 16px ${({ $accent }) => $accent ? `${$accent}18` : "rgba(0,0,0,0.04)"}; transform: translateY(-1px); }
  &::before { content: ""; position: absolute; top: 0; left: 0; right: 0; height: 3px;
    background: ${({ $accent }) => $accent || "#e8ecf1"}; border-radius: 12px 12px 0 0; opacity: 0; transition: opacity 0.2s; }
  &:hover::before { opacity: 1; }
`;

const StatIcon = styled.div`
  width: 40px; height: 40px; border-radius: 10px; display: flex; align-items: center; justify-content: center;
  font-size: 18px; margin-bottom: 12px;
  background: ${({ $bg }) => $bg || "rgba(79,70,229,0.1)"};
  color: ${({ $color }) => $color || "#4f46e5"};
`;

const StatValue = styled.div`font-size: 22px; font-weight: 800; color: #0f172a; letter-spacing: -0.5px;`;
const StatAmount = styled.div`font-size: 12px; color: #64748b; margin-top: 2px; font-weight: 500;`;
const StatLabel = styled.div`font-size: 12px; font-weight: 500; color: #94a3b8; margin-top: 4px;`;

const ChartsRow = styled.div`
  display: grid; grid-template-columns: 2fr 1fr; gap: 14px; margin-bottom: 18px;
  @media (max-width: 991px) { grid-template-columns: 1fr; }
`;

const Card = styled.div`
  background: white; border: 1px solid #e8ecf1; border-radius: 12px;
  padding: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.04);
`;

const CardTitle = styled.div`
  display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;
  h3 { font-size: 15px; font-weight: 700; color: #0f172a; margin: 0; }
  span { font-size: 11px; color: #94a3b8; font-weight: 600; text-transform: uppercase; letter-spacing: 0.4px; }
`;

const ChartWrap = styled.div`width: 100%; height: 280px; @media (max-width: 767px) { height: 220px; }`;

// ── Activity Table ──
const ActivityCard = styled(Card)`
  table { width: 100%; border-collapse: collapse; }
  thead th { font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase;
    letter-spacing: 0.5px; padding: 10px 14px; border-bottom: 1px solid #e8ecf1; text-align: left; }
  tbody td { padding: 10px 14px; font-size: 13px; color: #334155; border-bottom: 1px solid #f1f5f9; vertical-align: middle; }
  tbody tr:last-child td { border-bottom: none; }
  tbody tr:hover { background: #f8faff; }
`;

const ActionBadge = styled.span`
  display: inline-flex; align-items: center; gap: 5px; font-size: 11px; font-weight: 600;
  padding: 3px 10px; border-radius: 20px;
  background: ${({ $bg }) => $bg || "#eef2ff"}; color: ${({ $color }) => $color || "#4f46e5"};
  &::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
`;

// ── Constants ──
const ACTION_COLORS = {
  Approved: { bg: "#eff6ff", color: "#2563eb" },
  "Posted to SAP": { bg: "#eef2ff", color: "#4f46e5" },
  "Payment Made": { bg: "#ecfdf5", color: "#059669" },
};

const PERIOD_OPTIONS = [
  { label: "7D", days: 7 },
  { label: "1M", days: 30 },
  { label: "3M", days: 90 },
  { label: "6M", days: 180 },
];

const computePipeline = (data, statusField, amountField, statusMap) => {
  const result = { awaitingApproval: { count: 0, amount: 0 }, postedToSAP: { count: 0, amount: 0 }, paid: { count: 0, amount: 0 } };
  data.forEach(item => {
    const key = statusMap[item[statusField]];
    if (key) { result[key].count += 1; result[key].amount += parseFloat(item[amountField]) || 0; }
  });
  return result;
};

const formatCurrency = (val) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(val);

const formatDate = (date) => {
  if (!date || isNaN(date.getTime())) return "—";
  return `${date.toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}, ${date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true })}`;
};

// ── Skeleton Components ──
const PipelineSkeleton = () => (
  <PipelineGrid>
    {[1, 2, 3].map(i => (
      <StatCard key={i} style={{ padding: 20 }}>
        <SkeletonBox $w="40px" $h="40px" $r="10px" style={{ marginBottom: 12 }} />
        <SkeletonBox $w="60px" $h="24px" style={{ marginBottom: 6 }} />
        <SkeletonBox $w="100px" $h="14px" style={{ marginBottom: 4 }} />
        <SkeletonBox $w="80px" $h="12px" />
      </StatCard>
    ))}
  </PipelineGrid>
);

const ChartSkeleton = () => (
  <Card style={{ padding: 20 }}>
    <SkeletonBox $w="140px" $h="18px" style={{ marginBottom: 20 }} />
    <SkeletonBox $h="240px" $r="8px" />
  </Card>
);

const ActivitySkeleton = () => (
  <Card style={{ padding: 20 }}>
    <SkeletonBox $w="140px" $h="18px" style={{ marginBottom: 16 }} />
    {[1, 2, 3, 4, 5].map(i => (
      <div key={i} style={{ display: "flex", gap: 16, alignItems: "center", padding: "10px 0", borderBottom: "1px solid #f1f5f9" }}>
        <SkeletonBox $w="80px" $h="24px" $r="20px" />
        <SkeletonBox $w="120px" $h="14px" />
        <SkeletonBox $w="100px" $h="12px" />
        <SkeletonBox $w="80px" $h="14px" style={{ marginLeft: "auto" }} />
      </div>
    ))}
  </Card>
);

// ── Component ──
const Home = () => {
  const { isPinned } = useContext(SidebarContext);
  const [loading, setLoading] = useState(true);
  const [tadaData, setTadaData] = useState([]);
  const [prodData, setProdData] = useState([]);
  const [journalData, setJournalData] = useState([]);
  const [paymentData, setPaymentData] = useState([]);
  const [periodDays, setPeriodDays] = useState(30);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [tadaRes, prodRes, journalRes, paymentRes] = await Promise.all([
          api.get(apiConfig.endpoints.getApprovedTadaClaims),
          api.get(apiConfig.endpoints.getProductionExpenses, { params: { limit: 500 } }),
          api.get(apiConfig.endpoints.getJournalEntries),
          api.get(apiConfig.endpoints.getVendorPayments),
        ]);
        setTadaData(Array.isArray(tadaRes.data) ? tadaRes.data : []);
        setProdData(prodRes.data?.data || []);
        setJournalData(journalRes.data?.data || []);
        setPaymentData(paymentRes.data?.data || []);
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Filter by period
  const cutoff = useMemo(() => { const d = new Date(); d.setDate(d.getDate() - periodDays); return d; }, [periodDays]);
  const filteredTada = useMemo(() => tadaData.filter(i => new Date(i.CreatedAt || i.AccountsApprovedAt) >= cutoff), [tadaData, cutoff]);
  const filteredProd = useMemo(() => prodData.filter(i => new Date(i.bill_date || i.created_at) >= cutoff), [prodData, cutoff]);

  const tadaPipeline = useMemo(() => computePipeline(filteredTada, "ClaimStatus", "TotalAmount", {
    manager_approved: "awaitingApproval", accounts_approved: "postedToSAP", paid: "paid",
  }), [filteredTada]);

  const prodPipeline = useMemo(() => computePipeline(filteredProd, "status", "amount", {
    waiting: "awaitingApproval", approved: "awaitingApproval", PostedToSAP: "postedToSAP", paid: "paid",
  }), [filteredProd]);

  // Chart data
  const chartData = useMemo(() => {
    const days = Math.min(periodDays, 90);
    const dailyData = {};
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const k = d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
      dailyData[k] = { name: k, tada: 0, production: 0 };
    }
    filteredTada.forEach(i => {
      const k = new Date(i.CreatedAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
      if (dailyData[k]) dailyData[k].tada += parseFloat(i.TotalAmount || 0);
    });
    filteredProd.forEach(i => {
      const k = new Date(i.bill_date).toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
      if (dailyData[k]) dailyData[k].production += parseFloat(i.amount || 0);
    });
    return Object.values(dailyData);
  }, [filteredTada, filteredProd, periodDays]);

  const barData = useMemo(() => [
    { name: "TADA Pending", value: tadaPipeline.awaitingApproval.amount + tadaPipeline.postedToSAP.amount },
    { name: "TADA Paid", value: tadaPipeline.paid.amount },
    { name: "Prod Pending", value: prodPipeline.awaitingApproval.amount + prodPipeline.postedToSAP.amount },
    { name: "Prod Paid", value: prodPipeline.paid.amount },
  ], [tadaPipeline, prodPipeline]);

  const barColors = ["#4f46e5", "#10b981", "#f59e0b", "#059669"];

  // Activity feed
  const activityFeed = useMemo(() => {
    const events = [];
    const tadaPaymentIds = new Set();

    filteredTada.forEach(item => {
      if (item.AccountsApprovedAt) events.push({ id: `ta-${item.ClaimID}`, action: "Approved", name: item.TechnicianName || "N/A", description: "TADA approved", date: new Date(item.AccountsApprovedAt), amount: parseFloat(item.TotalAmount) || 0 });
      if (item.ClaimStatus === "paid" && item.SapPostedAt) { tadaPaymentIds.add(String(item.ClaimID)); tadaPaymentIds.add(String(item.TadaID || item.id)); events.push({ id: `tp-${item.ClaimID}`, action: "Payment Made", name: item.TechnicianName || "N/A", description: "TADA payment", date: new Date(item.SapPostedAt), amount: parseFloat(item.TotalAmount) || 0 }); }
    });

    filteredProd.forEach(item => {
      if (item.status === "PostedToSAP" && item.updated_at) events.push({ id: `ps-${item.id}`, action: "Posted to SAP", name: item.vendor || item.category || "N/A", description: "Posted to SAP", date: new Date(item.updated_at), amount: parseFloat(item.amount) || 0 });
      if (item.status === "paid") events.push({ id: `pp-${item.id}`, action: "Payment Made", name: item.vendor || item.category || "N/A", description: "Payment completed", date: new Date(item.paid_at || item.updated_at), amount: parseFloat(item.amount) || 0 });
    });

    paymentData.forEach(item => {
      if (item.tada_id && tadaPaymentIds.has(String(item.tada_id))) return;
      if (new Date(item.createdAt) >= cutoff) events.push({ id: `vp-${item.id}`, action: "Payment Made", name: item.technicianName || "N/A", description: item.utrNumber ? `UTR: ${item.utrNumber}` : "Vendor payment", date: new Date(item.createdAt), amount: parseFloat(item.amount) || 0 });
    });

    events.sort((a, b) => b.date - a.date);
    return events.slice(0, 10);
  }, [filteredTada, filteredProd, paymentData, cutoff]);

  const pipelineCards = (pipeline, colors) => [
    { label: "Awaiting Approval", ...pipeline.awaitingApproval, accent: colors[0], icon: "\u23F3" },
    { label: "Posted to SAP", ...pipeline.postedToSAP, accent: colors[1], icon: "\u2601" },
    { label: "Paid", ...pipeline.paid, accent: colors[2], icon: "\u20B9" },
  ];

  return (
    <>
      <Header />
      <Sidebar />
      <PageWrapper $isPinned={isPinned}>
        {/* Period Filter */}
        <FilterBar>
          {PERIOD_OPTIONS.map(p => (
            <PeriodChip key={p.days} $active={periodDays === p.days} onClick={() => setPeriodDays(p.days)}>
              {p.label}
            </PeriodChip>
          ))}
          <span style={{ fontSize: 12, color: "#94a3b8", marginLeft: 4 }}>
            Last {periodDays} days
          </span>
        </FilterBar>

        {/* TADA Pipeline */}
        <SectionLabel>TADA Claims Pipeline</SectionLabel>
        {loading ? <PipelineSkeleton /> : (
          <PipelineGrid>
            {pipelineCards(tadaPipeline, ["#4f46e5", "#6366f1", "#10b981"]).map((c, i) => (
              <StatCard key={i} $accent={c.accent}>
                <StatIcon $bg={`${c.accent}15`} $color={c.accent}>{c.icon}</StatIcon>
                <StatValue>{c.count}</StatValue>
                <StatAmount>{formatCurrency(c.amount)}</StatAmount>
                <StatLabel>{c.label}</StatLabel>
              </StatCard>
            ))}
          </PipelineGrid>
        )}

        {/* Production Pipeline */}
        <SectionLabel>Production Expenses Pipeline</SectionLabel>
        {loading ? <PipelineSkeleton /> : (
          <PipelineGrid>
            {pipelineCards(prodPipeline, ["#f59e0b", "#8b5cf6", "#059669"]).map((c, i) => (
              <StatCard key={i} $accent={c.accent}>
                <StatIcon $bg={`${c.accent}15`} $color={c.accent}>{c.icon}</StatIcon>
                <StatValue>{c.count}</StatValue>
                <StatAmount>{formatCurrency(c.amount)}</StatAmount>
                <StatLabel>{c.label}</StatLabel>
              </StatCard>
            ))}
          </PipelineGrid>
        )}

        {/* Charts */}
        {loading ? (
          <ChartsRow><ChartSkeleton /><ChartSkeleton /></ChartsRow>
        ) : (
          <ChartsRow>
            <Card>
              <CardTitle>
                <h3>Expense Trends</h3>
                <span>Last {periodDays} days</span>
              </CardTitle>
              <ChartWrap>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="gTada" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.08} />
                        <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="gProd" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.08} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: "#94a3b8", fontSize: 10 }} interval="preserveStartEnd" />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: "#94a3b8", fontSize: 10 }} />
                    <ReTooltip contentStyle={{ background: "white", borderRadius: 10, border: "1px solid #e8ecf1", boxShadow: "0 4px 16px rgba(0,0,0,0.08)", fontSize: 12 }} formatter={(v) => formatCurrency(v)} />
                    <Area type="monotone" dataKey="tada" stroke="#4f46e5" strokeWidth={2} fillOpacity={1} fill="url(#gTada)" name="TADA" />
                    <Area type="monotone" dataKey="production" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#gProd)" name="Production" />
                  </AreaChart>
                </ResponsiveContainer>
              </ChartWrap>
            </Card>
            <Card>
              <CardTitle><h3>Pipeline Totals</h3></CardTitle>
              <ChartWrap>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: "#94a3b8", fontSize: 9 }} />
                    <YAxis hide />
                    <ReTooltip contentStyle={{ background: "white", borderRadius: 10, border: "1px solid #e8ecf1", boxShadow: "0 4px 16px rgba(0,0,0,0.08)", fontSize: 12 }} formatter={(v) => formatCurrency(v)} />
                    <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                      {barData.map((_, i) => <Cell key={i} fill={barColors[i]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </ChartWrap>
            </Card>
          </ChartsRow>
        )}

        {/* Activity */}
        {loading ? <ActivitySkeleton /> : (
          <ActivityCard>
            <CardTitle>
              <h3>Recent Activity</h3>
              <span>{activityFeed.length} actions</span>
            </CardTitle>
            <div style={{ overflowX: "auto" }}>
              <table>
                <thead>
                  <tr>
                    <th>Action</th>
                    <th>Name</th>
                    <th>Description</th>
                    <th>Date</th>
                    <th style={{ textAlign: "right" }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {activityFeed.length === 0 ? (
                    <tr><td colSpan={5} style={{ textAlign: "center", padding: 30, color: "#94a3b8" }}>No recent activity</td></tr>
                  ) : (
                    activityFeed.map(item => {
                      const c = ACTION_COLORS[item.action] || ACTION_COLORS.Approved;
                      return (
                        <tr key={item.id}>
                          <td><ActionBadge $bg={c.bg} $color={c.color}>{item.action}</ActionBadge></td>
                          <td style={{ fontWeight: 500 }}>{item.name}</td>
                          <td style={{ color: "#94a3b8", fontSize: 12 }}>{item.description}</td>
                          <td style={{ color: "#64748b", fontSize: 12, whiteSpace: "nowrap" }}>{formatDate(item.date)}</td>
                          <td style={{ textAlign: "right", fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{formatCurrency(item.amount)}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </ActivityCard>
        )}
      </PageWrapper>
      <Footer />
    </>
  );
};

export default Home;
