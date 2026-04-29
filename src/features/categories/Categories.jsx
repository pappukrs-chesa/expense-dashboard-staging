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
import { apiConfig } from "../../config/apiConfig";
import {
  Container,
  TopBar,
  SearchInput,
  AddButton,
  SyncButton,
  TableWrapper,
  Table,
  StatusDot,
  ActionBtn,
  Overlay,
  ModalBox,
  ModalTitle,
  FormGroup,
  CheckboxGroup,
  ModalActions,
  SaveBtn,
  CancelBtn,
} from "./Categories.styles";
import TableScrollNav from "../../shared/components/TableScrollNav/TableScrollNav";

const emptyForm = { name: "", gl_code: "", requires_bill: false };

const Categories = () => {
  const { theme } = useTheme();
  const { isPinned } = useContext(SidebarContext);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState({ open: false, mode: "add", data: null });
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [glAccounts, setGlAccounts] = useState([]);
  const [glSearch, setGlSearch] = useState("");
  const [glLoading, setGlLoading] = useState(false);
  const scrollRef = useRef(null);

  const fetchCategories = useCallback(async () => {
    try {
      setLoading(true);
      const params = { limit: 200 };
      if (search.trim()) params.search = search.trim();
      const res = await api.get("/categories", { params });
      setCategories(res.data?.data || []);
    } catch (err) {
      toast.error("Failed to load categories");
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const timer = setTimeout(() => fetchCategories(), 300);
    return () => clearTimeout(timer);
  }, [fetchCategories]);

  // Fetch GL accounts from SAP Chart of Accounts
  const fetchGlAccounts = useCallback(async (searchTerm) => {
    setGlLoading(true);
    try {
      const params = {};
      if (searchTerm) params.search = searchTerm;
      const res = await api.get("/production-expenses/gl-accounts", { params });
      setGlAccounts(res.data?.data || []);
    } catch (err) {
      console.error("Failed to load GL accounts", err);
    } finally {
      setGlLoading(false);
    }
  }, []);

  // Debounce GL search
  useEffect(() => {
    if (!modal.open) return;
    const timer = setTimeout(() => {
      if (glSearch.length >= 2) {
        fetchGlAccounts(glSearch);
      } else if (glSearch.length === 0) {
        fetchGlAccounts("");
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [glSearch, modal.open, fetchGlAccounts]);

  const openAdd = () => {
    setForm(emptyForm);
    setGlSearch("");
    setGlAccounts([]);
    setModal({ open: true, mode: "add", data: null });
  };

  const openEdit = (category) => {
    setForm({
      name: category.name || "",
      gl_code: category.gl_code || "",
      requires_bill: !!category.requires_bill,
    });
    setGlSearch(category.gl_code || "");
    setGlAccounts([]);
    setModal({ open: true, mode: "edit", data: category });
  };

  const closeModal = () => {
    setModal({ open: false, mode: "add", data: null });
    setForm(emptyForm);
    setGlSearch("");
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      toast.error("Category name is required");
      return;
    }

    setSaving(true);
    try {
      // Validate GL Code in SAP if provided
      if (form.gl_code.trim()) {
        const valRes = await api.get(`/production-expenses/validate-gl-code/${encodeURIComponent(form.gl_code.trim())}`);
        if (valRes.data?.success && !valRes.data.valid) {
          toast.error(`GL Code '${form.gl_code}' not found in SAP. Please select a valid GL account.`);
          setSaving(false);
          return;
        }
      }

      if (modal.mode === "add") {
        await api.post("/categories", form);
        toast.success("Category created");
      } else {
        await api.patch(`/categories/${modal.data.id}`, form);
        toast.success("Category updated");
      }
      closeModal();
      fetchCategories();
    } catch (err) {
      const msg = err.response?.data?.error || "Failed to save category";
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleHardRefresh = async () => {
    try {
      await api.get("/cache/clear");
    } catch (err) {
      console.warn("Cache clear failed, fetching anyway:", err.message);
    }
    fetchCategories();
  };

  const activeCount = categories.filter((c) => c.is_active).length;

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
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <SearchInput
            type="text"
            placeholder="Search categories..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <span style={{ fontSize: 13, color: "#64748b", fontWeight: 500 }}>
            <strong style={{ color: "#0f172a" }}>{categories.length}</strong> categories
            {activeCount < categories.length && (
              <span style={{ marginLeft: 4, fontSize: 11, color: "#94a3b8" }}>({activeCount} active)</span>
            )}
          </span>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button
            onClick={handleHardRefresh}
            style={{
              display: "inline-flex", alignItems: "center", gap: 6,
              padding: "8px 16px", borderRadius: 8, border: "none",
              background: "linear-gradient(135deg, #4f46e5, #6366f1)",
              color: "white", fontSize: 13, fontWeight: 600, cursor: "pointer",
              whiteSpace: "nowrap", transition: "all 0.2s",
              boxShadow: "0 2px 8px rgba(79, 70, 229, 0.25)",
            }}
            onMouseEnter={(e) => { e.currentTarget.style.boxShadow = "0 4px 16px rgba(79,70,229,0.35)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.boxShadow = "0 2px 8px rgba(79,70,229,0.25)"; }}
          >
            Refresh
          </button>
          <SyncButton disabled title="Disabled — contact admin">
            Sync from SAP
          </SyncButton>
          <SyncButton disabled title="Disabled — contact admin">
            Validate GL Codes
          </SyncButton>
          <AddButton onClick={openAdd}>+ Add Category</AddButton>
        </div>
      </TopBar>

      {loading ? (
        <div style={{ background: "white", borderRadius: 12, border: "1px solid #e8ecf1", overflow: "hidden", boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}>
          <TableSkeleton columns={5} rows={10} />
        </div>
      ) : categories.length === 0 ? (
        <div style={{
          textAlign: "center", padding: "60px 20px", background: "white",
          borderRadius: 12, border: "1px solid #e8ecf1", color: "#94a3b8",
        }}>
          <div style={{ fontSize: 40, marginBottom: 12, opacity: 0.25 }}>&#128203;</div>
          <div style={{ fontSize: 15, fontWeight: 600, color: "#475569" }}>No categories found</div>
          <div style={{ fontSize: 13, marginTop: 4 }}>Try a different search or add a new category</div>
        </div>
      ) : (
        <>
          <TableWrapper ref={scrollRef}>
            <Table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>GL Code</th>
                  <th>Requires Bill</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((c) => (
                  <tr key={c.id}>
                    <td style={{ color: "#64748b", fontSize: 12 }}>{c.id}</td>
                    <td style={{ fontWeight: 500 }}>{c.name}</td>
                    <td>
                      {c.gl_code ? (
                        <code style={{ fontSize: 12, background: "#f1f5f9", padding: "2px 6px", borderRadius: 4, color: "#4f46e5" }}>
                          {c.gl_code}
                        </code>
                      ) : (
                        <span style={{ color: "#cbd5e1" }}>—</span>
                      )}
                    </td>
                    <td>
                      {c.requires_bill ? (
                        <span style={{ color: "#059669", fontWeight: 500, fontSize: 12 }}>Yes</span>
                      ) : (
                        <span style={{ color: "#94a3b8", fontSize: 12 }}>No</span>
                      )}
                    </td>
                    <td>
                      <span style={{
                        display: "inline-flex", alignItems: "center", gap: 5,
                        padding: "3px 10px", borderRadius: 20, fontSize: 11, fontWeight: 600,
                        background: c.is_active ? "#ecfdf5" : "#fef2f2",
                        color: c.is_active ? "#059669" : "#dc2626",
                      }}>
                        <StatusDot active={c.is_active} />
                        {c.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>
                      <ActionBtn onClick={() => openEdit(c)}>Edit</ActionBtn>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </TableWrapper>
          <TableScrollNav scrollRef={scrollRef} />
        </>
      )}

      {modal.open && (
        <Overlay onClick={closeModal}>
          <ModalBox onClick={(e) => e.stopPropagation()}>
            <ModalTitle>
              <h3>{modal.mode === "add" ? "Add Category" : "Edit Category"}</h3>
              <button onClick={closeModal}>&times;</button>
            </ModalTitle>

            <FormGroup>
              <label>Category Name *</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Enter category name"
              />
            </FormGroup>

            <FormGroup>
              <label>GL Code (SAP Account)</label>
              <input
                type="text"
                value={glSearch}
                onChange={(e) => {
                  setGlSearch(e.target.value);
                  if (!e.target.value) setForm({ ...form, gl_code: "" });
                }}
                placeholder="Search by code or name..."
              />
              {form.gl_code && (
                <div style={{ fontSize: 11, color: "#059669", marginTop: 4, fontWeight: 600 }}>
                  Selected: {form.gl_code}
                  {glAccounts.find(a => a.code === form.gl_code)?.name
                    ? ` — ${glAccounts.find(a => a.code === form.gl_code).name}`
                    : ""}
                </div>
              )}
              {glSearch.length >= 2 && (
                <div style={{
                  maxHeight: 150, overflowY: "auto", border: "1px solid #e2e8f0",
                  borderRadius: 8, marginTop: 6, fontSize: 12, background: "white",
                }}>
                  {glLoading ? (
                    <div style={{ padding: 10, textAlign: "center", color: "#94a3b8" }}>Loading...</div>
                  ) : glAccounts.length === 0 ? (
                    <div style={{ padding: 10, textAlign: "center", color: "#94a3b8" }}>No accounts found</div>
                  ) : (
                    glAccounts.map((acc) => (
                      <div
                        key={acc.code}
                        onClick={() => {
                          setForm({ ...form, gl_code: acc.code });
                          setGlSearch(acc.code);
                        }}
                        style={{
                          padding: "8px 12px", cursor: "pointer",
                          background: form.gl_code === acc.code ? "#eef2ff" : "transparent",
                          borderBottom: "1px solid #f1f5f9",
                          transition: "background 0.1s",
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.background = "#f8fafc"; }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = form.gl_code === acc.code ? "#eef2ff" : "transparent"; }}
                      >
                        <strong style={{ color: "#4f46e5" }}>{acc.code}</strong>
                        <span style={{ color: "#64748b" }}> — {acc.name}</span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </FormGroup>

            <CheckboxGroup>
              <input
                type="checkbox"
                id="requires_bill"
                checked={form.requires_bill}
                onChange={(e) => setForm({ ...form, requires_bill: e.target.checked })}
              />
              <label htmlFor="requires_bill">Requires Bill</label>
            </CheckboxGroup>

            <ModalActions>
              <CancelBtn onClick={closeModal}>Cancel</CancelBtn>
              <SaveBtn onClick={handleSave} disabled={saving}>
                {saving ? "Saving..." : modal.mode === "add" ? "Add Category" : "Save Changes"}
              </SaveBtn>
            </ModalActions>
          </ModalBox>
        </Overlay>
      )}
    </Container>
      </div>
      <Footer theme={theme} isPinned={isPinned} />
    </ThemeProvider>
  );
};

export default Categories;
