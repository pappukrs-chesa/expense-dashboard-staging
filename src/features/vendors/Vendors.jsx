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
} from "./Vendors.styles";
import TableScrollNav from "../../shared/components/TableScrollNav/TableScrollNav";

const emptyForm = { vendor_name: "", card_code: "", category: "" };

const Vendors = () => {
  const { theme } = useTheme();
  const { isPinned } = useContext(SidebarContext);
  const [vendors, setVendors] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState({ open: false, mode: "add", data: null });
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const scrollRef = useRef(null);

  // SAP vendor search states
  const [createNewCode, setCreateNewCode] = useState(false);
  const [sapVendors, setSapVendors] = useState([]);
  const [sapSearch, setSapSearch] = useState("");
  const [sapLoading, setSapLoading] = useState(false);

  const fetchVendors = useCallback(async () => {
    try {
      setLoading(true);
      const params = { limit: 200 };
      if (search.trim()) params.search = search.trim();
      const res = await api.get("/vendors", { params });
      setVendors(res.data?.data || []);
    } catch (err) {
      toast.error("Failed to load vendors");
    } finally {
      setLoading(false);
    }
  }, [search]);

  const fetchCategories = useCallback(async () => {
    try {
      const res = await api.get("/categories", { params: { is_active: 1, limit: 200 } });
      setCategories(res.data?.data || []);
    } catch (err) {
      console.error("Failed to load categories", err);
    }
  }, []);

  // Search SAP vendors
  const fetchSapVendors = useCallback(async (searchTerm) => {
    setSapLoading(true);
    try {
      const params = {};
      if (searchTerm) params.search = searchTerm;
      const res = await api.get("/production-expenses/sap-vendors", { params });
      setSapVendors(res.data?.data || []);
    } catch (err) {
      console.error("Failed to load SAP vendors", err);
    } finally {
      setSapLoading(false);
    }
  }, []);

  useEffect(() => { fetchCategories(); }, [fetchCategories]);

  useEffect(() => {
    const timer = setTimeout(() => fetchVendors(), 300);
    return () => clearTimeout(timer);
  }, [fetchVendors]);

  // Debounce SAP vendor search
  useEffect(() => {
    if (!modal.open || createNewCode) return;
    const timer = setTimeout(() => {
      if (sapSearch.length >= 2) fetchSapVendors(sapSearch);
      else if (sapSearch.length === 0) fetchSapVendors("");
    }, 400);
    return () => clearTimeout(timer);
  }, [sapSearch, modal.open, createNewCode, fetchSapVendors]);

  const openAdd = () => {
    setForm(emptyForm);
    setCreateNewCode(false);
    setSapSearch("");
    setSapVendors([]);
    setModal({ open: true, mode: "add", data: null });
  };

  const openEdit = (vendor) => {
    setForm({
      vendor_name: vendor.vendor_name || "",
      card_code: vendor.card_code || "",
      category: vendor.category || "",
    });
    setCreateNewCode(false);
    setSapSearch(vendor.card_code || "");
    setSapVendors([]);
    setModal({ open: true, mode: "edit", data: vendor });
  };

  const closeModal = () => {
    setModal({ open: false, mode: "add", data: null });
    setForm(emptyForm);
    setCreateNewCode(false);
    setSapSearch("");
  };

  const handleSave = async () => {
    if (!form.vendor_name.trim()) {
      toast.error("Vendor name is required");
      return;
    }

    setSaving(true);
    try {
      let cardCode = form.card_code;

      if (createNewCode) {
        const sapRes = await api.post("/production-expenses/sap-vendors", {
          cardName: form.vendor_name.trim(),
        });
        if (sapRes.data?.success) {
          cardCode = sapRes.data.data.cardCode;
          toast.success(`SAP vendor created — CardCode: ${cardCode}`);
        } else {
          toast.error(sapRes.data?.error || "Failed to create vendor in SAP");
          setSaving(false);
          return;
        }
      } else if (cardCode.trim()) {
        const valRes = await api.get(`/production-expenses/validate-card-code/${encodeURIComponent(cardCode.trim())}`);
        if (valRes.data?.success && !valRes.data.valid) {
          toast.error(`CardCode '${cardCode}' not found in SAP. Please select a valid code or create a new one.`);
          setSaving(false);
          return;
        }
      }

      const payload = { ...form, card_code: cardCode };

      if (modal.mode === "add") {
        await api.post("/vendors", payload);
        toast.success("Vendor created");
      } else {
        await api.patch(`/vendors/${modal.data.id}`, payload);
        toast.success("Vendor updated");
      }
      closeModal();
      fetchVendors();
    } catch (err) {
      const msg = err.response?.data?.error || err.response?.data?.message || "Failed to save vendor";
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleHardRefresh = async () => {
    try { await api.get("/cache/clear"); } catch (err) {
      console.warn("Cache clear failed:", err.message);
    }
    fetchVendors();
  };

  const activeCount = vendors.filter((v) => v.is_active).length;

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
            placeholder="Search vendors..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <span style={{ fontSize: 13, color: "#64748b", fontWeight: 500 }}>
            <strong style={{ color: "#0f172a" }}>{vendors.length}</strong> vendors
            {activeCount < vendors.length && (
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
          <AddButton onClick={openAdd}>+ Add Vendor</AddButton>
        </div>
      </TopBar>

      {loading ? (
        <div style={{ background: "white", borderRadius: 12, border: "1px solid #e8ecf1", overflow: "hidden", boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}>
          <TableSkeleton columns={5} rows={10} />
        </div>
      ) : vendors.length === 0 ? (
        <div style={{
          textAlign: "center", padding: "60px 20px", background: "white",
          borderRadius: 12, border: "1px solid #e8ecf1", color: "#94a3b8",
        }}>
          <div style={{ fontSize: 40, marginBottom: 12, opacity: 0.25 }}>&#128203;</div>
          <div style={{ fontSize: 15, fontWeight: 600, color: "#475569" }}>No vendors found</div>
          <div style={{ fontSize: 13, marginTop: 4 }}>Try a different search or add a new vendor</div>
        </div>
      ) : (
        <>
          <TableWrapper ref={scrollRef}>
            <Table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Vendor Name</th>
                  <th>SAP Card Code</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {vendors.map((v) => (
                  <tr key={v.id}>
                    <td style={{ color: "#64748b", fontSize: 12 }}>{v.id}</td>
                    <td style={{ fontWeight: 500 }}>{v.vendor_name}</td>
                    <td>
                      {v.card_code ? (
                        <code style={{ fontSize: 12, background: "#f1f5f9", padding: "2px 6px", borderRadius: 4, color: "#4f46e5" }}>
                          {v.card_code}
                        </code>
                      ) : (
                        <span style={{ color: "#cbd5e1" }}>—</span>
                      )}
                    </td>
                    <td>
                      {v.category ? (
                        <span style={{ fontSize: 12, padding: "2px 8px", background: "#f1f5f9", borderRadius: 4, color: "#475569" }}>
                          {v.category}
                        </span>
                      ) : (
                        <span style={{ color: "#cbd5e1" }}>—</span>
                      )}
                    </td>
                    <td>
                      <span style={{
                        display: "inline-flex", alignItems: "center", gap: 5,
                        padding: "3px 10px", borderRadius: 20, fontSize: 11, fontWeight: 600,
                        background: v.is_active ? "#ecfdf5" : "#fef2f2",
                        color: v.is_active ? "#059669" : "#dc2626",
                      }}>
                        <StatusDot active={v.is_active} />
                        {v.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>
                      <ActionBtn onClick={() => openEdit(v)}>Edit</ActionBtn>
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
              <h3>{modal.mode === "add" ? "Add Vendor" : "Edit Vendor"}</h3>
              <button onClick={closeModal}>&times;</button>
            </ModalTitle>

            <FormGroup>
              <label>Vendor Name *</label>
              <input
                type="text"
                value={form.vendor_name}
                onChange={(e) => setForm({ ...form, vendor_name: e.target.value })}
                placeholder="Enter vendor name"
              />
            </FormGroup>

            <CheckboxGroup>
              <input
                type="checkbox"
                id="create_new_code"
                checked={createNewCode}
                onChange={(e) => {
                  setCreateNewCode(e.target.checked);
                  if (e.target.checked) {
                    setForm({ ...form, card_code: "" });
                    setSapSearch("");
                    setSapVendors([]);
                  }
                }}
              />
              <label htmlFor="create_new_code">Create new SAP vendor code</label>
            </CheckboxGroup>

            {createNewCode ? (
              <div style={{
                fontSize: 12, color: "#059669", background: "#ecfdf5",
                border: "1px solid #a7f3d0", borderRadius: 8, padding: "10px 12px",
                marginBottom: 16,
              }}>
                A new CardCode will be auto-generated in SAP when you save.
              </div>
            ) : (
              <FormGroup>
                <label>SAP Card Code</label>
                <input
                  type="text"
                  value={sapSearch}
                  onChange={(e) => {
                    setSapSearch(e.target.value);
                    if (!e.target.value) setForm({ ...form, card_code: "" });
                  }}
                  placeholder="Search by code or name..."
                />
                {form.card_code && (
                  <div style={{ fontSize: 11, color: "#059669", marginTop: 4, fontWeight: 600 }}>
                    Selected: {form.card_code}
                    {sapVendors.find(v => v.cardCode === form.card_code)?.cardName
                      ? ` — ${sapVendors.find(v => v.cardCode === form.card_code).cardName}`
                      : ""}
                  </div>
                )}
                {sapSearch.length >= 2 && (
                  <div style={{
                    maxHeight: 150, overflowY: "auto", border: "1px solid #e2e8f0",
                    borderRadius: 8, marginTop: 6, fontSize: 12, background: "white",
                  }}>
                    {sapLoading ? (
                      <div style={{ padding: 10, textAlign: "center", color: "#94a3b8" }}>Loading...</div>
                    ) : sapVendors.length === 0 ? (
                      <div style={{ padding: 10, textAlign: "center", color: "#94a3b8" }}>No vendors found in SAP</div>
                    ) : (
                      sapVendors.map((sv) => (
                        <div
                          key={sv.cardCode}
                          onClick={() => {
                            setForm({ ...form, card_code: sv.cardCode });
                            setSapSearch(sv.cardCode);
                          }}
                          style={{
                            padding: "8px 12px", cursor: "pointer",
                            background: form.card_code === sv.cardCode ? "#eef2ff" : "transparent",
                            borderBottom: "1px solid #f1f5f9",
                            transition: "background 0.1s",
                          }}
                          onMouseEnter={(e) => { e.currentTarget.style.background = "#f8fafc"; }}
                          onMouseLeave={(e) => { e.currentTarget.style.background = form.card_code === sv.cardCode ? "#eef2ff" : "transparent"; }}
                        >
                          <strong style={{ color: "#4f46e5" }}>{sv.cardCode}</strong>
                          <span style={{ color: "#64748b" }}> — {sv.cardName}</span>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </FormGroup>
            )}

            <FormGroup>
              <label>Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                <option value="">Select a category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </select>
            </FormGroup>

            <ModalActions>
              <CancelBtn onClick={closeModal}>Cancel</CancelBtn>
              <SaveBtn onClick={handleSave} disabled={saving}>
                {saving ? "Saving..." : modal.mode === "add" ? "Add Vendor" : "Save Changes"}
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

export default Vendors;
