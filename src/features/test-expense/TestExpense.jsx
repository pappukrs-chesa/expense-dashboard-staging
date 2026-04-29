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
import TableSkeleton from "../../shared/components/TableSkeleton/TableSkeleton";
import {
  Container,
  TopBar,
  FilterGroup,
  FilterSelect,
  AddButton,
  PrimaryButton,
  TableWrapper,
  Table,
  StatusBadge,
  Overlay,
  ModalBox,
  ModalTitle,
  FormRow,
  FormGroup,
  FileInput,
  ModalActions,
  SaveBtn,
  CancelBtn,
} from "./TestExpense.styles";
import TableScrollNav from "../../shared/components/TableScrollNav/TableScrollNav";
import ExpenseExportModal from "../expenses/components/ExpenseExportModal";

const emptyForm = {
  category: "",
  bill_description: "",
  amount: "",
  bill_date: "",
  vendor: "",
  remarks: "",
};

const TestExpense = () => {
  const { theme } = useTheme();
  const { isPinned } = useContext(SidebarContext);

  const [expenses, setExpenses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: "", category: "" });
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [files, setFiles] = useState(null);
  const [saving, setSaving] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const scrollRef = useRef(null);

  const fetchExpenses = useCallback(async () => {
    try {
      setLoading(true);
      const params = { limit: 100 };
      if (filters.status) params.status = filters.status;
      if (filters.category) params.category = filters.category;
      const res = await api.get(apiConfig.endpoints.getTestExpenses, { params });
      setExpenses(res.data?.data || []);
    } catch (err) {
      toast.error("Failed to load expenses");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  const fetchCategories = useCallback(async () => {
    try {
      const res = await api.get(apiConfig.endpoints.getTestExpenseCategories);
      setCategories(res.data?.data || []);
    } catch (err) {
      console.error("Failed to load categories", err);
    }
  }, []);

  const fetchVendors = useCallback(async () => {
    try {
      const res = await api.get(apiConfig.endpoints.getTestExpenseVendors);
      setVendors(res.data?.data || []);
    } catch (err) {
      console.error("Failed to load vendors", err);
    }
  }, []);

  useEffect(() => { fetchCategories(); fetchVendors(); }, [fetchCategories, fetchVendors]);
  useEffect(() => { fetchExpenses(); }, [fetchExpenses]);

  const handleCategoryChange = (value) => {
    setForm((prev) => ({ ...prev, category: value, vendor: "" }));
  };

  const openModal = () => { setForm(emptyForm); setFiles(null); setModal(true); };
  const closeModal = () => { setModal(false); setForm(emptyForm); setFiles(null); };

  const handleSave = async () => {
    if (!form.category) { toast.error("Category is required"); return; }
    if (!form.amount || parseFloat(form.amount) <= 0) { toast.error("Enter a valid amount"); return; }
    if (!form.bill_date) { toast.error("Bill date is required"); return; }
    if (!form.vendor) { toast.error("Vendor is required"); return; }
    if (!form.remarks?.trim()) { toast.error("Remarks is required"); return; }
    if (!files || files.length === 0) { toast.error("Bill file is required"); return; }

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("category", form.category);
      formData.append("amount", form.amount);
      formData.append("bill_date", form.bill_date);
      if (form.bill_description) formData.append("bill_description", form.bill_description);
      formData.append("vendor", form.vendor);
      formData.append("remarks", form.remarks);
      if (files) { for (let i = 0; i < files.length; i++) formData.append("billFile", files[i]); }

      await api.post(apiConfig.endpoints.createTestExpense, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      toast.success("Expense created successfully");
      closeModal();
      fetchExpenses();
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to create expense");
    } finally {
      setSaving(false);
    }
  };

  const handleHardRefresh = async () => {
    try { await api.get("/cache/clear"); } catch (err) { console.warn("Cache clear failed:", err.message); }
    fetchExpenses();
  };

  const formatCurrency = (val) =>
    new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(val || 0);

  const formatDate = (d) => {
    if (!d) return "—";
    return new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  };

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
          <TopBar>
            <FilterGroup>
              <FilterSelect
                value={filters.status}
                onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
              >
                <option value="">All Statuses</option>
                <option value="waiting">Waiting</option>
                <option value="approved">Approved</option>
                <option value="PostedToSAP">Posted to SAP</option>
                <option value="paid">Paid</option>
                <option value="rejected">Rejected</option>
              </FilterSelect>
              <FilterSelect
                value={filters.category}
                onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </FilterSelect>
              {!loading && (
                <span style={{ fontSize: 13, color: "#64748b", fontWeight: 500 }}>
                  <strong style={{ color: "#0f172a" }}>{expenses.length}</strong> records
                </span>
              )}
            </FilterGroup>
            <div style={{ display: "flex", gap: 8 }}>
              <AddButton onClick={handleHardRefresh}>Refresh</AddButton>
              <AddButton onClick={() => setExportModalOpen(true)} style={{
                background: "linear-gradient(135deg, #059669, #10b981)",
                color: "white", border: "none", boxShadow: "0 2px 8px rgba(5,150,105,0.25)",
              }}>Export</AddButton>
              <PrimaryButton onClick={openModal}>+ Create Expense</PrimaryButton>
            </div>
          </TopBar>

          {loading ? (
            <div style={{ background: "white", borderRadius: 12, border: "1px solid #e8ecf1", overflow: "hidden", boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}>
              <TableSkeleton columns={8} rows={8} />
            </div>
          ) : expenses.length === 0 ? (
            <div style={{
              textAlign: "center", padding: "60px 20px", background: "white",
              borderRadius: 12, border: "1px solid #e8ecf1", color: "#94a3b8",
            }}>
              <div style={{ fontSize: 40, marginBottom: 12, opacity: 0.25 }}>&#128203;</div>
              <div style={{ fontSize: 15, fontWeight: 600, color: "#475569" }}>No expenses found</div>
              <div style={{ fontSize: 13, marginTop: 4 }}>Try different filters or create a new expense</div>
            </div>
          ) : (
            <>
              <TableWrapper ref={scrollRef}>
                <Table>
                  <thead>
                    <tr>
                      <th style={{ width: 45 }}>ID</th>
                      <th>Category</th>
                      <th>Description</th>
                      <th>Amount</th>
                      <th>Vendor</th>
                      <th>Bill Date</th>
                      <th>Status</th>
                      <th>Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {expenses.map((e) => (
                      <tr key={e.id}>
                        <td style={{ color: "#64748b", fontSize: 12 }}>{e.id}</td>
                        <td>
                          <span style={{ padding: "2px 8px", background: "#f1f5f9", borderRadius: 4, fontSize: 11, color: "#475569", fontWeight: 500 }}>
                            {e.category}
                          </span>
                        </td>
                        <td style={{ color: "#64748b", fontSize: 12, maxWidth: 180, overflow: "hidden", textOverflow: "ellipsis" }}>
                          {e.bill_description || <span style={{ color: "#cbd5e1" }}>—</span>}
                        </td>
                        <td style={{ fontWeight: 700, color: "#0f172a", fontVariantNumeric: "tabular-nums" }}>{formatCurrency(e.amount)}</td>
                        <td style={{ fontWeight: 500, fontSize: 12 }}>{e.vendor || <span style={{ color: "#cbd5e1" }}>—</span>}</td>
                        <td style={{ color: "#64748b", fontSize: 12 }}>{formatDate(e.bill_date)}</td>
                        <td><StatusBadge $status={e.status}>{e.status}</StatusBadge></td>
                        <td style={{ color: "#94a3b8", fontSize: 11 }}>{formatDate(e.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </TableWrapper>
              <TableScrollNav scrollRef={scrollRef} />
            </>
          )}

          {modal && (
            <Overlay onClick={closeModal}>
              <ModalBox onClick={(ev) => ev.stopPropagation()}>
                <ModalTitle>
                  <h3>Create Expense</h3>
                  <button onClick={closeModal}>&times;</button>
                </ModalTitle>

                <FormRow>
                  <FormGroup>
                    <label>Category *</label>
                    <select value={form.category} onChange={(e) => handleCategoryChange(e.target.value)}>
                      <option value="">Select category</option>
                      {categories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
                    </select>
                  </FormGroup>
                  <FormGroup>
                    <label>Amount *</label>
                    <input type="number" min="0" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="0.00" />
                  </FormGroup>
                </FormRow>

                <FormRow>
                  <FormGroup>
                    <label>Bill Date *</label>
                    <input type="date" value={form.bill_date} onChange={(e) => setForm({ ...form, bill_date: e.target.value })} />
                  </FormGroup>
                  <FormGroup>
                    <label>Vendor *</label>
                    <select value={form.vendor} onChange={(e) => setForm({ ...form, vendor: e.target.value })}>
                      <option value="">Select vendor</option>
                      {vendors.map((v) => <option key={v.id} value={v.vendor_name}>{v.vendor_name}</option>)}
                    </select>
                  </FormGroup>
                </FormRow>

                <FormGroup>
                  <label>Description</label>
                  <input type="text" value={form.bill_description} onChange={(e) => setForm({ ...form, bill_description: e.target.value })} placeholder="Brief description of the bill" />
                </FormGroup>

                <FormGroup>
                  <label>Remarks *</label>
                  <textarea value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} placeholder="Any additional notes..." />
                </FormGroup>

                <FileInput>
                  <label>Bill Files *</label>
                  <input type="file" multiple accept="image/*,.pdf" onChange={(e) => setFiles(e.target.files)} />
                  <div className="file-hint">Upload images or PDFs (max 5 files, 5MB each)</div>
                </FileInput>

                <ModalActions>
                  <CancelBtn onClick={closeModal}>Cancel</CancelBtn>
                  <SaveBtn onClick={handleSave} disabled={saving}>{saving ? "Creating..." : "Create Expense"}</SaveBtn>
                </ModalActions>
              </ModalBox>
            </Overlay>
          )}
        </Container>
      </div>
      <Footer theme={theme} isPinned={isPinned} />
      <ExpenseExportModal
        open={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        allData={expenses}
      />
    </ThemeProvider>
  );
};

export default TestExpense;
