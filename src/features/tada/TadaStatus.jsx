import React, { useState, useEffect, useContext } from "react";
import { toast, Toaster } from "../../shared/utils/toastUtils";
import { ThemeProvider } from "styled-components";
import { SidebarContext } from "../../shared/context/SidebarContext";
import { useAuth } from "../auth/AuthContext";
// Container removed — using plain div wrapper for cleaner layout
import Header from "../../shared/layout/Header/Header";
import Sidebar from "../../shared/layout/Sidebar/Sidebar";
import { useTheme } from "../../shared/context/ThemeContext";
import { SearchContext } from "../../shared/context/SearchContext";
import Pagination from "../../shared/components/Pagination/Pagination";
import api from "../../config/axiosInstance";
import "semantic-ui-css/semantic.min.css";
import { apiConfig } from "../../config/apiConfig";
import { sanitizeForSAP, sanitizeMemo, sanitizeLineMemo, buildLineMemo, buildJournalMemo, SAP_LIMITS } from "../../utils/sapTextSanitizer";

// Styled Components
import { ActivityContainer } from "./TadaStatus.styles";

// Sub-components
import TadaToolbar from "./components/TadaToolbar";
import TadaTable from "./components/TadaTable";
import MediaFilesModal from "./components/MediaFilesModal";
import UtrModal from "./components/UtrModal";
import BulkOperationModal from "./components/BulkOperationModal";
import BulkPaymentModal from "./components/BulkPaymentModal";
import ExcelPastePaymentModal from "./components/ExcelPastePaymentModal";
import ApprovalBankModal from "./components/ApprovalBankModal";
import JournalPreviewModal from "./components/JournalPreviewModal";
import JournalReceiptModal from "./components/JournalReceiptModal";
import PaymentPreviewModal from "./components/PaymentPreviewModal";
import PaymentReceiptModal from "./components/PaymentReceiptModal";
import RejectModal from "./components/RejectModal";
import TadaExportModal from "./components/TadaExportModal";
import TableSkeleton from "../../shared/components/TableSkeleton/TableSkeleton";

// Utilities
import {
  normalizeTadaData,
  normalizeApprovedTadaData,
  exportToExcel as exportToExcelUtil,
  getBankGLCode,
} from "./utils/tadaUtils";

const TadaStatus = ({ embedded = false }) => {
  const { theme } = useTheme();
  const { isPinned } = useContext(SidebarContext);
  const { user } = useAuth();
  const approverName =
    user?.name || user?.username || user?.email || user || "Approver";
  const [sortConfig, setSortConfig] = useState({ key: null, direction: null });
  const [serviceCalls, setServiceCalls] = useState([]);
  const [selectedCall, setSelectedCall] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;
  const [filteredByDate, setFilteredByDate] = useState(false);
  const [dateRange, setDateRange] = useState([null, null]);
  const { searchTerm: globalSearchTerm } = useContext(SearchContext);
  const [localSearchTerm, setLocalSearchTerm] = useState("");
  const searchTerm = localSearchTerm || globalSearchTerm;
  const [selectedRowIds, setSelectedRowIds] = useState([]);
  const [approvingIds, setApprovingIds] = useState(new Set());
  const [rejectingIds, setRejectingIds] = useState(new Set());
  const [viewApprovedOnly, setViewApprovedOnly] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");
  const [paymentStatus, setPaymentStatus] = useState("Unpaid");
  const [approved, setApproved] = useState(false);
  const [utrModalOpen, setUtrModalOpen] = useState(false);
  const [utrInput, setUtrInput] = useState("");
  const [selectedBank, setSelectedBank] = useState("");
  const [pendingPaymentTada, setPendingPaymentTada] = useState(null);
  const [bankAccounts, setBankAccounts] = useState([]);
  const [loadingBanks, setLoadingBanks] = useState(false);
  const [bulkOperationModalOpen, setBulkOperationModalOpen] = useState(false);
  const [bulkUtrInput, setBulkUtrInput] = useState("");
  const [bulkSelectedBank, setBulkSelectedBank] = useState("");
  const [approvalBankModalOpen, setApprovalBankModalOpen] = useState(false);
  const [approvalSelectedBank, setApprovalSelectedBank] = useState("");
  const [pendingApprovalTada, setPendingApprovalTada] = useState(null);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [pendingRejectTada, setPendingRejectTada] = useState(null);
  const [pendingMultiApprovalRecords, setPendingMultiApprovalRecords] = useState([]);
  const [bulkPaymentModalOpen, setBulkPaymentModalOpen] = useState(false);
  const [excelPasteModalOpen, setExcelPasteModalOpen] = useState(false);
  const [bulkJournalModalOpen, setBulkJournalModalOpen] = useState(false);
  const [bulkPaymentUtrInput, setBulkPaymentUtrInput] = useState("");
  const [bulkPaymentSelectedBank, setBulkPaymentSelectedBank] = useState("");

  // Journal Preview & Receipt state
  const [journalPreviewOpen, setJournalPreviewOpen] = useState(false);
  const [journalPreviewData, setJournalPreviewData] = useState(null);
  const [journalPreviewLoading, setJournalPreviewLoading] = useState(false);
  const [journalPreviewMode, setJournalPreviewMode] = useState("single");
  const [journalReceiptOpen, setJournalReceiptOpen] = useState(false);
  const [journalReceiptData, setJournalReceiptData] = useState(null);
  const [journalReceiptMode, setJournalReceiptMode] = useState("single");

  // Payment Preview & Receipt state
  const [paymentPreviewOpen, setPaymentPreviewOpen] = useState(false);
  const [paymentPreviewData, setPaymentPreviewData] = useState(null);
  const [paymentPreviewMode, setPaymentPreviewMode] = useState("single");
  const [paymentReceiptOpen, setPaymentReceiptOpen] = useState(false);
  const [paymentReceiptData, setPaymentReceiptData] = useState(null);
  const [paymentReceiptMode, setPaymentReceiptMode] = useState("single");
  const [exportModalOpen, setExportModalOpen] = useState(false);

  useEffect(() => {
    fetchApprovedTadaClaims(); // Load only manager-approved TADA claims on initial load
  }, []);

  const fetchServiceCalls = async () => {
    setLoading(true);

    try {
      api.get(`/cache/clear`).catch(() => { });

      const apiUrl = apiConfig.endpoints.getTadaClaims;
      console.log("Fetching from API:", apiUrl);

      const response = await api.get(apiUrl);

      if (Array.isArray(response.data)) {
        const normalizedData = response.data.map((item) => normalizeTadaData(item));
        console.log("Normalized Data (first item):", {
          photourl: normalizedData[0]?.photourl,
          billFile: normalizedData[0]?.billFile,
          id: normalizedData[0]?.id,
          approved_by: normalizedData[0]?.approved_by,
          manager_name: normalizedData[0]?.manager_name,
          claim_status: normalizedData[0]?.claim_status,
          sap_doc_number: normalizedData[0]?.sap_doc_number,
          approval_date: normalizedData[0]?.approval_date,
        });
        console.log(
          "All approved_by and manager values:",
          normalizedData.map((item) => ({
            id: item.id,
            approved_by: item.approved_by,
            manager_name: item.manager_name,
            claim_status: item.claim_status,
          })),
        );

        console.log(
          "FETCH COMPLETE - ClaimStatus from backend:",
          normalizedData.map((item) => ({
            id: item.id,
            claim_status: item.claim_status,
          })),
        );

        setServiceCalls(normalizedData);
      } else {
        setServiceCalls([]);
      }

      setCurrentPage(1);
    } catch (error) {
      console.error("Error fetching service calls:", error);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Fetch only manager-approved TADA claims
   * Used for expense dashboard showing only approved claims
   */
  const fetchApprovedTadaClaims = async () => {
    setLoading(true);

    try {
      api.get(`/cache/clear`).catch(() => { });

      const response = await api.get(
        apiConfig.endpoints.getApprovedTadaClaims,
      );

      if (Array.isArray(response.data)) {
        const normalizedData = response.data.map((item) => normalizeApprovedTadaData(item));

        // ADD THIS LOGGING
        console.log("Normalized Data - Sample Claims:");
        console.table(normalizedData.slice(0, 5).map(c => ({
          ID: c.id,
          Technician: c.technician_name,
          PaymentStatus: c.payment_status,
          ClaimStatus: c.claim_status,
          GLCode: c.gl_code,
          BankGLCode: c.bank_gl_code,
          Amount: c.value
        })));

        // Debug: Log raw BankGLCode fields from first 3 items
        console.log("Raw BankGLCode from backend (first 3):", response.data.slice(0, 3).map(item => ({
          id: item.TadaID || item.id,
          BankGLCode: item.BankGLCode,
          bank_gl_code: item.bank_gl_code,
          bankGLCode: item.bankGLCode,
          bankglcode: item.bankglcode,
          Bank_GL_Code: item.Bank_GL_Code,
        })));

        setServiceCalls(normalizedData);
      } else {
        setServiceCalls([]);
      }

      setCurrentPage(1);
    } catch (error) {
      console.error("Error fetching approved TADA claims:", error);
      toast.error("Failed to fetch approved TADA claims");
    } finally {
      setLoading(false);
    }
  };

  const openModal = (call) => {
    setSelectedCall(call);
    setIsModalOpen(true);
  };
  const handleClear = (index) => {
    console.log(index);
    deleteTada(index);
  };

  // Fetch bank accounts from backend
  const fetchBankAccounts = async ({ journal } = {}) => {
    setLoadingBanks(true);
    try {
      const params = { dbType: apiConfig.database };
      if (journal) {
        params.journal = "journal";
      }
      const response = await api.get(
        apiConfig.endpoints.getBankAccounts,
        {
          timeout: 15000,
          params,
        }
      );

      if (response.data.success) {
        const banksData = response.data.data || [];
        setBankAccounts(banksData);
        console.log(`Fetched ${response.data.count} bank accounts from SAP`);
      } else {
        console.warn('Failed to fetch bank accounts:', response.data.message);
        toast.error('Failed to load bank accounts');
      }
    } catch (error) {
      console.error('Error fetching bank accounts:', error);
      toast.error('Unable to load bank accounts');
    } finally {
      setLoadingBanks(false);
    }
  };

  const handlePaymentStatusChange = async (tada, newStatus) => {
    // Only allow changing TO paid, not back to unpaid
    if (newStatus === 'paid') {
      console.log("Opening UTR modal for TADA:", {
        id: tada.id,
        bank_gl_code: tada.bank_gl_code,
        gl_code: tada.gl_code,
        technician_name: tada.technician_name,
      });
      setPendingPaymentTada(tada);
      setUtrInput("");
      setSelectedBank("");
      setUtrModalOpen(true);

      // Always fetch all banks for payment (not journal-filtered)
      await fetchBankAccounts();

      // Default to ICICI Bank (31207) for payment if available
      setBankAccounts((prev) => {
        const defaultBank = prev.find(b => b.code === '31207' || b.value === '31207');
        if (defaultBank) {
          setSelectedBank(defaultBank.code || defaultBank.value);
        }
        return prev;
      });
      return;
    }

    // Prevent changing back to unpaid after approved
    if (newStatus === 'unpaid' && tada.approval_journal_created) {
      toast.error('Cannot revert payment status. Please contact administrator.');
      return;
    }

    // For non-paid status changes, update directly
    setServiceCalls((prev) =>
      prev.map((item) =>
        item.id === tada.id
          ? { ...item, payment_status: newStatus }
          : item
      )
    );

    try {
      await api.patch(
        apiConfig.endpoints.updatePaymentStatus,
        {
          tadaId: tada.id,
          paymentStatus: newStatus,
          claim_status: newStatus === 'paid' ? 'paid' : undefined
        }
      );

      toast.success(`Payment status updated to ${newStatus}`);
    } catch (error) {
      console.error('Error updating payment status:', error);
      toast.error('Failed to update payment status');

      // Revert status change
      setServiceCalls((prev) =>
        prev.map((item) =>
          item.id === tada.id
            ? { ...item, payment_status: tada.payment_status }
            : item
        )
      );
    }
  };

  // Handle UTR modal submission — build preview instead of posting directly
  const handleUtrSubmit = async (utrNumber) => {
    if (!utrNumber || utrNumber.trim() === "") {
      toast.error('Please enter a UTR number');
      return;
    }

    if (!selectedBank || selectedBank === "") {
      toast.error('Please select a bank');
      return;
    }

    const tada = pendingPaymentTada;

    // Validate GL Code
    if (!tada.gl_code || tada.gl_code === '-') {
      toast.error('GL Code is required to create payment');
      setServiceCalls((prev) =>
        prev.map((item) =>
          item.id === tada.id ? { ...item, payment_status: 'unpaid' } : item
        )
      );
      return;
    }

    const parsedAmount = parseFloat(tada.total_amount || tada.value);
    if (!parsedAmount || parsedAmount <= 0) {
      toast.error('Invalid amount for payment');
      setServiceCalls((prev) =>
        prev.map((item) =>
          item.id === tada.id ? { ...item, payment_status: 'unpaid' } : item
        )
      );
      return;
    }

    const today = new Date().toISOString().split('T')[0];
    const selectedBankAccount = bankAccounts.find(b => b.code === selectedBank || b.value === selectedBank);
    const bankAccountCode = selectedBankAccount?.code || selectedBankAccount?.value || selectedBank;
    const bankName = selectedBankAccount?.name || selectedBankAccount?.label || `Account ${selectedBank}`;
    const bankGLCode = getBankGLCode(bankAccountCode, bankName);

    if (bankGLCode === '-') {
      toast.error('Unknown bank account selected');
      setServiceCalls((prev) =>
        prev.map((item) =>
          item.id === tada.id ? { ...item, payment_status: 'unpaid' } : item
        )
      );
      return;
    }

    // Build the payload that will be sent to SAP later
    const paymentPayload = {
      database: apiConfig.database,
      glCode: bankGLCode,
      accountName: tada.technician_name,
      amount: parsedAmount,
      utrNumber: utrNumber,
      remarks: utrNumber,
      docRemarks: `ServiceCallID: ${tada.service_id || tada.service_call_id || tada.serviceCallId || tada.id} | Amount: ₹${parsedAmount.toFixed(2)}`,
      cardCode: '73606',
      docDate: today,
      dueDate: today,
      docCurrency: 'INR',
      tadaId: tada.id,
      technicianName: tada.technician_name,
      service_call_id: tada.service_id || tada.service_call_id || tada.serviceCallId || tada.id,
      bankAccount: bankAccountCode,
      bankName: bankName,
      bplId: selectedBankAccount?.bplId || null,
    };

    // Close UTR modal, open payment preview
    setUtrModalOpen(false);
    setPaymentPreviewMode("single");
    setPaymentPreviewData({
      utrNumber,
      bankGLCode,
      bankName,
      database: apiConfig.database,
      technicianName: tada.technician_name,
      technicianGLCode: tada.gl_code,
      amount: parsedAmount,
      serviceCallId: tada.service_id || tada.service_call_id || tada.serviceCallId || tada.id,
      date: today,
      remarks: `UTR: ${utrNumber} | ${tada.technician_name || ""}${tada.remarks ? " | " + tada.remarks : ""}`,
      _paymentPayload: paymentPayload,
      _tada: tada,
      _bankAccountCode: bankAccountCode,
    });
    setPaymentPreviewOpen(true);
  };

  // Execute single payment after preview confirmation
  const executePayment = async (overrides = {}) => {
    const { _paymentPayload: paymentPayload, _tada: tada, _bankAccountCode: bankAccountCode } = paymentPreviewData;

    // Apply date overrides from the editable preview
    if (overrides.docDate) paymentPayload.docDate = overrides.docDate;
    if (overrides.dueDate) paymentPayload.dueDate = overrides.dueDate;
    if (overrides.remarks) paymentPayload.remarks = overrides.remarks;

    setPaymentPreviewOpen(false);

    const loadingToast = toast.loading('Creating outgoing payment in SAP...');

    try {
      console.log('Creating SAP Vendor Payment:', paymentPayload);

      const paymentResponse = await api.post(
        apiConfig.endpoints.submitVendorPayment,
        paymentPayload,
        { timeout: 30000, params: { dbType: apiConfig.database } }
      );

      toast.dismiss(loadingToast);

      if (paymentResponse.data.success) {
        const { paymentId, docEntry, docNum, technicianGLCode: respTechGL } = paymentResponse.data.data;

        // Update payment status in backend
        await api.patch(
          apiConfig.endpoints.updatePaymentStatus,
          {
            tadaId: tada.id,
            paymentStatus: 'paid',
            paymentJournalEntry: docEntry,
            paymentId: paymentId,
            utrNumber: paymentPayload.utrNumber,
            bankAccount: bankAccountCode,
            claim_status: 'paid'
          }
        );

        // Update local state
        setServiceCalls((prev) =>
          prev.map((item) =>
            item.id === tada.id
              ? {
                ...item,
                payment_status: 'paid',
                claim_status: 'paid',
                payment_journal_entry: docEntry,
                sap_doc_num: docNum,
                utr_number: paymentPayload.utrNumber,
                bank_account: bankAccountCode
              }
              : item
          )
        );

        // Show receipt modal
        setPaymentReceiptMode("single");
        setPaymentReceiptData({
          docEntry,
          docNum,
          utrNumber: paymentPayload.utrNumber,
          bankName: paymentPayload.bankName,
          bankGLCode: paymentPayload.glCode,
          database: apiConfig.database,
          technicianName: tada.technician_name,
          technicianGLCode: respTechGL || tada.gl_code,
          amount: paymentPayload.amount,
          timestamp: new Date().toISOString(),
        });
        setPaymentReceiptOpen(true);

        // Refresh data
        setTimeout(() => fetchApprovedTadaClaims(), 1000);
      }
    } catch (error) {
      console.error('Error creating vendor payment:', error);
      toast.dismiss(loadingToast);

      const errorMsg = error.response?.data?.message || error.message || 'Failed to create payment';
      toast.error(`Payment Failed: ${errorMsg}`, { duration: 6000 });

      // Revert status change on error
      setServiceCalls((prev) =>
        prev.map((item) =>
          item.id === tada.id ? { ...item, payment_status: 'unpaid' } : item
        )
      );
    }

    setPaymentPreviewData(null);
  };

  const handleUtrCancel = () => {
    setUtrModalOpen(false);

    // Revert payment_status to unpaid if modal is cancelled without submitting
    if (pendingPaymentTada) {
      setServiceCalls((prev) =>
        prev.map((item) =>
          item.id === pendingPaymentTada.id
            ? { ...item, payment_status: 'unpaid' }
            : item
        )
      );
    }

    setPendingPaymentTada(null);
    setUtrInput("");
    setSelectedBank("");
  };

  const handleApprove = async (tada) => {
    // Check if already approved
    if (tada.approval_journal_created) {
      toast.error("Approval journal already created");
      return;
    }

    if (!tada) {
      toast.error("Invalid record");
      return;
    }

    // Open bank selection modal instead of directly approving
    setPendingApprovalTada(tada);
    setApprovalSelectedBank("");
    setApprovalBankModalOpen(true);

    // Always fetch bank accounts with journal param for journal creation flow
    await fetchBankAccounts({ journal: true });
  };

  const handleApprovalBankCancel = () => {
    setApprovalBankModalOpen(false);
    setPendingApprovalTada(null);
    setPendingMultiApprovalRecords([]);
    setApprovalSelectedBank("");
  };

  // Build preview data for single approval (called from ApprovalBankModal confirm)
  const buildSinglePreview = async () => {
    const tada = pendingApprovalTada;
    if (!tada) {
      toast.error("Invalid record");
      return;
    }

    if (!approvalSelectedBank) {
      toast.error("Please select a bank account");
      return;
    }

    // Close bank modal, open preview
    setApprovalBankModalOpen(false);
    setJournalPreviewMode("single");
    setJournalPreviewLoading(true);
    setJournalPreviewOpen(true);

    try {
      // Get the selected bank's GL code
      const selectedBankAccount = bankAccounts.find(
        (b) => b.code === approvalSelectedBank || b.value === approvalSelectedBank
      );
      const bankGLCode = selectedBankAccount?.code || selectedBankAccount?.value || approvalSelectedBank;
      const bankName = selectedBankAccount?.name || selectedBankAccount?.label || `Account ${approvalSelectedBank}`;

      const today = new Date().toISOString().split('T')[0];
      const amount = parseFloat(tada.value || tada.total_amount || 0);

      // Fetch GL code
      let glCodeResponse = null;
      try {
        glCodeResponse = await api.get(
          `/technician-gl-codes/${tada.technician_id}`,
          { timeout: 10000 }
        );
      } catch (glCodeError) {
        console.warn(`Failed to fetch GL code:`, glCodeError.message);
      }

      let gl_code = '-';
      if (glCodeResponse?.data?.data?.gl_code) {
        gl_code = glCodeResponse.data.data.gl_code;
      } else {
        gl_code = tada.gl_code || '-';
      }

      const debitGLCode = gl_code !== '-' ? gl_code : '36512';

      const techName = tada.technician_name || "Technician";
      const hrCode = tada.hr_employee_code;
      const sapDisplayName = hrCode ? `${hrCode}-${techName}` : techName;
      const claimRemarks = tada.remarks || "";
      const sanitizedMemo = sanitizeMemo(buildJournalMemo({ tadaId: tada.id, displayName: sapDisplayName, serviceCallId: tada.service_id, remarks: claimRemarks }));
      const sanitizedLineMemo = buildLineMemo({ customerName: tada.customer_name || sapDisplayName, serviceCallId: tada.service_id, tadaId: tada.id });
      setJournalPreviewData({
        Reference: `TADA-${tada.id}`,
        ReferenceDate: today,
        DueDate: today,
        Memo: sanitizedMemo,
        JournalEntryLines: [
          { AccountCode: debitGLCode, Debit: amount, Credit: 0, LineMemo: sanitizedLineMemo, AccountName: sapDisplayName, type: "debit" },
          { AccountCode: bankGLCode, Debit: 0, Credit: amount, LineMemo: sanitizedLineMemo, AccountName: bankName, type: "credit" },
        ],
        // Store data needed for executeApproval
        _bankGLCode: bankGLCode,
        _bankName: bankName,
        _glCode: gl_code,
        _debitGLCode: debitGLCode,
        // Pass through for display
        _technicianRemarks: claimRemarks,
        _technicianName: sapDisplayName,
        _serviceCallId: tada.service_id,
        _tadaId: tada.id,
        _customerName: tada.customer_name,
      });
    } catch (error) {
      console.error("Error building single preview:", error);
      toast.error("Failed to build preview");
      setJournalPreviewOpen(false);
    } finally {
      setJournalPreviewLoading(false);
    }
  };

  // Execute the actual single approval (called from JournalPreviewModal confirm)
  const executeApproval = async (overrides = {}) => {
    const tada = pendingApprovalTada;
    if (!tada || !journalPreviewData) {
      toast.error("Invalid record");
      return;
    }

    // Close preview modal
    setJournalPreviewOpen(false);

    const bankGLCode = journalPreviewData._bankGLCode;
    const bankName = journalPreviewData._bankName;
    const gl_code = journalPreviewData._glCode;
    const debitGLCode = journalPreviewData._debitGLCode;

    setApprovingIds((prev) => new Set(prev).add(tada.id));
    let processingToast = toast.loading("Approving TADA and creating journal entry...");

    try {
      const employeeId =
        localStorage.getItem("employeeId") ||
        sessionStorage.getItem("employeeId") || "Unknown";

      const loggedInUser =
        user || JSON.parse(sessionStorage.getItem("user") || "{}");
      const loggedInUserName =
        user?.name ||
        user?.username ||
        user?.email ||
        loggedInUser?.name ||
        loggedInUser?.username ||
        approverName ||
        "Finance User";

      if (!employeeId) {
        toast.dismiss(processingToast);
        toast.error("Employee ID not found. Please log in again.");
        setPendingApprovalTada(null);
        setApprovalSelectedBank("");
        return;
      }

      const today = new Date().toISOString().split('T')[0];
      const amount = parseFloat(tada.value || tada.total_amount || 0);

      const hrCode = tada.hr_employee_code;
      const sapDisplayName = hrCode ? `${hrCode}-${tada.technician_name}` : (tada.technician_name || "Technician");

      const journalEntry1Payload = {
        dbType: apiConfig.database,
        tadaId: tada.id,
        technicianName: sanitizeForSAP(sapDisplayName, 60),
        glCode: bankGLCode,
        tadaDebitGLCode: debitGLCode,
        amount: amount,
        accounts_id: loggedInUser,
        approved_by_employee_id: employeeId,
        ReferenceDate: overrides.ReferenceDate || today,
        DueDate: overrides.DueDate || today,
        TaxDate: overrides.TaxDate || today,
        Memo: sanitizeMemo(overrides.Memo || buildJournalMemo({ tadaId: tada.id, displayName: sapDisplayName, serviceCallId: tada.service_id, remarks: tada.remarks })),
        Reference: `TADA-${tada.id}`,
      };

      console.log("Journal Entry 1 Payload:", JSON.stringify(journalEntry1Payload, null, 2));

      const journalResponse = await api.post(
        apiConfig.endpoints.createTadaJournalEntry,
        journalEntry1Payload,
        {
          timeout: 30000,
          params: { dbType: apiConfig.database },
        }
      );

      console.log("Journal Entry 1 Response:", JSON.stringify(journalResponse.data, null, 2));

      let sapDocEntry = null;
      let sapJournalNumber = null;

      if (journalResponse.data?.data?.DocEntry) {
        sapDocEntry = journalResponse.data.data.DocEntry;
      } else if (journalResponse.data?.DocEntry) {
        sapDocEntry = journalResponse.data.DocEntry;
      } else if (journalResponse.data?.data?.sapDocEntry) {
        sapDocEntry = journalResponse.data.data.sapDocEntry;
      } else if (journalResponse.data?.sapDocEntry) {
        sapDocEntry = journalResponse.data.sapDocEntry;
      }

      sapJournalNumber = journalResponse.data?.data?.Number || journalResponse.data?.Number || null;

      if (!sapDocEntry) {
        console.error("No DocEntry found in response:", journalResponse.data);
        throw new Error("No SAP Doc Entry returned from journal entry creation");
      }

      // Update UI
      setServiceCalls((prev) =>
        prev.map((item) =>
          item.id === tada.id
            ? {
              ...item,
              approved_by: loggedInUserName,
              approved_by_employee_id: employeeId,
              claim_status: "accounts_approved",
              approval_date: new Date().toISOString(),
              payment_status: "unpaid",
              sap_doc_number: sapDocEntry,
              approval_journal_entry: sapDocEntry,
              gl_code: gl_code,
              approval_journal_created: true,
              bank_gl_code: bankGLCode,
            }
            : item,
        ),
      );

      toast.dismiss(processingToast);

      // Show receipt modal instead of just a toast
      setJournalReceiptMode("single");
      setJournalReceiptData({
        sapDocEntry,
        sapJournalNumber,
        database: apiConfig.database,
        approvedBy: loggedInUserName,
        createdAt: new Date().toISOString(),
        debitAccount: debitGLCode,
        creditAccount: bankGLCode,
        bankName: bankName,
        technicianName: tada.technician_name,
        amount: amount,
      });
      setJournalReceiptOpen(true);

      // Clean up pending approval state
      setPendingApprovalTada(null);
      setApprovalSelectedBank("");
      setJournalPreviewData(null);

    } catch (error) {
      console.error("Error during approval:", error);
      toast.dismiss(processingToast);

      let errorMsg = "Failed to approve record";

      if (error.response?.data?.error?.message?.value) {
        errorMsg = error.response.data.error.message.value;
      } else if (error.response?.data?.message) {
        errorMsg = error.response.data.message;
      } else if (error.response?.data?.error) {
        errorMsg = error.response.data.error;
      } else if (error.message) {
        errorMsg = error.message;
      }

      toast.error(`Approval Failed: ${errorMsg}`, { duration: 5000 });

      if (error.response) {
        console.error("Response status:", error.response.status);
        console.error("Response data:", error.response.data);
        console.error("Request URL:", error.config?.url);
      }

    } finally {
      setApprovingIds((prev) => {
        const newSet = new Set(prev);
        newSet.delete(tada.id);
        return newSet;
      });
      setPendingApprovalTada(null);
      setApprovalSelectedBank("");
    }
  };

  // 2. PAYMENT JOURNAL ENTRY (Clearing Liability)

  const handleReject = (tada) => {
    if (!tada) {
      toast.error("Invalid record");
      return;
    }
    setPendingRejectTada(tada);
    setRejectModalOpen(true);
  };

  const handleRejectConfirm = async (rejectionReason) => {
    const tada = pendingRejectTada;
    setRejectModalOpen(false);
    setPendingRejectTada(null);

    if (!tada) return;

    setRejectingIds((prev) => new Set(prev).add(tada.id));
    const loadingToast = toast.loading("Processing rejection...");

    try {
      // Get logged-in user info
      const loggedInUser =
        user || JSON.parse(sessionStorage.getItem("user") || "{}");
      const userId = sessionStorage.getItem("userId") || "unknown";

      // Send rejection with user information
      const payload = {
        id: tada.id,
        TadaID: tada.id,
        rejection_reason: rejectionReason || null,
        rejected_by_user: loggedInUser,
        rejected_by_user_id: userId,
        rejected_by_name: approverName,
      };

      console.log(
        "Calling REJECT API at:",
        apiConfig.endpoints.rejectTada,
      );
      console.log("Rejection Payload:", payload);

      const rejectResponse = await api.post(
        apiConfig.endpoints.rejectTada,
        payload,
        { timeout: 30000 },
      );

      console.log("Rejection API Response:", rejectResponse.data);
      toast.dismiss(loadingToast);

      // Optimistically update the table - use lowercase "rejected" to match backend
      setServiceCalls((prev) =>
        prev.map((item) =>
          item.id === tada.id
            ? {
              ...item,
              claim_status: "manager_rejected",
              approved_by: approverName,
            }
            : item,
        ),
      );

      toast.success(
        `Rejection Complete!\nRejected by: ${approverName}\nReason: ${rejectionReason || "No reason provided"}`,
        { duration: 3000 },
      );

      // Refresh data from database
      setTimeout(() => {
        fetchServiceCalls(); // Single call to load all claims including the rejected one
      }, 500);
    } catch (error) {
      console.error("Error rejecting record:", error);
      toast.dismiss(loadingToast);
      const errorMsg =
        error.response?.data?.message ||
        error.message ||
        "Failed to reject record. Please try again.";
      toast.error(`Rejection Failed: ${errorMsg}`, { duration: 5000 });
    } finally {
      setRejectingIds((prev) => {
        const newSet = new Set(prev);
        newSet.delete(tada.id);
        return newSet;
      });
    }
  };

  const handleMultiApprove = async () => {
    if (selectedRowIds.length === 0) {
      toast.error("Please select records to approve");
      return;
    }

    const recordsToApprove = serviceCalls.filter((item) =>
      selectedRowIds.includes(item.id),
    );

    // Only allow manager_approved rows that don't already have a journal entry
    const approvableRecords = recordsToApprove.filter(
      (item) =>
        item.claim_status === "manager_approved" &&
        !item.approval_journal_created,
    );

    if (approvableRecords.length === 0) {
      toast.error("No eligible records selected. Only 'Manager Approved' records without existing journal entries can be approved.");
      return;
    }

    // If some selected rows were filtered out, inform the user
    if (approvableRecords.length < recordsToApprove.length) {
      const skipped = recordsToApprove.length - approvableRecords.length;
      toast(`${skipped} record(s) skipped (not manager_approved or already have journal entries). Proceeding with ${approvableRecords.length} eligible record(s).`, { icon: "⚠️" });
    }

    // Store records and open the bank selection modal
    setPendingMultiApprovalRecords(approvableRecords);
    setApprovalSelectedBank("");
    setApprovalBankModalOpen(true);

    // Always fetch bank accounts with journal param for journal creation flow
    await fetchBankAccounts({ journal: true });
  };

  // Build preview data for bulk approval (called from ApprovalBankModal confirm)
  const buildBulkPreview = async () => {
    const records = pendingMultiApprovalRecords;
    if (!records || records.length === 0) {
      toast.error("No records to approve");
      return;
    }

    if (!approvalSelectedBank) {
      toast.error("Please select a bank account");
      return;
    }

    // Close bank modal, open preview
    setApprovalBankModalOpen(false);
    setJournalPreviewMode("bulk");
    setJournalPreviewLoading(true);
    setJournalPreviewOpen(true);

    const selectedBankAccount = bankAccounts.find(
      (b) => b.code === approvalSelectedBank || b.value === approvalSelectedBank
    );
    const bankGLCode = selectedBankAccount?.code || selectedBankAccount?.value || approvalSelectedBank;
    const bankName = selectedBankAccount?.name || selectedBankAccount?.label || `Account ${approvalSelectedBank}`;

    try {
      const employeeId =
        localStorage.getItem("employeeId") ||
        sessionStorage.getItem("employeeId") || "Unknown";
      const loggedInUserName =
        user?.name || user?.username || user?.email || approverName || "Finance User";

      const today = new Date().toISOString().split("T")[0];
      const totalAmount = records.reduce(
        (sum, tada) => sum + parseFloat(tada.value || tada.total_amount || 0),
        0
      );

      const previewPayload = {
        dbType: apiConfig.database,
        glCode: bankGLCode,
        tadaDebitGLCode: "36512",
        totalAmount: totalAmount,
        ReferenceDate: today,
        DueDate: today,
        TaxDate: today,
        Memo: `Bulk TADA (${records.length}) | ${[...new Set(records.map((t) => t.technician_name || ""))].join(", ")}`.slice(0, 250),
        approvedBy: loggedInUserName,
        approvedByEmployeeId: employeeId,
        entries: records.map((tada) => ({
          tadaId: tada.id,
          technicianName: tada.technician_name || "Technician",
          technicianId: tada.technician_id,
          serviceId: tada.service_id || "N/A",
          amount: parseFloat(tada.value || tada.total_amount || 0),
          Memo: `TADA-${tada.id} | ${tada.technician_name || "Technician"} | SC:${tada.service_id || "-"}${tada.remarks ? " | " + tada.remarks : ""}`,
          Reference: `TADA-${tada.id}`,
          sourceDb: tada.source_db || apiConfig.database,
          claimStatus: tada.claim_status,
          remarks: tada.remarks || "",
        })),
      };

      // Call preview endpoint to resolve GL codes without posting
      let previewData;
      let glCodeNote = null;
      try {
        const previewResponse = await api.post(
          apiConfig.endpoints.previewBulkTadaApproval,
          previewPayload,
          { timeout: 15000 }
        );
        previewData = previewResponse.data?.data;
      } catch (previewErr) {
        console.warn("Preview endpoint failed, building local preview:", previewErr.message);
        glCodeNote = "Could not resolve per-technician GL codes from server. Actual GL codes will be resolved at posting time.";
        // Fallback: build preview locally with available data
        const debitLines = records.map((tada) => ({
          AccountCode: "36512",
          Debit: parseFloat(tada.value || tada.total_amount || 0),
          Credit: 0,
          LineMemo: `TADA-${tada.id} | ${tada.technician_name || ""} | SC:${tada.service_id || "-"}${tada.remarks ? " | " + tada.remarks : ""}`.trim(),
        }));
        previewData = {
          journalPayload: {
            ReferenceDate: today,
            DueDate: today,
            TaxDate: today,
            Memo: `Bulk TADA (${records.length}) | ${[...new Set(records.map((t) => t.technician_name || ""))].join(", ")}`.slice(0, 250),
            Reference: records.map((t) => `TADA-${t.id}`).join(","),
            JournalEntryLines: [
              ...debitLines,
              { AccountCode: bankGLCode, Debit: 0, Credit: totalAmount, LineMemo: `Bulk TADA - ${records.length} claims | Total: ${totalAmount.toFixed(2)}` },
            ],
          },
          totalAmount,
        };
      }

      setJournalPreviewData({
        ...previewData.journalPayload,
        entries: records,
        totalAmount: previewData.totalAmount || totalAmount,
        glCodeNote,
        _bankGLCode: bankGLCode,
        _bankName: bankName,
        _bulkPayload: previewPayload,
      });
    } catch (error) {
      console.error("Error building bulk preview:", error);
      toast.error("Failed to build preview");
      setJournalPreviewOpen(false);
    } finally {
      setJournalPreviewLoading(false);
    }
  };

  // Execute the actual bulk approval (called from JournalPreviewModal confirm)
  const executeMultiApproval = async (overrides = {}) => {
    const records = pendingMultiApprovalRecords;
    if (!records || records.length === 0 || !journalPreviewData) {
      toast.error("No records to approve");
      return;
    }

    // Close preview modal
    setJournalPreviewOpen(false);

    const bankGLCode = journalPreviewData._bankGLCode;
    const bankName = journalPreviewData._bankName;
    const bulkApprovalPayload = { ...journalPreviewData._bulkPayload };

    // Apply date/memo overrides from the editable preview
    if (overrides.ReferenceDate) bulkApprovalPayload.ReferenceDate = overrides.ReferenceDate;
    if (overrides.DueDate) bulkApprovalPayload.DueDate = overrides.DueDate;
    if (overrides.TaxDate) bulkApprovalPayload.TaxDate = overrides.TaxDate;
    if (overrides.Memo) bulkApprovalPayload.Memo = overrides.Memo;

    // Mark all records as approving
    records.forEach((tada) => {
      setApprovingIds((prev) => new Set(prev).add(tada.id));
    });

    const processingToast = toast.loading(`Approving ${records.length} records and creating journal entry...`);

    try {
      const loggedInUserName =
        user?.name || user?.username || user?.email || approverName || "Finance User";
      const employeeId =
        localStorage.getItem("employeeId") ||
        sessionStorage.getItem("employeeId") || "Unknown";

      console.log("Bulk Approval Payload:", JSON.stringify(bulkApprovalPayload, null, 2));

      const response = await api.post(
        apiConfig.endpoints.createBulkTadaApproval,
        bulkApprovalPayload,
        {
          timeout: 60000,
          params: { dbType: apiConfig.database },
        }
      );

      console.log("Bulk Approval Response:", JSON.stringify(response.data, null, 2));

      const responseData = response.data?.data || response.data;
      const sapDocEntry = responseData?.DocEntry || responseData?.sapDocEntry || responseData?.JdtNum || null;

      // Update UI state for all records
      const approvedIds = new Set(records.map((r) => r.id));
      setServiceCalls((prev) =>
        prev.map((item) =>
          approvedIds.has(item.id)
            ? {
              ...item,
              approved_by: loggedInUserName,
              approved_by_employee_id: employeeId,
              claim_status: "accounts_approved",
              approval_date: new Date().toISOString(),
              payment_status: "unpaid",
              sap_doc_number: sapDocEntry,
              approval_journal_entry: sapDocEntry,
              approval_journal_created: true,
              bank_gl_code: bankGLCode,
            }
            : item,
        ),
      );

      toast.dismiss(processingToast);

      // Show receipt modal
      setJournalReceiptMode("bulk");
      setJournalReceiptData({
        sapDocEntry: responseData?.sapDocEntry || sapDocEntry,
        sapJournalNumber: responseData?.sapJournalNumber || null,
        database: responseData?.database || apiConfig.database,
        approvedBy: responseData?.approvedBy || loggedInUserName,
        createdAt: responseData?.createdAt || new Date().toISOString(),
        totalAmount: responseData?.totalAmount || bulkApprovalPayload.totalAmount,
        entries: responseData?.entries || [],
        skipped: responseData?.skipped || [],
      });
      setJournalReceiptOpen(true);

      // Clean up
      setPendingMultiApprovalRecords([]);
      setApprovalSelectedBank("");
      setSelectedRowIds([]);
      setJournalPreviewData(null);

    } catch (error) {
      console.error("Error during multi-approval:", error);
      toast.dismiss(processingToast);

      let errorMsg = "Failed to approve records";
      if (error.response?.data?.error?.message?.value) {
        errorMsg = error.response.data.error.message.value;
      } else if (error.response?.data?.message) {
        errorMsg = error.response.data.message;
      } else if (error.response?.data?.error) {
        errorMsg = error.response.data.error;
      } else if (error.message) {
        errorMsg = error.message;
      }

      toast.error(`Multi-Approval Failed: ${errorMsg}`, { duration: 5000 });

      if (error.response) {
        console.error("Response status:", error.response.status);
        console.error("Response data:", error.response.data);
        console.error("Request URL:", error.config?.url);
      }
    } finally {
      records.forEach((tada) => {
        setApprovingIds((prev) => {
          const newSet = new Set(prev);
          newSet.delete(tada.id);
          return newSet;
        });
      });
      setPendingMultiApprovalRecords([]);
      setApprovalSelectedBank("");
    }
  };

  // BULK OPERATIONS: Approve + Create JE + Change to Paid + Create Outgoing Payment
  const handleBulkOperations = async () => {
    if (selectedRowIds.length === 0) {
      toast.error("Please select records for bulk operations");
      return;
    }

    const recordsToProcess = serviceCalls.filter((item) =>
      selectedRowIds.includes(item.id),
    );

    // Filter only approved records that can have payment created
    const processableRecords = recordsToProcess.filter(
      (item) =>
        (item.claim_status === "manager_approved" ||
          item.claim_status === "accounts_approved") &&
        item.payment_status !== "paid",
    );

    if (processableRecords.length === 0) {
      toast.error("No approved unpaid records selected. Please select approved records.");
      return;
    }

    // Open modal for UTR and bank selection
    setBulkOperationModalOpen(true);
  };

  const executeBulkOperations = async () => {
    if (!bulkUtrInput || bulkUtrInput.trim() === "") {
      toast.error("Please enter a UTR number");
      return;
    }

    if (!bulkSelectedBank || bulkSelectedBank === "") {
      toast.error("Please select a bank");
      return;
    }

    const recordsToProcess = serviceCalls.filter((item) =>
      selectedRowIds.includes(item.id),
    );

    const processableRecords = recordsToProcess.filter(
      (item) =>
        (item.claim_status === "manager_approved" ||
          item.claim_status === "accounts_approved") &&
        item.payment_status !== "paid",
    );

    // Resolve bank info
    const selectedBankAccount = bankAccounts.find(
      (b) => b.code === bulkSelectedBank || b.value === bulkSelectedBank,
    );
    const bankAccountCode = selectedBankAccount?.code || selectedBankAccount?.value || bulkSelectedBank;
    const bankName = selectedBankAccount?.name || selectedBankAccount?.label || `Account ${bulkSelectedBank}`;
    const bankGLCode = getBankGLCode(bankAccountCode, bankName);

    if (bankGLCode === "-") {
      toast.error("Unknown bank account selected");
      return;
    }

    // Validate all rows and build preview entries
    const previewEntries = [];
    const validationErrors = [];

    for (const tada of processableRecords) {
      if (!tada.gl_code || tada.gl_code === "-") {
        validationErrors.push(`TADA ${tada.id}: Missing GL Code`);
        continue;
      }
      const parsedAmount = parseFloat(tada.total_amount || tada.value);
      if (!parsedAmount || parsedAmount <= 0) {
        validationErrors.push(`TADA ${tada.id}: Invalid amount`);
        continue;
      }
      previewEntries.push({
        tadaId: tada.id,
        technicianName: tada.technician_name,
        serviceCallId: tada.service_id || tada.id,
        amount: parsedAmount,
        _tada: tada,
      });
    }

    if (previewEntries.length === 0) {
      toast.error("No valid records to process");
      if (validationErrors.length > 0) {
        toast.error(validationErrors.join("\n"), { duration: 8000 });
      }
      return;
    }

    const totalAmount = previewEntries.reduce((s, e) => s + e.amount, 0);

    // Close bulk operation modal, open preview
    setBulkOperationModalOpen(false);
    setPaymentPreviewMode("bulk");
    setPaymentPreviewData({
      utrNumber: bulkUtrInput,
      bankGLCode,
      bankName,
      database: apiConfig.database,
      entries: previewEntries,
      totalAmount,
      _source: "bulkOperations",
      _bankAccountCode: bankAccountCode,
      _selectedBankAccount: selectedBankAccount,
      _validationErrors: validationErrors,
    });
    setPaymentPreviewOpen(true);
  };

  // Execute bulk operations after preview confirmation
  const executeBulkOperationsPost = async (overrides = {}) => {
    const {
      entries: previewEntries,
      utrNumber,
      bankGLCode,
      bankName,
      _bankAccountCode: bankAccountCode,
      _selectedBankAccount: selectedBankAccount,
      _validationErrors: validationErrors = [],
    } = paymentPreviewData;

    setPaymentPreviewOpen(false);
    const loadingToast = toast.loading(`Processing ${previewEntries.length} records...`);

    let successCount = 0;
    let failCount = 0;
    const resultEntries = [];

    for (const entry of previewEntries) {
      const tada = entry._tada;
      try {
        const today = overrides.docDate || new Date().toISOString().split("T")[0];

        const vendorPaymentPayload = {
          DocDate: today,
          TaxDate: today,
          DocDueDate: overrides.dueDate || today,
          CardCode: tada.card_code || null,
          CardName: tada.technician_name || "Technician",
          CashAccount: bankGLCode,
          CashSum: entry.amount,
          Remarks: `TADA Payment - ${tada.technician_name} - UTR: ${utrNumber}`,
          bplId: selectedBankAccount?.bplId || null,
          PaymentAccounts: [
            { AccountCode: bankGLCode, SumPaid: entry.amount },
          ],
        };

        const paymentResponse = await api.post(
          apiConfig.endpoints.submitVendorPayment,
          vendorPaymentPayload,
          { timeout: 30000, params: { dbType: apiConfig.database } },
        );

        const paymentId = paymentResponse.data?.data?.DocEntry || paymentResponse.data?.DocEntry;
        const paymentDocNum = paymentResponse.data?.data?.DocNum || paymentResponse.data?.DocNum;

        if (!paymentId) {
          resultEntries.push({ tadaId: tada.id, technicianName: tada.technician_name, amount: entry.amount, success: false, error: "No payment ID returned" });
          failCount++;
          continue;
        }

        try {
          await api.patch(apiConfig.endpoints.updatePaymentStatus, {
            tadaId: tada.id, paymentStatus: "paid", utrNumber, paymentJournalEntry: paymentDocNum,
            paymentId, bankAccount: bankAccountCode, claim_status: "paid",
          });
        } catch (dbError) {
          console.warn(`Database update failed for TADA ${tada.id}:`, dbError);
        }

        setServiceCalls((prev) =>
          prev.map((item) =>
            item.id === tada.id
              ? { ...item, payment_status: "paid", claim_status: "paid", utr_number: utrNumber, payment_journal_entry: paymentDocNum, payment_id: paymentId, bank_account: bankAccountCode }
              : item
          )
        );

        resultEntries.push({ tadaId: tada.id, technicianName: tada.technician_name, amount: entry.amount, success: true, docEntry: paymentId, docNum: paymentDocNum });
        successCount++;
      } catch (error) {
        console.error(`Error processing TADA ${tada.id}:`, error);
        const errorMsg = error.response?.data?.error?.message?.value || error.response?.data?.message || error.message || "Unknown error";
        resultEntries.push({ tadaId: tada.id, technicianName: tada.technician_name, amount: entry.amount, success: false, error: errorMsg });
        failCount++;
      }
    }

    toast.dismiss(loadingToast);

    // Show receipt modal
    setPaymentReceiptMode("bulk");
    setPaymentReceiptData({
      utrNumber,
      bankName,
      bankGLCode,
      database: apiConfig.database,
      entries: resultEntries,
      totalAmount: previewEntries.reduce((s, e) => s + e.amount, 0),
      successCount,
      failCount,
      timestamp: new Date().toISOString(),
    });
    setPaymentReceiptOpen(true);

    setSelectedRowIds([]);
    setBulkUtrInput("");
    setBulkSelectedBank("");
    setPaymentPreviewData(null);

    setTimeout(() => fetchApprovedTadaClaims(), 1000);
  };

  // BULK PAYMENT: For accounts_approved rows with same technician
  const handleBulkPayment = async () => {
    if (selectedRowIds.length === 0) {
      toast.error("Please select records for bulk payment");
      return;
    }

    const recordsToProcess = serviceCalls.filter((item) =>
      selectedRowIds.includes(item.id),
    );

    // Validate: all must be accounts_approved and unpaid
    const eligible = recordsToProcess.filter(
      (item) =>
        item.claim_status === "accounts_approved" &&
        item.payment_status !== "paid",
    );

    if (eligible.length === 0) {
      toast.error("No eligible records. Only 'Accounts Approved' unpaid records can be bulk-paid.");
      return;
    }

    // Validate: all must be same technician
    const techIds = new Set(eligible.map((item) => item.technician_id));
    if (techIds.size > 1) {
      toast.error("All selected records must be for the same technician.");
      return;
    }

    // Open modal
    setBulkPaymentUtrInput("");
    setBulkPaymentSelectedBank("");
    setBulkPaymentModalOpen(true);

    // Always fetch all bank accounts (not journal-filtered) for payment
    await fetchBankAccounts();

    // Default to ICICI Bank (31207) for payment if available
    setBankAccounts((prev) => {
      const defaultBank = prev.find(b => b.code === '31207' || b.value === '31207');
      if (defaultBank) {
        setBulkPaymentSelectedBank(defaultBank.code || defaultBank.value);
      }
      return prev;
    });
  };

  const executeBulkPayment = async () => {
    if (!bulkPaymentUtrInput || bulkPaymentUtrInput.trim() === "") {
      toast.error("Please enter a UTR number");
      return;
    }

    if (!bulkPaymentSelectedBank || bulkPaymentSelectedBank === "") {
      toast.error("Please select a bank");
      return;
    }

    const recordsToProcess = serviceCalls
      .filter((item) => selectedRowIds.includes(item.id))
      .filter(
        (item) =>
          item.claim_status === "accounts_approved" &&
          item.payment_status !== "paid",
      );

    if (recordsToProcess.length === 0) {
      toast.error("No eligible records to process");
      return;
    }

    // Resolve bank GL code
    const selectedBankAccount = bankAccounts.find(
      (b) => b.code === bulkPaymentSelectedBank || b.value === bulkPaymentSelectedBank,
    );
    const bankAccountCode = selectedBankAccount?.code || selectedBankAccount?.value || bulkPaymentSelectedBank;
    const bankName = selectedBankAccount?.name || selectedBankAccount?.label || `Account ${bulkPaymentSelectedBank}`;
    const bankGLCode = getBankGLCode(bankAccountCode, bankName);

    if (bankGLCode === "-") {
      toast.error("Unknown bank account selected");
      return;
    }

    // Build preview entries
    const previewEntries = [];
    const validationErrors = [];

    for (const tada of recordsToProcess) {
      const parsedAmount = parseFloat(tada.total_amount || tada.value);
      if (!parsedAmount || parsedAmount <= 0) {
        validationErrors.push(`TADA ${tada.id}: Invalid amount`);
        continue;
      }
      previewEntries.push({
        tadaId: tada.id,
        technicianName: tada.technician_name,
        serviceCallId: tada.service_id || tada.id,
        amount: parsedAmount,
        _tada: tada,
      });
    }

    if (previewEntries.length === 0) {
      toast.error("No valid records to process");
      return;
    }

    const totalAmount = previewEntries.reduce((s, e) => s + e.amount, 0);

    // Close bulk payment modal, open preview
    setBulkPaymentModalOpen(false);
    setPaymentPreviewMode("bulk");
    setPaymentPreviewData({
      utrNumber: bulkPaymentUtrInput,
      bankGLCode,
      bankName,
      database: apiConfig.database,
      entries: previewEntries,
      totalAmount,
      _source: "bulkPayment",
      _bankAccountCode: bankAccountCode,
      _selectedBankAccount: selectedBankAccount,
      _validationErrors: validationErrors,
    });
    setPaymentPreviewOpen(true);
  };

  // Execute bulk payment after preview confirmation
  const executeBulkPaymentPost = async (overrides = {}) => {
    const {
      entries: previewEntries,
      utrNumber,
      bankGLCode,
      bankName,
      _bankAccountCode: bankAccountCode,
      _selectedBankAccount: selectedBankAccount,
    } = paymentPreviewData;

    setPaymentPreviewOpen(false);
    const loadingToast = toast.loading(`Processing ${previewEntries.length} vendor payment(s)...`);

    let successCount = 0;
    let failCount = 0;
    const resultEntries = [];

    for (const entry of previewEntries) {
      const tada = entry._tada;
      try {
        const today = overrides.docDate || new Date().toISOString().split("T")[0];

        const paymentPayload = {
          database: apiConfig.database,
          glCode: bankGLCode,
          accountName: tada.technician_name,
          amount: entry.amount,
          utrNumber,
          remarks: overrides.remarks || utrNumber,
          docRemarks: `ServiceCallID: ${tada.service_id || tada.id} | Amount: ₹${entry.amount.toFixed(2)}`,
          cardCode: "73606",
          docDate: today,
          dueDate: overrides.dueDate || today,
          docCurrency: "INR",
          tadaId: tada.id,
          technicianName: tada.technician_name,
          service_call_id: tada.service_id || tada.id,
          bankAccount: bankAccountCode,
          bankName,
          bplId: selectedBankAccount?.bplId || null,
        };

        const paymentResponse = await api.post(
          apiConfig.endpoints.submitVendorPayment,
          paymentPayload,
          { timeout: 30000, params: { dbType: apiConfig.database } },
        );

        if (paymentResponse.data.success) {
          const { paymentId, docEntry, docNum } = paymentResponse.data.data;

          try {
            await api.patch(apiConfig.endpoints.updatePaymentStatus, {
              tadaId: tada.id, paymentStatus: "paid", paymentJournalEntry: docEntry,
              paymentId, utrNumber, bankAccount: bankAccountCode, claim_status: "paid",
            });
          } catch (dbError) {
            console.warn(`Database update failed for TADA ${tada.id}:`, dbError);
          }

          setServiceCalls((prev) =>
            prev.map((item) =>
              item.id === tada.id
                ? { ...item, payment_status: "paid", claim_status: "paid", utr_number: utrNumber, payment_journal_entry: docEntry, payment_id: paymentId, bank_account: bankAccountCode, sap_doc_num: docNum }
                : item
            )
          );

          resultEntries.push({ tadaId: tada.id, technicianName: tada.technician_name, amount: entry.amount, success: true, docEntry, docNum });
          successCount++;
        } else {
          resultEntries.push({ tadaId: tada.id, technicianName: tada.technician_name, amount: entry.amount, success: false, error: paymentResponse.data.message || "Payment failed" });
          failCount++;
        }
      } catch (error) {
        console.error(`Error processing TADA ${tada.id}:`, error);
        const errorMsg = error.response?.data?.error?.message?.value || error.response?.data?.message || error.message || "Unknown error";
        resultEntries.push({ tadaId: tada.id, technicianName: tada.technician_name, amount: entry.amount, success: false, error: errorMsg });
        failCount++;
      }
    }

    toast.dismiss(loadingToast);

    // Show receipt modal
    setPaymentReceiptMode("bulk");
    setPaymentReceiptData({
      utrNumber,
      bankName,
      bankGLCode,
      database: apiConfig.database,
      entries: resultEntries,
      totalAmount: previewEntries.reduce((s, e) => s + e.amount, 0),
      successCount,
      failCount,
      timestamp: new Date().toISOString(),
    });
    setPaymentReceiptOpen(true);

    setSelectedRowIds([]);
    setBulkPaymentUtrInput("");
    setBulkPaymentSelectedBank("");
    setPaymentPreviewData(null);

    setTimeout(() => fetchApprovedTadaClaims(), 1000);
  };

  const handleSort = (key) => {
    let direction = "ascending";
    if (sortConfig.key === key && sortConfig.direction === "ascending") {
      direction = "descending";
    }
    setSortConfig({ key, direction });
  };

  const sortedData = () => {
    let sortableData = Array.isArray(serviceCalls) ? [...serviceCalls] : [];

    if (sortConfig.key !== null) {
      sortableData.sort((a, b) => {
        if (a[sortConfig.key] < b[sortConfig.key]) {
          return sortConfig.direction === "ascending" ? -1 : 1;
        }
        if (a[sortConfig.key] > b[sortConfig.key]) {
          return sortConfig.direction === "ascending" ? 1 : -1;
        }
        return 0;
      });
    }

    return sortableData;
  };

  const filteredData = sortedData().filter((item) => {
    const searchMatches =
      (item.value &&
        item.value
          .toString()
          .toLowerCase()
          .includes(searchTerm.toLowerCase())) ||
      (item.technician_name &&
        item.technician_name
          .toLowerCase()
          .includes(searchTerm.toLowerCase())) ||
      (item.service_id &&
        item.service_id.toString().includes(searchTerm.toString())) ||
      (item.technician_id &&
        item.technician_id.toLowerCase().includes(searchTerm.toLowerCase()));

    if (!searchMatches) return false;

    // Status filter
    if (statusFilter !== "all") {
      const status = (item.claim_status || "").toLowerCase();
      if (status !== statusFilter) return false;
    }

    if (filteredByDate && dateRange[0] && dateRange[1]) {
      const creationDate = new Date(item.created_date).setHours(0, 0, 0, 0);
      const startDate = dateRange[0].startOf("day").toDate().getTime();
      const endDate = dateRange[1].endOf("day").toDate().getTime();
      return creationDate >= startDate && creationDate <= endDate;
    }

    return true;
  });

  const handleApplyDateFilter = () => {
    console.log("logged");
    setFilteredByDate(true);
  };

  const clearDateFilter = () => {
    setDateRange([null, null]);
    setFilteredByDate(false);
  };
  const totalPages = Math.ceil(filteredData.length / itemsPerPage);

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;

  const currentData = filteredData.slice(indexOfFirstItem, indexOfLastItem);

  const handleRowCheckboxChange = (id) => {
    setSelectedRowIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  };

  const handleSelectAllChange = () => {
    const allIds = currentData.map((tada) => tada.id);

    if (selectedRowIds.length === allIds.length) {
      setSelectedRowIds([]);
    } else {
      setSelectedRowIds(allIds);
    }
  };

  // Derived state for conditional toolbar buttons
  const selectedRecords = serviceCalls.filter((item) =>
    selectedRowIds.includes(item.id),
  );

  const showBulkPaymentButton =
    selectedRowIds.length > 0 &&
    selectedRecords.length > 0 &&
    selectedRecords.every(
      (item) =>
        item.claim_status === "accounts_approved" &&
        item.payment_status !== "paid",
    ) &&
    new Set(selectedRecords.map((item) => item.technician_id)).size === 1;

  const showBulkApproveButton =
    selectedRowIds.length > 0 &&
    selectedRecords.length > 0 &&
    selectedRecords.every(
      (item) =>
        item.claim_status === "manager_approved" &&
        !item.approval_journal_created,
    );

  // Excel paste payment: accounts_approved + unpaid records
  const accountsApprovedUnpaid = filteredData.filter(
    (item) => item.claim_status === "accounts_approved" && item.payment_status !== "paid",
  );
  // If rows selected, use selected accounts_approved rows; else all accounts_approved
  const excelPasteRecords = selectedRowIds.length > 0
    ? selectedRecords.filter((item) => item.claim_status === "accounts_approved" && item.payment_status !== "paid")
    : accountsApprovedUnpaid;

  const [bulkPayLoading, setBulkPayLoading] = useState(false);
  const handleExcelPastePayment = async () => {
    if (excelPasteRecords.length === 0) {
      toast.error("No accounts approved + unpaid records available");
      return;
    }
    setBulkPayLoading(true);
    try {
      await fetchBankAccounts();
      setExcelPasteModalOpen(true);
    } finally {
      setBulkPayLoading(false);
    }
  };

  // Bulk journal: manager_approved + no journal yet
  const managerApprovedNoJournal = filteredData.filter(
    (item) => item.claim_status === "manager_approved" && !item.approval_journal_created,
  );
  const bulkJournalRecords = selectedRowIds.length > 0
    ? selectedRecords.filter((item) => item.claim_status === "manager_approved" && !item.approval_journal_created)
    : managerApprovedNoJournal;

  const [bulkJournalLoading, setBulkJournalLoading] = useState(false);
  const handleBulkJournal = async () => {
    if (bulkJournalRecords.length === 0) {
      toast.error("No manager approved records available");
      return;
    }
    setBulkJournalLoading(true);
    try {
      await fetchBankAccounts({ journal: true }); // journal=true to get journal-specific banks
      setBulkJournalModalOpen(true);
    } finally {
      setBulkJournalLoading(false);
    }
  };

  const handleExportToExcel = () => {
    setExportModalOpen(true);
  };

  return (
    <ThemeProvider theme={theme}>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 60000,
        }}
      />
      {!embedded && <Header />}
      {!embedded && <Sidebar />}
      <div
        style={embedded ? {} : {
          minHeight: "100vh",
          padding: "84px 28px 28px",
          paddingTop: "84px",
          marginLeft: isPinned ? "210px" : "48px",
          width: isPinned ? "calc(100% - 210px)" : "calc(100% - 48px)",
          transition: "margin-left 0.25s cubic-bezier(0.4, 0, 0.2, 1), width 0.25s cubic-bezier(0.4, 0, 0.2, 1)",
          background: "linear-gradient(180deg, #f0f2f8 0%, #f8f9fb 100%)",
        }}
      >
        <ActivityContainer>
          <TadaToolbar
            currentData={currentData}
            filteredData={filteredData}
            allData={serviceCalls}
            fetchApprovedTadaClaims={fetchApprovedTadaClaims}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            dateRange={dateRange}
            setDateRange={setDateRange}
            handleApplyDateFilter={handleApplyDateFilter}
            filteredByDate={filteredByDate}
            clearDateFilter={clearDateFilter}
            exportToExcel={handleExportToExcel}
            selectedRowIds={selectedRowIds}
            handleMultiApprove={handleMultiApprove}
            showBulkPaymentButton={showBulkPaymentButton}
            handleBulkPayment={handleBulkPayment}
            showBulkApproveButton={showBulkApproveButton}
            excelPastePaymentCount={excelPasteRecords.length}
            onExcelPastePayment={statusFilter === "accounts_approved" && excelPasteRecords.length > 0 ? handleExcelPastePayment : null}
            bulkPayLoading={bulkPayLoading}
            bulkJournalCount={bulkJournalRecords.length}
            onBulkJournal={statusFilter === "manager_approved" && bulkJournalRecords.length > 0 ? handleBulkJournal : null}
            bulkJournalLoading={bulkJournalLoading}
            searchTerm={localSearchTerm}
            onSearchChange={(val) => { setLocalSearchTerm(val); setCurrentPage(1); }}
          />
          {loading ? (
            <TableSkeleton columns={10} rows={8} />
          ) : (
            <>
              {filteredData.length === 0 ? (
                <div style={{
                  textAlign: "center",
                  padding: "60px 20px",
                  background: "white",
                  borderRadius: 12,
                  border: "1px solid #e8ecf1",
                  color: "#94a3b8",
                }}>
                  <div style={{ fontSize: 40, marginBottom: 12, opacity: 0.3 }}>&#128203;</div>
                  <div style={{ fontSize: 15, fontWeight: 600, color: "#475569" }}>No data found</div>
                  <div style={{ fontSize: 13, marginTop: 4 }}>Try adjusting your filters or date range</div>
                </div>
              ) : (
                <TadaTable
                  currentData={currentData}
                  sortConfig={sortConfig}
                  handleSort={handleSort}
                  selectedRowIds={selectedRowIds}
                  handleSelectAllChange={handleSelectAllChange}
                  handleRowCheckboxChange={handleRowCheckboxChange}
                  handlePaymentStatusChange={handlePaymentStatusChange}
                  handleApprove={handleApprove}
                  handleReject={handleReject}
                  approvingIds={approvingIds}
                  rejectingIds={rejectingIds}
                  openModal={openModal}
                />
              )}
            </>
          )}
        </ActivityContainer>

        {/* Pagination */}
        <div style={{ display: "flex", justifyContent: "center", padding: "16px 0" }}>
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            setCurrentPage={setCurrentPage}
          />
        </div>
      </div>

      <MediaFilesModal
        isModalOpen={isModalOpen}
        selectedCall={selectedCall}
        setIsModalOpen={setIsModalOpen}
      />

      <UtrModal
        utrModalOpen={utrModalOpen}
        theme={theme}
        utrInput={utrInput}
        setUtrInput={setUtrInput}
        selectedBank={selectedBank}
        setSelectedBank={setSelectedBank}
        loadingBanks={loadingBanks}
        bankAccounts={bankAccounts}
        handleUtrSubmit={handleUtrSubmit}
        handleUtrCancel={handleUtrCancel}
      />

      <ApprovalBankModal
        open={approvalBankModalOpen}
        theme={theme}
        tada={pendingApprovalTada}
        records={pendingMultiApprovalRecords}
        selectedBank={approvalSelectedBank}
        setSelectedBank={setApprovalSelectedBank}
        loadingBanks={loadingBanks}
        bankAccounts={bankAccounts}
        onConfirm={pendingMultiApprovalRecords.length > 0 ? buildBulkPreview : buildSinglePreview}
        onCancel={handleApprovalBankCancel}
      />

      <RejectModal
        open={rejectModalOpen}
        theme={theme}
        tada={pendingRejectTada}
        onConfirm={handleRejectConfirm}
        onCancel={() => {
          setRejectModalOpen(false);
          setPendingRejectTada(null);
        }}
      />

      <TadaExportModal
        open={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        allData={filteredData}
        selectedRowIds={selectedRowIds}
      />

      <BulkOperationModal
        bulkOperationModalOpen={bulkOperationModalOpen}
        theme={theme}
        selectedRowIds={selectedRowIds}
        bulkUtrInput={bulkUtrInput}
        setBulkUtrInput={setBulkUtrInput}
        bulkSelectedBank={bulkSelectedBank}
        setBulkSelectedBank={setBulkSelectedBank}
        loadingBanks={loadingBanks}
        bankAccounts={bankAccounts}
        executeBulkOperations={executeBulkOperations}
        setBulkOperationModalOpen={setBulkOperationModalOpen}
      />

      <BulkPaymentModal
        open={bulkPaymentModalOpen}
        theme={theme}
        selectedRecords={selectedRecords.filter(
          (item) =>
            item.claim_status === "accounts_approved" &&
            item.payment_status !== "paid",
        )}
        bulkPaymentUtrInput={bulkPaymentUtrInput}
        setBulkPaymentUtrInput={setBulkPaymentUtrInput}
        bulkPaymentSelectedBank={bulkPaymentSelectedBank}
        setBulkPaymentSelectedBank={setBulkPaymentSelectedBank}
        loadingBanks={loadingBanks}
        bankAccounts={bankAccounts}
        executeBulkPayment={executeBulkPayment}
        onCancel={() => {
          setBulkPaymentModalOpen(false);
          setBulkPaymentUtrInput("");
          setBulkPaymentSelectedBank("");
        }}
      />

      <ExcelPastePaymentModal
        open={excelPasteModalOpen}
        onClose={() => setExcelPasteModalOpen(false)}
        tadaRecords={excelPasteRecords}
        bankAccounts={bankAccounts}
        mode="payment"
        onSuccess={() => {
          setExcelPasteModalOpen(false);
          setSelectedRowIds([]);
          fetchApprovedTadaClaims();
        }}
      />

      <ExcelPastePaymentModal
        open={bulkJournalModalOpen}
        onClose={() => setBulkJournalModalOpen(false)}
        tadaRecords={bulkJournalRecords}
        bankAccounts={bankAccounts}
        mode="journal"
        userName={approverName}
        employeeId={localStorage.getItem("employeeId") || sessionStorage.getItem("employeeId") || ""}
        onSuccess={() => {
          setBulkJournalModalOpen(false);
          setSelectedRowIds([]);
          fetchApprovedTadaClaims();
        }}
      />

      <JournalPreviewModal
        open={journalPreviewOpen}
        theme={theme}
        mode={journalPreviewMode}
        loading={journalPreviewLoading}
        previewData={journalPreviewData}
        onConfirm={(overrides) => journalPreviewMode === "bulk" ? executeMultiApproval(overrides) : executeApproval(overrides)}
        onCancel={() => {
          setJournalPreviewOpen(false);
          setJournalPreviewData(null);
          setPendingApprovalTada(null);
          setPendingMultiApprovalRecords([]);
          setApprovalSelectedBank("");
        }}
      />

      <JournalReceiptModal
        open={journalReceiptOpen}
        theme={theme}
        mode={journalReceiptMode}
        receiptData={journalReceiptData}
        onClose={() => {
          setJournalReceiptOpen(false);
          setJournalReceiptData(null);
          fetchServiceCalls();
          fetchApprovedTadaClaims();
        }}
      />

      <PaymentPreviewModal
        open={paymentPreviewOpen}
        theme={theme}
        mode={paymentPreviewMode}
        previewData={paymentPreviewData}
        onConfirm={(overrides) => {
          if (paymentPreviewMode === "single") {
            executePayment(overrides);
          } else if (paymentPreviewData?._source === "bulkOperations") {
            executeBulkOperationsPost(overrides);
          } else {
            executeBulkPaymentPost(overrides);
          }
        }}
        onCancel={() => {
          setPaymentPreviewOpen(false);
          setPaymentPreviewData(null);
          setPendingPaymentTada(null);
          setSelectedBank("");
        }}
      />

      <PaymentReceiptModal
        open={paymentReceiptOpen}
        theme={theme}
        mode={paymentReceiptMode}
        receiptData={paymentReceiptData}
        onClose={() => {
          setPaymentReceiptOpen(false);
          setPaymentReceiptData(null);
          fetchApprovedTadaClaims();
        }}
      />
    </ThemeProvider>
  );
};

export default TadaStatus;
