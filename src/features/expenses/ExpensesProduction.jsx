import React, { useContext, useEffect, useState } from "react";
import api from "../../config/axiosInstance";
import { apiConfig } from "../../config/apiConfig";
import { toast, Toaster } from "../../shared/utils/toastUtils";
import { ThemeProvider } from "styled-components";
import { useTheme } from "../../shared/context/ThemeContext";
import { SidebarContext } from "../../shared/context/SidebarContext";
import { useAuth } from "../auth/AuthContext";

import Sidebar from "../../shared/layout/Sidebar/Sidebar";
import Header from "../../shared/layout/Header/Header";
import Footer from "../../shared/layout/Footer/Footer";

import { ActivityContainer } from "./ExpensesProduction.styles";
import ExpenseFilters from "./components/ExpenseFilters";
import ExpenseTable from "./components/ExpenseTable";
import BillModal from "./components/BillModal";
import PaymentModal from "./components/PaymentModal";
import ExpenseExportModal from "./components/ExpenseExportModal";
import { buildBillFileObjects } from "./utils/expenseUtils";
import TableSkeleton from "../../shared/components/TableSkeleton/TableSkeleton";
import InvoicePreviewModal from "./components/InvoicePreviewModal";
import POPreviewModal from "./components/POPreviewModal";
import Pagination from "../../shared/components/Pagination/Pagination";

const DB_TYPE = apiConfig.chesaIncDatabase;

const ExpensesProduction = () => {
  const { theme } = useTheme();
  const { isPinned } = useContext(SidebarContext);
  const { user } = useAuth();
  const [data, setData] = useState([]);
  const [approvingIds, setApprovingIds] = useState(new Set());
  const [processingIds, setProcessingIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const itemsPerPage = 15;
  const [filters, setFilters] = useState({
    status: "",
    category: "",
  });
  const [billModal, setBillModal] = useState({
    visible: false,
    files: [],
    currentFileIndex: 0,
    claim: null,
  });
  const [paymentModal, setPaymentModal] = useState({
    visible: false,
    expense: null,
    loading: false,
  });
  const [bankAccounts, setBankAccounts] = useState([]);
  const [poPreview, setPOPreview] = useState({
    visible: false,
    preview: null,
    loading: false,
    expenseId: null,
  });
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [invoicePreview, setInvoicePreview] = useState({
    visible: false,
    preview: null,
    loading: false,
    expenseId: null,
  });

  // ── Fetch expenses ──
  const fetchData = async (page = currentPage) => {
    setLoading(true);
    setError(null);
    try {
      const queryParams = new URLSearchParams();
      if (filters.status) queryParams.append("status", filters.status);
      if (filters.category) queryParams.append("category", filters.category);
      queryParams.append("limit", itemsPerPage);
      queryParams.append("offset", (page - 1) * itemsPerPage);

      const response = await api.get(
        `${apiConfig.endpoints.getProductionExpenses}?${queryParams}`
      );
      if (response.data && response.data.success) {
        setData(response.data.data);
        setTotalCount(response.data.totalCount ?? response.data.data.length);
      } else {
        setError("No data found");
        setData([]);
        setTotalCount(0);
      }
    } catch (err) {
      setError("Failed to fetch data");
      setData([]);
      setTotalCount(0);
    } finally {
      setLoading(false);
    }
  };

  // ── Fetch bank accounts ──
  const fetchBankAccounts = async () => {
    try {
      const response = await api.get(
        `${apiConfig.endpoints.getBankAccounts}?dbType=${DB_TYPE}`
      );
      if (response.data?.success) {
        setBankAccounts(response.data.data || []);
      }
    } catch (err) {
      console.error("Failed to fetch bank accounts:", err);
      toast.error("Failed to load bank accounts. Payment may not work.");
    }
  };

  useEffect(() => {
    fetchData(currentPage);
    fetchBankAccounts();
  }, [filters, currentPage]);

  // ── Approve ──
  const handleApprove = async (record) => {
    setApprovingIds((prev) => new Set(prev).add(record.id));
    try {
      const response = await api.post(apiConfig.endpoints.approveTadaProduction, {
        id: record.id,
        approved_by_name: user || "Unknown User",
      });

      if (response.data?.success) {
        toast.success(`Expense #${record.id} approved successfully`);
        fetchData();
      } else {
        toast.error(response.data?.error || "Approval failed");
      }
    } catch (err) {
      const msg = err.response?.data?.error || err.response?.data?.message || "Approval failed";
      toast.error(msg);
    } finally {
      setApprovingIds((prev) => {
        const next = new Set(prev);
        next.delete(record.id);
        return next;
      });
    }
  };

  // ── Create Service PO (step 1: show preview modal) ──
  const handleCreatePO = async (record) => {
    setProcessingIds((prev) => new Set(prev).add(record.id));
    try {
      const response = await api.get(
        `${apiConfig.endpoints.previewProductionPO}/${record.id}`
      );

      if (response.data?.success) {
        setPOPreview({
          visible: true,
          preview: response.data.data,
          loading: false,
          expenseId: record.id,
        });
      } else {
        toast.error(response.data?.error || "Failed to load PO preview");
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.error || "Failed to load PO preview";
      toast.error(msg);
    } finally {
      setProcessingIds((prev) => {
        const next = new Set(prev);
        next.delete(record.id);
        return next;
      });
    }
  };

  // ── Create Service PO (step 2: confirmed by user) ──
  const handleConfirmCreatePO = async () => {
    const expenseId = poPreview.expenseId;
    setPOPreview((prev) => ({ ...prev, loading: true }));
    try {
      const response = await api.post(apiConfig.endpoints.createServicePO, {
        expenseId,
        dbType: DB_TYPE,
      });

      if (response.data?.success) {
        const { poDocEntry, poDocNum } = response.data.data;
        if (response.data.warning) {
          toast.error(response.data.warning, { duration: 30000 });
        } else {
          toast.success(
            `Service PO created - DocEntry: ${poDocEntry}, DocNum: ${poDocNum}`
          );
        }
        setPOPreview({ visible: false, preview: null, loading: false, expenseId: null });
        fetchData();
      } else {
        toast.error(response.data?.error || "PO creation failed");
        setPOPreview((prev) => ({ ...prev, loading: false }));
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.error || "PO creation failed";
      toast.error(msg);
      setPOPreview((prev) => ({ ...prev, loading: false }));
    }
  };

  // ── Post Invoice to SAP (step 1: show preview modal) ──
  const handlePostInvoice = async (record) => {
    setProcessingIds((prev) => new Set(prev).add(record.id));
    try {
      const response = await api.get(
        `${apiConfig.endpoints.getProductionExpenses}/preview-invoice/${record.id}`
      );

      if (response.data?.success) {
        setInvoicePreview({
          visible: true,
          preview: response.data.data,
          loading: false,
          expenseId: record.id,
        });
      } else {
        toast.error(response.data?.error || "Failed to load preview");
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.error || "Failed to load invoice preview";
      toast.error(msg);
    } finally {
      setProcessingIds((prev) => {
        const next = new Set(prev);
        next.delete(record.id);
        return next;
      });
    }
  };

  // ── Post Invoice to SAP (step 2: confirmed by user) ──
  const handleConfirmPostInvoice = async (overrides = {}) => {
    const expenseId = invoicePreview.expenseId;
    setInvoicePreview((prev) => ({ ...prev, loading: true }));
    try {
      const response = await api.post(apiConfig.endpoints.postProductionInvoice, {
        expenseId,
        dbType: DB_TYPE,
        ...(overrides.docDate && { docDate: overrides.docDate }),
      });

      if (response.data?.success) {
        const { sapDocEntry, sapDocNum } = response.data.data;
        if (response.data.warning) {
          toast.error(response.data.warning, { duration: 30000 });
        } else {
          toast.success(
            `Invoice created - DocEntry: ${sapDocEntry}, DocNum: ${sapDocNum}`
          );
        }
        setInvoicePreview({ visible: false, preview: null, loading: false, expenseId: null });
        fetchData();
      } else {
        toast.error(response.data?.error || "Invoice creation failed");
        setInvoicePreview((prev) => ({ ...prev, loading: false }));
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.error || "Invoice creation failed";
      toast.error(msg);
      setInvoicePreview((prev) => ({ ...prev, loading: false }));
    }
  };

  // ── Open Payment Modal ──
  const handleMakePayment = (record) => {
    setPaymentModal({
      visible: true,
      expense: record,
      loading: false,
    });
  };

  // ── Submit Payment ──
  const handlePaymentSubmit = async ({ expenseId, bankAccount, utrNumber, bplId, docDate }) => {
    setPaymentModal((prev) => ({ ...prev, loading: true }));
    try {
      const response = await api.post(apiConfig.endpoints.postProductionPayment, {
        expenseId,
        bankAccount,
        utrNumber,
        bplId,
        dbType: DB_TYPE,
        ...(docDate && { docDate }),
      });

      if (response.data?.success) {
        const { paymentDocEntry } = response.data.data;
        if (response.data.warning) {
          toast.error(response.data.warning, { duration: 30000 });
        } else {
          toast.success(`Payment successful - DocEntry: ${paymentDocEntry}`);
        }
        setPaymentModal({ visible: false, expense: null, loading: false });
        setFilters((prev) => ({ ...prev, status: "paid" }));
      } else {
        toast.error(response.data?.error || "Payment failed");
        setPaymentModal((prev) => ({ ...prev, loading: false }));
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.error || "Payment failed";
      toast.error(msg);
      setPaymentModal((prev) => ({ ...prev, loading: false }));
    }
  };

  // ── View Bill ──
  const handleViewBill = async (record) => {
    try {
      const response = await api.get(
        `${apiConfig.endpoints.getProductionExpenses}/${record.id}`
      );

      if (response.data.success) {
        const fileObjects = buildBillFileObjects(response.data.data);

        if (fileObjects.length === 0) {
          toast.warning("No bills attached to this record");
          return;
        }

        const detail = response.data.data;
        setBillModal({
          visible: true,
          files: fileObjects,
          currentFileIndex: 0,
          claim: {
            id: detail.id,
            category: detail.category,
            vendor: detail.vendor,
            amount: detail.amount,
            bill_date: detail.bill_date,
            bill_description: detail.bill_description,
            status: detail.status,
            remarks: detail.remarks,
          },
        });
      } else {
        toast.error("Failed to load bill details");
      }
    } catch (error) {
      console.error("Error fetching bill details:", error);
      toast.error("Failed to load bill details");
    }
  };

  // Clear finance cache then re-fetch fresh data
  const handleHardRefresh = async () => {
    try {
      await api.get("/cache/clear");
    } catch (err) {
      console.warn("Cache clear failed, fetching anyway:", err.message);
    }
    setCurrentPage(1);
    fetchData(1);
  };

  const handleFilterChange = (key, value) => {
    setCurrentPage(1);
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleCloseBillModal = () => {
    setBillModal((prev) => ({ ...prev, visible: false }));
  };

  const handleClosePaymentModal = () => {
    setPaymentModal({ visible: false, expense: null, loading: false });
  };

  return (
    <ThemeProvider theme={theme}>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 60000,
        }}
      />
      <Header />
      <Sidebar />
      <div
        style={{
          minHeight: "100vh",
          padding: "76px 24px 20px",
          marginLeft: isPinned ? "210px" : "48px",
          width: isPinned ? "calc(100% - 210px)" : "calc(100% - 48px)",
          transition: "margin-left 0.25s cubic-bezier(0.4, 0, 0.2, 1), width 0.25s cubic-bezier(0.4, 0, 0.2, 1)",
          background: "linear-gradient(180deg, #f0f2f8 0%, #f8f9fb 100%)",
        }}
      >
          <ActivityContainer>
            <ExpenseFilters
              filters={filters}
              onFilterChange={handleFilterChange}
              onRefresh={handleHardRefresh}
              onExport={() => setExportModalOpen(true)}
              dataCount={totalCount}
            />

            {loading ? (
              <div style={{ background: "white", borderRadius: 12, border: "1px solid #e8ecf1", overflow: "hidden", boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}>
                <TableSkeleton columns={10} rows={8} />
              </div>
            ) : error ? (
              <div style={{
                textAlign: "center", padding: "60px 20px", background: "white",
                borderRadius: 12, border: "1px solid #e8ecf1", color: "#94a3b8",
              }}>
                <div style={{ fontSize: 40, marginBottom: 12, opacity: 0.25 }}>&#128203;</div>
                <div style={{ fontSize: 15, fontWeight: 600, color: "#475569" }}>Failed to load data</div>
                <div style={{ fontSize: 13, marginTop: 4 }}>{error}</div>
              </div>
            ) : (
              <ExpenseTable
                data={data}
                approvingIds={approvingIds}
                processingIds={processingIds}
                onViewBill={handleViewBill}
                onApprove={handleApprove}
                onCreatePO={handleCreatePO}
                onPostInvoice={handlePostInvoice}
                onMakePayment={handleMakePayment}
              />
            )}
          </ActivityContainer>

          {!loading && !error && totalCount > itemsPerPage && (
            <div style={{ display: "flex", justifyContent: "center", padding: "16px 0" }}>
              <Pagination
                currentPage={currentPage}
                totalPages={Math.ceil(totalCount / itemsPerPage)}
                setCurrentPage={setCurrentPage}
              />
            </div>
          )}
      </div>
      <Footer theme={theme} isPinned={isPinned} />

      <BillModal billModal={billModal} onClose={handleCloseBillModal} />

      <PaymentModal
        visible={paymentModal.visible}
        expense={paymentModal.expense}
        bankAccounts={bankAccounts}
        loading={paymentModal.loading}
        onClose={handleClosePaymentModal}
        onSubmit={handlePaymentSubmit}
      />

      <POPreviewModal
        visible={poPreview.visible}
        preview={poPreview.preview}
        loading={poPreview.loading}
        onClose={() => setPOPreview({ visible: false, preview: null, loading: false, expenseId: null })}
        onConfirm={handleConfirmCreatePO}
      />

      <InvoicePreviewModal
        visible={invoicePreview.visible}
        preview={invoicePreview.preview}
        loading={invoicePreview.loading}
        onClose={() => setInvoicePreview({ visible: false, preview: null, loading: false, expenseId: null })}
        onConfirm={(overrides) => handleConfirmPostInvoice(overrides)}
      />

      <ExpenseExportModal
        open={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        allData={data}
      />
    </ThemeProvider>
  );
};

export default ExpensesProduction;
