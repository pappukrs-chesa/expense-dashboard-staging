import React, { useState, useEffect, useContext } from "react";
import { Button, DatePicker, Select } from "antd";
import { toast, Toaster } from "react-hot-toast";
import { Table, Label } from "semantic-ui-react";
import styled, { ThemeProvider } from "styled-components";
import { SidebarContext } from "../../../contextAPI/SidebarContext";
import { useAuth } from "../../../contextAPI/AuthContext";
import { Container } from "react-bootstrap";
import Header from "../../Header/Header";
import Sidebar from "../../Sidebar/Sidebar";
import { useTheme } from "../../../contextAPI/ThemeContext";
import { SearchContext } from "../../../contextAPI/SearchContext";
import Pagination from "../../Pagination/Pagination";
import axios from "axios";
import "semantic-ui-css/semantic.min.css";
import Checkbox from "@mui/material/Checkbox";
import * as XLSX from "xlsx";
import { apiConfig } from "../../../config/apiConfig";

// Primary base (accounts dashboard). If files are already full URLs, we won't prepend this.
const BaseUrl = apiConfig.imageBaseUrl;
const ActivityContainer = styled.div`
  padding: 20px;
  background-color: ${({ theme }) => theme.backgroundColor};
  color: ${({ theme }) => theme.textColor};
  border-radius: 12px;
  box-shadow: 0px 5px 15px rgba(0, 0, 0, 0.1);
  min-height: 100vh;
`;

const ActionButton = styled(Button)`
  background-color: ${({ theme }) => theme.buttonBgColor};
  color: white;
  border-radius: 20px;
  border: none;
  transition: background-color 0.3s;

  &:hover {
    background-color: ${({ theme }) => theme.buttonHoverBgColor};
  }
`;

const TitleContainer = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 20px;
  padding: 20px;
  background-color: ${({ theme }) => theme.backgroundColor};
  color: ${({ theme }) => theme.textColor};
  border-radius: 12px;
  box-shadow: 0px 5px 15px rgba(0, 0, 255, 0.1);
`;

const TableWrapper = styled.div`
  width: 100%;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;

  @media (max-width: 1200px) {
    margin: 0 -20px;
    padding: 0 20px;
  }

  table {
    min-width: 100%;

    @media (max-width: 768px) {
      font-size: 12px;

      th,
      td {
        padding: 8px !important;
      }
    }

    @media (max-width: 600px) {
      font-size: 11px;

      th,
      td {
        padding: 6px !important;
      }
    }
  }
`;
const TadaStatus = () => {
  const { theme } = useTheme();
  const { isSidebarOpen } = useContext(SidebarContext);
  const { user } = useAuth();
  const approverName =
    user?.name || user?.username || user?.email || user || "Approver";
  const [sortConfig, setSortConfig] = useState({ key: null, direction: null });
  const [serviceCalls, setServiceCalls] = useState([]);
  const [selectedCall, setSelectedCall] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;
  const [filteredByDate, setFilteredByDate] = useState(false);
  const [dateRange, setDateRange] = useState([null, null]);
  const { searchTerm } = useContext(SearchContext);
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

  const derivePaymentStatus = (paymentStatus, claimStatus) => {
    // Always default to "unpaid" on page load
    // Payment status should only change through user action in the UI, never from backend on refresh
    return "unpaid";
  };

  useEffect(() => {
    fetchApprovedTadaClaims(); // Load only manager-approved TADA claims on initial load
  }, []);

  const fetchServiceCalls = async () => {
    setLoading(true);

    try {
      axios.get(`${apiConfig.baseURL}/clear-cache`).catch(() => {});

      const apiUrl = `${apiConfig.baseURL}${apiConfig.endpoints.getTadaClaims}`;
      console.log("Fetching from API:", apiUrl);

      const response = await axios.get(apiUrl);

      if (Array.isArray(response.data)) {
        const normalizedData = response.data.map((item) => {
          // Extract manager name, removing any (ID: X) suffix
          const managerName = (item.ManagerName || item.manager_name || "")
            .replace(/\s*\(ID:.*\)\s*$/g, "")
            .trim();

          return {
            id: item.TadaID,
            service_id: item.ServiceCallID,
            technician_id: String(item.TechnicianID),
            technician_name: item.TechnicianName,
            visit_date: item.VisitDate,
            created_date: item.CreatedAt,
            value: item.TotalAmount,
            remarks: item.Remarks,
            call_station_status: item.StationType,
            claim_status: item.ClaimStatus,
            photourl: item.PhotoURL || "[]",
            billFile: item.billFile || item.BillFile || null,
            manager_name: managerName || "-",
            sap_doc_number:
              item.SAPDocNumber ||
              item.sap_doc_number ||
              item.JournalDocEntry ||
              item.journal_doc_entry ||
              "-",
            approved_by:
              item.ApprovedBy ||
              item.approved_by_name ||
              managerName ||
              item.AccountsName ||
              item.accounts_name ||
              "-",
            approval_date:
              item.ApprovalDate ||
              item.AccountsApprovedAt ||
              item.accounts_approved_at ||
              item.ManagerApprovedAt ||
              item.manager_approved_at ||
              null,
            payment_status: derivePaymentStatus(
              item.PaymentStatus || item.payment_status,
              item.ClaimStatus,
            ),
             gl_code: item.gl_code || item.GLCode || "-",
          };
        });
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
    axios.get(`${apiConfig.baseURL}/clear-cache`).catch(() => {});

    const response = await axios.get(
      `${apiConfig.baseURL}${apiConfig.endpoints.getApprovedTadaClaims}`,
    );

    if (Array.isArray(response.data)) {
      const normalizedData = response.data.map((item) => {
        const managerName = (item.ManagerName || item.manager_name || "")
          .replace(/\s*\(ID:.*\)\s*$/g, "")
          .trim();

        const glCode = item.GLCode || item.gl_code || "-";

        return {
          id: item.TadaID || item.id,
          service_id: item.ServiceCallID || item.service_call_id,
          technician_id: String(item.TechnicianID || item.technician_id),
          technician_name: item.TechnicianName || item.technician_name,
          visit_date: item.VisitDate || item.visit_date,
          created_date: item.CreatedAt || item.created_at,
          value: item.TotalAmount || item.total_amount,
          remarks: item.Remarks || item.remarks,
          call_station_status: item.StationType || item.station_type,
          claim_status: item.ClaimStatus || item.claim_status,
          source_db: item.SourceDB || item.source_db || "cdcsl_live",
          photourl: item.PhotoURL || item.photo_url || "[]",
          billFile: item.billFile || item.BillFile || null,
          manager_name: managerName || "-",
          sap_doc_number:
            item.ApprovalJournalEntry ||
            item.approval_journal_entry ||
            item.JournalDocEntry ||
            item.journal_doc_entry ||
            "-",
          approved_by:
            item.ApprovedBy ||
            item.approved_by_name ||
            managerName ||
            "-",
          approval_date:
            item.ManagerApprovedAt ||
            item.manager_approved_at ||
            item.AccountsApprovedAt ||
            item.accounts_approved_at ||
            null,
          payment_status: item.PaymentStatus || item.payment_status || "unpaid",
          gl_code: glCode,
          approval_journal_created: item.ApprovalJournalEntry || item.approval_journal_entry ? true : false,
          utr_number: item.utr_number || null,
          payment_journal_entry: item.payment_journal_entry || item.PaymentJournalEntry || null,
          payment_id: item.payment_id || item.PaymentID || null,
          bank_account: item.bank_account || item.BankAccount || null,
        };
      });

      // ADD THIS LOGGING
      console.log("Normalized Data - Sample Claims:");
      console.table(normalizedData.slice(0, 5).map(c => ({
        ID: c.id,
        Technician: c.technician_name,
        PaymentStatus: c.payment_status,
        ClaimStatus: c.claim_status,
        GLCode: c.gl_code,
        Amount: c.value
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
const fetchBankAccounts = async () => {
  setLoadingBanks(true);
  try {
    const response = await axios.get(
      `${apiConfig.baseURL}${apiConfig.endpoints.getBankAccounts}`,
      { timeout: 15000 }
    );

    if (response.data.success) {
      // Add hardcoded test bank if not already in the list
      let banksData = response.data.data || [];

      console.log("banksData", banksData)
      const hasTestBank = banksData.some(b => b.code === '26513' || b.value === '26513');
      
      if (!hasTestBank) {
        banksData.push({
          code: '26513',
          value: '26513',
          name: 'test bank tada meghana',
          label: '26513 - test bank tada meghana'
        });
      }
      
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
    setPendingPaymentTada(tada);
    setUtrInput("");
    setSelectedBank("");
    setUtrModalOpen(true);
    
    // Fetch bank accounts when modal opens
    if (bankAccounts.length === 0) {
      await fetchBankAccounts();
    }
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
    await axios.post(
      `${apiConfig.baseURL}${apiConfig.endpoints.updatePaymentStatus}`,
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

// Handle UTR modal submission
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
  
  setUtrModalOpen(false);
  const loadingToast = toast.loading('Creating outgoing payment in SAP...');

  try {
    // Validate GL Code
    if (!tada.gl_code || tada.gl_code === '-') {
      toast.dismiss(loadingToast);
      toast.error('GL Code is required to create payment');
      
      // Revert status change
      setServiceCalls((prev) =>
        prev.map((item) =>
          item.id === tada.id
            ? { ...item, payment_status: 'unpaid' }
            : item
        )
      );
      return;
    }

    const parsedAmount = parseFloat(tada.total_amount || tada.value);

    if (!parsedAmount || parsedAmount <= 0) {
      toast.dismiss(loadingToast);
      toast.error('Invalid amount for payment');
      
      // Revert status change
      setServiceCalls((prev) =>
        prev.map((item) =>
          item.id === tada.id
            ? { ...item, payment_status: 'unpaid' }
            : item
        )
      );
      return;
    }

    // Get today's date in YYYY-MM-DD format
    const today = new Date().toISOString().split('T')[0];

    // Get selected bank details and map to GL codes
    const selectedBankAccount = bankAccounts.find(b => b.code === selectedBank || b.value === selectedBank);
    const bankAccountCode = selectedBankAccount?.code || selectedBankAccount?.value || selectedBank;
    const bankName = selectedBankAccount?.name || selectedBankAccount?.label || `Account ${selectedBank}`;

    // MAP BANK ACCOUNT TO GL CODES
    let bankGLCode = '-';
    if (bankAccountCode === '10030' || bankName.includes('ICICI')) {
      bankGLCode = '31207';  // ICICI Bank A/c
    } else if (bankAccountCode === 'ashva' || bankName.includes('Ashva')) {
      bankGLCode = '31212';  // Ashva Control a/c
    } else if (bankAccountCode === 'ubi' || bankName.includes('UBI')) {
      bankGLCode = '31211';  // UBI A/C
    } else if (bankAccountCode === '26513' || bankName.includes('test bank tada meghana')) {
      bankGLCode = '31207';  // Test Bank TADA Meghana
    }

    if (bankGLCode === '-') {
      toast.dismiss(loadingToast);
      toast.error('Unknown bank account selected');
      setServiceCalls((prev) =>
        prev.map((item) =>
          item.id === tada.id
            ? { ...item, payment_status: 'unpaid' }
            : item
        )
      );
      return;
    }

    console.log('Selected Bank:', { accountCode: bankAccountCode, glCode: bankGLCode, name: bankName });

    // Create SAP B1 Vendor Payment - CORRECTED PAYLOAD
    const paymentPayload = {
      // Required fields for cdcsl_live database
      database: 'cdcsl_live',            // Post to cdcsl_live
      glCode: bankGLCode,                // GL Account code (31207, 31212, or 31211)
      accountName: tada.technician_name, // Technician name in account name
      amount: parsedAmount,              // Payment amount
      remarks: utrNumber,                // UTR Number stored in remarks
      docRemarks: `ServiceCallID: ${tada.service_id || tada.service_call_id || tada.serviceCallId || tada.id} | Amount: ₹${parsedAmount.toFixed(2)}`,
      
      // Additional reference fields
      cardCode: '73606',                 // Vendor code
      docDate: today,                    // TODAY'S DATE (REQUIRED)
      dueDate: today,                    // Same as docDate
      docCurrency: 'INR',
      
      // For reference/logging
      tadaId: tada.id,
      technicianName: tada.technician_name,
      service_call_id: tada.service_id || tada.service_call_id || tada.serviceCallId || tada.id,
      bankAccount: bankAccountCode,      // Bank account code
      bankName: bankName,                // Bank name for reference
    };

    console.log('Creating SAP Vendor Payment:', paymentPayload);
    console.log('Service Call ID being sent:', paymentPayload.service_call_id);

    const paymentResponse = await axios.post(
      `${apiConfig.baseURL}${apiConfig.endpoints.submitVendorPayment}`,
      paymentPayload,
      { timeout: 30000 }
    );

    toast.dismiss(loadingToast);

    if (paymentResponse.data.success) {
      const { paymentId, docEntry, docNum } = paymentResponse.data.data;

      // Update payment status in backend (if you have this endpoint)
      await axios.post(
        `${apiConfig.baseURL}${apiConfig.endpoints.updatePaymentStatus}`,
        {
          tadaId: tada.id,
          paymentStatus: 'paid',
          paymentJournalEntry: docEntry,
          paymentId: paymentId,
          utrNumber: utrNumber,
          bankAccount: selectedBank,
          claim_status: 'paid'
        }
      );

      toast.success(
        `Payment Posted to SAP!\n\n` +
        `Payment ID: ${paymentId}\n` +
        `UTR: ${utrNumber}\n` +
        `Document Entry: ${docEntry}\n` +
        `Document Number: ${docNum}\n` +
        `Technician: ${tada.technician_name}\n` +
        `Service Call: ${tada.service_id}\n` +
        `GL Account: ${tada.gl_code}\n` +
        `Bank: ${bankName}\n` +
        `Amount: ₹${parsedAmount.toFixed(2)}`,
        { duration: 6000 }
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
                utr_number: utrNumber,
                bank_account: selectedBank
              }
            : item
        )
      );

      // Refresh data
      setTimeout(() => {
        console.log(`Refreshing table data after payment for TADA ${tada.id}...`);
        fetchApprovedTadaClaims();
      }, 1000);
    }
  } catch (error) {
    console.error('Error creating vendor payment:', error);
    toast.dismiss(loadingToast);

    const errorMsg = error.response?.data?.message || error.message || 'Failed to create payment';
    toast.error(`Payment Failed: ${errorMsg}`, { duration: 6000 });

    // Revert status change on error
    setServiceCalls((prev) =>
      prev.map((item) =>
        item.id === tada.id
          ? { ...item, payment_status: 'unpaid' }
          : item
      )
    );
  }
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

  setApprovingIds((prev) => new Set(prev).add(tada.id));
  const loadingToast = toast.loading("Processing approval...");

  // Define processingToast outside try block so catch can access it
  let processingToast;

  try {
    // Get employeeId and user info
    const employeeId =
      localStorage.getItem("employeeId") ||
      sessionStorage.getItem("employeeId");
    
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
      toast.dismiss(loadingToast);
      toast.error("Employee ID not found. Please log in again.");
      return;
    }

    // Prepare approval payload
    const approvalPayload = {
      ...tada,
      approved_by_user: loggedInUser,
      approved_by_employee_id: employeeId,
      approved_by_name: loggedInUserName,
    };

    // Prepare journal entry data
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    const amount = parseFloat(tada.value || tada.total_amount || 0);

    // SIMULTANEOUS EXECUTION: Send approval request + Fetch GL code + Create journal entry in parallel
    toast.dismiss(loadingToast);
    processingToast = toast.loading("Approving TADA and creating journal entry...");
    const [approveResponse, glCodeResponse] = await Promise.all([
      // Request 1: Approve TADA
      axios.post(
        `${apiConfig.baseURL}${apiConfig.endpoints.approveTada}`,
        approvalPayload,
        { timeout: 30000 }
      ),
      // Request 2: Fetch GL code
      axios.get(
        `${apiConfig.baseURL}/getTechnicianGLCode/${tada.technician_id}`,
        { timeout: 10000 }
      ).catch(glCodeError => {
        console.warn(`Failed to fetch GL code:`, glCodeError.message);
        return null;
      })
    ]);

    console.log("Approval successful:", approveResponse.data);

    // Determine GL code
    let gl_code = '-';
    if (glCodeResponse?.data?.data?.gl_code) {
      gl_code = glCodeResponse.data.data.gl_code;
      console.log(`Fetched GL Code for Technician ${tada.technician_id}:`, gl_code);
    } else {
      gl_code = approveResponse.data.details?.[0]?.gl_code || tada.gl_code || '-';
      console.log(`Using fallback GL Code:`, gl_code);
    }

    console.log("Using GL Code:", gl_code);

    // BUILD JOURNAL ENTRY PAYLOAD
    const journalEntry1Payload = {
      tadaId: tada.id,                       // Add TADA ID for backend
      technicianName: tada.technician_name,
      glCode: gl_code,
      amount: amount,
      ReferenceDate: today,
      DueDate: today,
      TaxDate: today,
      Memo: `TADA Approval - ${tada.technician_name} - SC ${tada.service_id}`,
      Reference: `TADA-${tada.id}`,
      JournalEntryLines: [
        {
          AccountCode: "36512",              // Technician's GL Code (DEBIT)
          Debit: amount,
          Credit: 0,
          ShortName: tada.technician_name,
          LineMemo: `TADA - ${tada.technician_name} - Approved by ${loggedInUserName} (EmpID: ${employeeId})`,
          BPLID: 1
        },
        {
          AccountCode: "26513",                // Payable/Liability Account (CREDIT)
          Debit: 0,
          Credit: amount,
          ShortName: tada.technician_name,
          LineMemo: `TADA Payable - ${tada.technician_name}`,
          BPLID: 1
        }
      ]
    };

    console.log("Journal Entry 1 Payload:", JSON.stringify(journalEntry1Payload, null, 2));

    // Create journal entry
    const journalResponse = await axios.post(
      `${apiConfig.baseURL}${apiConfig.endpoints.createTadaJournalEntry}`,
      journalEntry1Payload,
      { 
        timeout: 30000,
        headers: {
          'Content-Type': 'application/json'
        }
      }
    );

    console.log("Journal Entry 1 Response:", JSON.stringify(journalResponse.data, null, 2));

    // Extract DocEntry from backend response - try multiple paths
    let sapDocEntry = null;
    
    // Try different response formats
    if (journalResponse.data?.data?.DocEntry) {
      sapDocEntry = journalResponse.data.data.DocEntry;
      console.log("Found DocEntry in data.data:", sapDocEntry);
    } else if (journalResponse.data?.DocEntry) {
      sapDocEntry = journalResponse.data.DocEntry;
      console.log("Found DocEntry in direct response:", sapDocEntry);
    } else if (journalResponse.data?.data?.sapDocEntry) {
      sapDocEntry = journalResponse.data.data.sapDocEntry;
      console.log("Found sapDocEntry in data.data:", sapDocEntry);
    } else if (journalResponse.data?.sapDocEntry) {
      sapDocEntry = journalResponse.data.sapDocEntry;
      console.log("Found sapDocEntry in direct response:", sapDocEntry);
    }

    if (!sapDocEntry) {
      console.error("No DocEntry found in response:", journalResponse.data);
      throw new Error("No SAP Doc Entry returned from journal entry creation");
    }

    console.log("Using SAP DocEntry:", sapDocEntry);

    // TODO: Update database with journal entry details (commented out for now)
    // await axios.post(
    //   `${apiConfig.baseURL}/update-tada-approval-journal`,
    //   {
    //     tada_id: tada.id,
    //     sap_doc_entry: sapDocEntry,
    //     approval_journal_created: true,
    //     approved_by_employee_id: employeeId,
    //     approved_by_name: loggedInUserName,
    //     gl_code: gl_code,
    //     claim_status: "unpaid",
    //   }
    // );

    // console.log("Database updated with SAP doc entry");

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
            }
          : item,
      ),
    );

    // Show success toast
    toast.dismiss(processingToast);
    toast.success(
      (t) => (
        <div style={{ textAlign: 'left', fontSize: '14px', lineHeight: '1.6' }}>
          <div style={{ fontWeight: 'bold', marginBottom: '8px' }}>Approval Complete!</div>
          <div>Approved by: {loggedInUserName}</div>
          <div>GL Code: {gl_code}</div>
          <div style={{ fontWeight: 'bold', color: '#52c41a' }}>SAP Doc Entry: {sapDocEntry}</div>
        </div>
      ),
      { duration: 6000 }
    );

    // NOTE: Do NOT refresh data immediately after approval
    // The UI is already updated locally with the correct payment_status: "unpaid"
    // Refreshing would overwrite with potentially stale backend data

  } catch (error) {
    console.error("Error during approval:", error);
    toast.dismiss(processingToast);

    let errorMsg = "Failed to approve record";
    
    // Better error handling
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
    
    // Log detailed error for debugging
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
  }
};

// 2. PAYMENT JOURNAL ENTRY (Clearing Liability)


  const handleReject = async (tada) => {
    if (!tada) {
      toast.error("Invalid record");
      return;
    }

    // Ask for rejection reason
    const rejectionReason = window.prompt(
      "Enter rejection reason (optional):",
      "",
    );
    if (rejectionReason === null) {
      // User cancelled
      return;
    }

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
        `${apiConfig.baseURL}${apiConfig.endpoints.rejectTada}`,
      );
      console.log("Rejection Payload:", payload);

      const rejectResponse = await axios.post(
        `${apiConfig.baseURL}${apiConfig.endpoints.rejectTada}`,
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

    const recordsToApprove = filteredData.filter((item) =>
      selectedRowIds.includes(item.id),
    );
    const approvableRecords = recordsToApprove.filter(
      (item) =>
        item.claim_status !== "manager_approved" &&
        item.claim_status !== "accounts_approved" &&
        item.claim_status !== "paid" &&
        item.claim_status !== "manager_rejected" &&
        item.claim_status !== "accounts_rejected",
    );

    if (approvableRecords.length === 0) {
      toast.error("No pending records selected for approval");
      return;
    }

    const confirmApprove = window.confirm(
      `Are you sure you want to approve ${approvableRecords.length} record(s)?`,
    );

    if (!confirmApprove) return;

    toast.loading(`Approving ${approvableRecords.length} records...`);

    let successCount = 0;
    let failCount = 0;

    for (const tada of approvableRecords) {
      setApprovingIds((prev) => new Set(prev).add(tada.id));

      try {
        // Get logged-in user info
        const loggedInUser =
          user || JSON.parse(sessionStorage.getItem("user") || "{}");
        const userId = sessionStorage.getItem("userId") || "unknown";

        const payload = {
          ...tada,
          approved_by_user: loggedInUser,
          approved_by_user_id: userId,
          approved_by_name: approverName,
        };

        const approveResponse = await axios.post(
          `${apiConfig.baseURL}${apiConfig.endpoints.approveTada}`,
          payload,
        );

        try {
          const amount = Number(tada.value) || 0;
          const today = new Date().toISOString().split("T")[0];

          const journalPayload = {
            database: "cdcsl_live", // Specify the live database
            ReferenceDate: today,
            Memo: `TADA Claim - ${tada.technician_name || "Technician"} - Service ID: ${tada.service_id || "N/A"}`,
            technician_id: tada.technician_id,
            amount: amount,
            JournalEntryLines: [
              {
                AccountCode: "36512", // TADA
                Debit: amount,
                BPLID: 1,
              },
              {
                AccountCode: "26513", // Bank account
                Credit: amount,
                BPLID: 1,
              },
            ],
          };

          const sapResponse = await axios.post(
            `${apiConfig.baseURL}${apiConfig.endpoints.journalEntries}`,
            journalPayload,
          );

          const sapData = sapResponse.data?.data || sapResponse.data;
          const sapDocEntry = sapData?.JdtNum || sapData?.DocEntry;
          const sapJournalNumber = sapData?.Number;

          // Update table with SAP doc
          setServiceCalls((prev) =>
            prev.map((item) =>
              item.id === tada.id
                ? {
                    ...item,
                    approved_by: approverName,
                    approved_by_employee_id: employeeId,
                    claim_status: "completed",
                    approval_date: new Date().toISOString(),
                    payment_status: "unpaid",
                    sap_doc_number: sapDocEntry, // This maps to approval_journal_entry
                    approval_journal_entry: sapDocEntry, // Use correct DB field name
                    approval_journal_created: true,
                  }
                : item,
            ),
          );
          // Save to database
          try {
            await axios.post(
              `${apiConfig.baseURL}${apiConfig.endpoints.updateTadaSapDoc}`,
              {
                tadaId: tada.id,
                sapDocEntry: sapDocEntry,
                journalNumber: sapJournalNumber,
              },
            );
          } catch (dbError) {
            console.error("DB save failed:", dbError.message);
          }

          successCount++;
        } catch (sapError) {
          console.error("SAP Error Status:", sapError.response?.status);
          console.error("SAP Error Data:", sapError.response?.data);
          failCount++;
        }
      } catch (error) {
        console.error("Error approving record:", error);
        failCount++;
      } finally {
        setApprovingIds((prev) => {
          iew;
          const newSet = new Set(prev);
          newSet.delete(tada.id);
          return newSet;
        });
      }
    }

    toast.dismiss();

    if (successCount > 0) {
      toast.success(
        `Successfully approved ${successCount} record(s) by ${approverName}`,
      );
    }

    if (failCount > 0) {
      toast.error(`Failed to approve ${failCount} record(s)`);
    }

    setSelectedRowIds([]);

    // Refresh data from database
    setTimeout(() => {
      fetchServiceCalls(); // Single call to load all claims
    }, 300);
  };

  // BULK OPERATIONS: Approve + Create JE + Change to Paid + Create Outgoing Payment
  const handleBulkOperations = async () => {
    if (selectedRowIds.length === 0) {
      toast.error("Please select records for bulk operations");
      return;
    }

    const recordsToProcess = filteredData.filter((item) =>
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

    const recordsToProcess = filteredData.filter((item) =>
      selectedRowIds.includes(item.id),
    );

    const processableRecords = recordsToProcess.filter(
      (item) =>
        (item.claim_status === "manager_approved" ||
          item.claim_status === "accounts_approved") &&
        item.payment_status !== "paid",
    );

    setBulkOperationModalOpen(false);
    const loadingToast = toast.loading(
      `Processing ${processableRecords.length} records...`,
    );

    let successCount = 0;
    let failCount = 0;
    const errors = [];

    for (const tada of processableRecords) {
      try {
        // Validate GL Code
        if (!tada.gl_code || tada.gl_code === "-") {
          errors.push(`TADA ${tada.id}: Missing GL Code`);
          failCount++;
          continue;
        }

        const parsedAmount = parseFloat(tada.total_amount || tada.value);
        if (!parsedAmount || parsedAmount <= 0) {
          errors.push(`TADA ${tada.id}: Invalid amount`);
          failCount++;
          continue;
        }

        const today = new Date().toISOString().split("T")[0];

        // Get bank GL code
        const selectedBankAccount = bankAccounts.find(
          (b) => b.code === bulkSelectedBank || b.value === bulkSelectedBank,
        );
        const bankAccountCode =
          selectedBankAccount?.code ||
          selectedBankAccount?.value ||
          bulkSelectedBank;
        const bankName =
          selectedBankAccount?.name ||
          selectedBankAccount?.label ||
          `Account ${bulkSelectedBank}`;

        let bankGLCode = "-";
        if (bankAccountCode === "10030" || bankName.includes("ICICI")) {
          bankGLCode = "31207";
        } else if (bankAccountCode === "ashva" || bankName.includes("Ashva")) {
          bankGLCode = "31212";
        } else if (bankAccountCode === "ubi" || bankName.includes("UBI")) {
          bankGLCode = "31211";
        } else if (
          bankAccountCode === "26513" ||
          bankName.includes("test bank tada meghana")
        ) {
          bankGLCode = "31207";
        }

        if (bankGLCode === "-") {
          errors.push(`TADA ${tada.id}: Unknown bank account`);
          failCount++;
          continue;
        }

        // STEP 1: Create Outgoing Payment in SAP
        const vendorPaymentPayload = {
          DocDate: today,
          TaxDate: today,
          DocDueDate: today,
          CardCode: "V99999",
          CardName: tada.technician_name || "Technician",
          CashAccount: bankGLCode,
          CashSum: parsedAmount,
          Remarks: `TADA Payment - ${tada.technician_name} - UTR: ${bulkUtrInput}`,
          PaymentAccounts: [
            {
              AccountCode: "26513",
              SumPaid: parsedAmount,
            },
          ],
        };

        const paymentResponse = await axios.post(
          `${apiConfig.baseURL}${apiConfig.endpoints.submitVendorPayment}`,
          vendorPaymentPayload,
          { timeout: 30000 },
        );

        const paymentId =
          paymentResponse.data?.data?.DocEntry ||
          paymentResponse.data?.DocEntry;
        const paymentDocNum =
          paymentResponse.data?.data?.DocNum || paymentResponse.data?.DocNum;

        if (!paymentId) {
          errors.push(`TADA ${tada.id}: No payment ID returned`);
          failCount++;
          continue;
        }

        // STEP 2: Update database with payment status
        try {
          await axios.post(
            `${apiConfig.baseURL}${apiConfig.endpoints.updatePaymentStatus}`,
            {
              tadaId: tada.id,
              paymentStatus: "paid",
              utrNumber: bulkUtrInput,
              paymentJournalEntry: paymentDocNum,
              paymentId: paymentId,
              bankAccount: bankAccountCode,
              claim_status: "paid",
            },
          );
        } catch (dbError) {
          console.warn(`Database update failed for TADA ${tada.id}:`, dbError);
        }

        // STEP 3: Update UI
        setServiceCalls((prev) =>
          prev.map((item) =>
            item.id === tada.id
              ? {
                  ...item,
                  payment_status: "paid",
                  claim_status: "paid",
                  utr_number: bulkUtrInput,
                  payment_journal_entry: paymentDocNum,
                  payment_id: paymentId,
                  bank_account: bankAccountCode,
                }
              : item,
          ),
        );

        successCount++;
      } catch (error) {
        console.error(`Error processing TADA ${tada.id}:`, error);
        const errorMsg =
          error.response?.data?.error?.message?.value ||
          error.response?.data?.message ||
          error.message ||
          "Unknown error";
        errors.push(`TADA ${tada.id}: ${errorMsg}`);
        failCount++;
      }
    }

    toast.dismiss(loadingToast);

    if (successCount > 0) {
      toast.success(
        `Successfully processed ${successCount} payment(s)!\nUTR: ${bulkUtrInput}\nBank: ${bulkSelectedBank}`,
        { duration: 6000 },
      );
    }

    if (failCount > 0) {
      toast.error(
        (
          <div style={{ maxHeight: "200px", overflowY: "auto" }}>
            <div style={{ fontWeight: "bold" }}>
              Failed to process {failCount} record(s):
            </div>
            {errors.map((err, idx) => (
              <div key={idx} style={{ fontSize: "12px", marginTop: "4px" }}>
                • {err}
              </div>
            ))}
          </div>
        ),
        { duration: 10000 },
      );
    }

    setSelectedRowIds([]);
    setBulkUtrInput("");
    setBulkSelectedBank("");

    // Refresh table
    setTimeout(() => {
      fetchApprovedTadaClaims();
    }, 1000);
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
      if (statusFilter === "approved") {
        const isApproved = [
          "manager_approved",
          "accounts_approved",
          "paid",
        ].includes(status);
        if (!isApproved) return false;
      } else if (statusFilter === "rejected") {
        const isRejected = [
          "manager_rejected",
          "accounts_rejected",
        ].includes(status);
        if (!isRejected) return false;
      } else if (statusFilter === "pending") {
        const isPending = ![
          "manager_approved",
          "accounts_approved",
          "paid",
          "manager_rejected",
          "accounts_rejected",
        ].includes(status);
        if (!isPending) return false;
      }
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
    const selectableIds = currentData
      .filter(
        (tada) =>
          tada.claim_status !== "manager_approved" &&
          tada.claim_status !== "accounts_approved" &&
          tada.claim_status !== "paid" &&
          tada.claim_status !== "manager_rejected" &&
          tada.claim_status !== "accounts_rejected",
      )
      .map((tada) => tada.id);

    if (selectedRowIds.length === selectableIds.length) {
      setSelectedRowIds([]);
    } else {
      setSelectedRowIds(selectableIds);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "waiting":
        return "orange";
      case "manager_approved":
        return "blue";
      case "manager_rejected":
        return "red";
      case "accounts_approved":
        return "teal";
      case "accounts_rejected":
        return "red";
      case "paid":
        return "green";
      default:
        return "grey";
    }
  };

  // Extract just the filename from a full URL or path string
  const extractFilename = (str) => {
    if (!str) return "";
    // If it's a full URL, extract the filename after the last /
    if (str.startsWith("http")) {
      try {
        const url = new URL(str);
        const parts = url.pathname.split("/");
        return decodeURIComponent(parts[parts.length - 1]);
      } catch {
        return str.split("/").pop() || str;
      }
    }
    return str;
  };

  const buildFileUrl = (file) => {
    if (!file) return null;

    let raw = "";
    if (typeof file === "string") {
      raw = file;
    } else if (typeof file === "object") {
      raw = file.url || file.name || "";
    }
    if (!raw) return null;

    // Always extract filename and reconstruct with correct BaseUrl
    const filename = extractFilename(raw);
    if (!filename) return null;

    return `${BaseUrl}${encodeURI(filename)}`;
  };

  const getFileList = (tada) => {
    const files = [];

    // Prefer billFile (as used in service dashboard) if present
    if (tada.billFile) {
      try {
        const parsed =
          typeof tada.billFile === "string"
            ? JSON.parse(tada.billFile)
            : tada.billFile;

        if (Array.isArray(parsed)) {
          parsed.forEach((f) => {
            const url = buildFileUrl(f);
            if (url) files.push({ url, name: f.name || f });
          });
        } else if (parsed.url && parsed.name) {
          // Handle billFile object with url and name properties
          let fileNames = parsed.name;
          let fileUrl = parsed.url;

          // If name is a JSON string like '["file1.jpg", "file2.pdf"]', parse it
          let fileNameArray = [];
          if (typeof fileNames === "string" && fileNames.startsWith("[")) {
            try {
              fileNameArray = JSON.parse(fileNames);
              if (!Array.isArray(fileNameArray)) {
                fileNameArray = [fileNames];
              }
            } catch (e) {
              console.warn("Failed to parse billFile.name:", fileNames);
              fileNameArray = [fileNames];
            }
          } else if (Array.isArray(fileNames)) {
            fileNameArray = fileNames;
          } else {
            fileNameArray = [fileNames];
          }

          // Always use correct BaseUrl for individual file entries
          fileNameArray.forEach((fileName) => {
            if (fileName && typeof fileName === "string") {
              const cleanFileName = fileName.trim();
              const individualUrl = `${BaseUrl}${encodeURI(cleanFileName)}`;
              files.push({ url: individualUrl, name: cleanFileName });
            }
          });
        } else {
          const url = buildFileUrl(parsed);
          if (url) files.push({ url, name: parsed.name || parsed });
        }
      } catch (e) {
        const url = buildFileUrl(tada.billFile);
        if (url) files.push({ url, name: tada.billFile });
      }
    }

    // Fallback to PhotoURL filenames array
    if (tada.photourl) {
      try {
        const parsed = JSON.parse(tada.photourl);
        if (Array.isArray(parsed)) {
          parsed.forEach((f) => {
            const url = buildFileUrl(f);
            if (url) files.push({ url, name: f });
          });
        }
      } catch {
        /* ignore parse errors */
      }
    }

    return files;
  };

  const hasFiles = (tada) => getFileList(tada).length > 0;

  const exportToExcel = () => {
    const rowsToExport =
      selectedRowIds.length > 0
        ? currentData.filter((item) => selectedRowIds.includes(item.id))
        : currentData;

    if (rowsToExport.length === 0) {
      toast.error("No data available to export");
      return;
    }

    const formattedData = rowsToExport.map((row) => {
      const newRow = { ...row };
      try {
        const files = JSON.parse(row.photourl);

        files.forEach((file, index) => {
          const fullUrl = `${BaseUrl}${encodeURI(file)}`;
          newRow[`photourl_${index + 1}`] = `${fullUrl}`;
        });

        // Optionally remove the original photourl column
        delete newRow.photourl;
      } catch (err) {
        // Ignore parse errors
      }

      return newRow;
    });

    const worksheet = XLSX.utils.json_to_sheet(formattedData, {
      cellFormula: true,
    });

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "ExportedData");

    // Generate filename with current date in DD-MM-YYYY format
    const currentDate = new Date();
    const day = String(currentDate.getDate()).padStart(2, "0");
    const month = String(currentDate.getMonth() + 1).padStart(2, "0");
    const year = currentDate.getFullYear();
    const formattedDate = `${day}-${month}-${year}`;
    const fileName = `TADA_Claims_expenses_${formattedDate}.xlsx`;

    XLSX.writeFile(workbook, fileName);
    toast.success(`Exported ${rowsToExport.length} rows successfully`);
  };

  return (
    <ThemeProvider theme={theme}>
      <Toaster
        position="top-right"
        toastOptions={{
          success: {
            style: {
              background: "#10b981",
              color: "#fff",
            },
            duration: 3000,
          },
          error: {
            style: {
              background: "#ef4444",
              color: "#fff",
            },
            duration: 4000,
          },
        }}
      />
      <Header />
      <Container
        fluid
        style={{
          backgroundColor: theme.backgroundColor,
          color: theme.textColor,
          minHeight: "100vh",
          overflowX: "hidden",
          paddingLeft: isSidebarOpen ? "20px" : "0",
          marginLeft: isSidebarOpen ? "225px" : "0",
          transition: "margin-left 0.3s ease",
        }}
      >
        <Sidebar />
        <ActivityContainer>
          <TitleContainer>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                width: "100%",
              }}
            >
              <div
                style={{ display: "flex", alignItems: "center", gap: "10px" }}
              >
                <span className="total-service-calls">
                  Showing {currentData.length} of {filteredData.length}
                </span>
              </div>
              <div
                style={{ display: "flex", alignItems: "center", gap: "10px" }}
              >
                <ActionButton onClick={fetchApprovedTadaClaims}>
                  Refresh Data
                </ActionButton>
                <Select
                  value={statusFilter}
                  onChange={(value) => setStatusFilter(value)}
                  style={{ width: 150 }}
                  options={[
                    { value: "all", label: "All Status" },
                    { value: "approved", label: "Approved" },
                    { value: "rejected", label: "Rejected" },
                    { value: "pending", label: "Pending" },
                  ]}
                />
                <DatePicker.RangePicker
                  onChange={(dates) => setDateRange(dates)}
                  value={dateRange}
                />
                <ActionButton onClick={handleApplyDateFilter}>
                  Apply
                </ActionButton>
                {filteredByDate && (
                  <ActionButton onClick={clearDateFilter}>Clear</ActionButton>
                )}
                <ActionButton onClick={exportToExcel}>
                  Export to Excel
                </ActionButton>
                {selectedRowIds.length > 0 && (
                  <>
                    <ActionButton
                      onClick={handleMultiApprove}
                      style={{ backgroundColor: "#52c41a" }}
                    >
                      ✓ Approve {selectedRowIds.length} Selected
                    </ActionButton>
                    <ActionButton
                      onClick={handleBulkOperations}
                      style={{ backgroundColor: "#1890ff", marginLeft: "10px" }}
                    >
                      Bulk Payment ({selectedRowIds.length})
                    </ActionButton>
                  </>
                )}
              </div>
            </div>
          </TitleContainer>
          {loading ? (
            <div
              class="loader65"
              style={{
                position: "relative",
                top: "180px",
                left: isSidebarOpen ? "20px" : "40px",
              }}
            ></div>
          ) : (
            <>
              {filteredData.length === 0 ? (
                <div style={{ textAlign: "center", marginTop: "20px" }}>
                  <h3>No data available for this search.</h3>
                </div>
              ) : (
                <TableWrapper>
                  <Table celled sortable>
                    <Table.Header>
                      <Table.Row>
                        <Table.HeaderCell textAlign="center">
                          <Checkbox
                            checked={
                              currentData.length > 0 &&
                              selectedRowIds.length === currentData.length
                            }
                            indeterminate={
                              selectedRowIds.length > 0 &&
                              selectedRowIds.length < currentData.length
                            }
                            onChange={handleSelectAllChange}
                          />
                        </Table.HeaderCell>

                        <Table.HeaderCell
                          sorted={
                            sortConfig.key === "service_id"
                              ? sortConfig.direction
                              : null
                          }
                          onClick={() => handleSort("service_id")}
                        >
                          Service ID
                        </Table.HeaderCell>

                        <Table.HeaderCell
                          sorted={
                            sortConfig.key === "technician_name"
                              ? sortConfig.direction
                              : null
                          }
                          onClick={() => handleSort("technician_name")}
                        >
                          Technician Name
                        </Table.HeaderCell>

                        <Table.HeaderCell
                          sorted={
                            sortConfig.key === "technician_id"
                              ? sortConfig.direction
                              : null
                          }
                          onClick={() => handleSort("technician_id")}
                        >
                          Technician ID
                        </Table.HeaderCell>
                        <Table.HeaderCell
                          sorted={
                            sortConfig.key === "gl_code"
                              ? sortConfig.direction
                              : null
                          }
                          onClick={() => handleSort("gl_code")}
                        >
                          GL Code
                        </Table.HeaderCell>

                        <Table.HeaderCell
                          sorted={
                            sortConfig.key === "visit_date"
                              ? sortConfig.direction
                              : null
                          }
                          onClick={() => handleSort("visit_date")}
                        >
                          Visit Date
                        </Table.HeaderCell>

                        <Table.HeaderCell
                          sorted={
                            sortConfig.key === "created_date"
                              ? sortConfig.direction
                              : null
                          }
                          onClick={() => handleSort("created_date")}
                        >
                          Requested Date
                        </Table.HeaderCell>
                        <Table.HeaderCell>Remarks</Table.HeaderCell>
                        <Table.HeaderCell>Station</Table.HeaderCell>
                        <Table.HeaderCell
                          sorted={
                            sortConfig.key === "value"
                              ? sortConfig.direction
                              : null
                          }
                          onClick={() => handleSort("value")}
                        >
                          Amount
                        </Table.HeaderCell>
                        <Table.HeaderCell
                          sorted={
                            sortConfig.key === "claim_status"
                              ? sortConfig.direction
                              : null
                          }
                          onClick={() => handleSort("claim_status")}
                        >
                          Claim Status
                        </Table.HeaderCell>
                        <Table.HeaderCell
                          sorted={
                            sortConfig.key === "payment_status"
                              ? sortConfig.direction
                              : null
                          }
                          onClick={() => handleSort("payment_status")}
                        >
                          Payment Status
                        </Table.HeaderCell>
                        <Table.HeaderCell>SAP Doc</Table.HeaderCell>
                        <Table.HeaderCell
                          sorted={
                            sortConfig.key === "approval_date"
                              ? sortConfig.direction
                              : null
                          }
                          onClick={() => handleSort("approval_date")}
                        >
                          Approval Date
                        </Table.HeaderCell>
                        <Table.HeaderCell>Receipt</Table.HeaderCell>
                        <Table.HeaderCell>Actions</Table.HeaderCell>
                      </Table.Row>
                    </Table.Header>
                    <Table.Body>
                      {currentData.map((tada) => {
                        const isApproved =
                          tada.approval_journal_created === true ||
                          tada.claim_status === "paid";

                        const isRejected =
                          tada.claim_status === "manager_rejected" ||
                          tada.claim_status === "accounts_rejected";

                        const showApprovedBy = isApproved
                          ? (tada.approved_by || "-")?.replace(
                              /\s*\(ID:.*\)\s*$/,
                              "",
                            )
                          : "-";

                        return (
                          <Table.Row
                            key={tada.id}
                            style={{
                              backgroundColor: isRejected
                                ? "#fde4e4"
                                : isApproved
                                  ? "#d4edda"
                                  : selectedRowIds.includes(tada.id)
                                    ? "#e6f7ff"
                                    : "transparent",
                            }}
                          >
                            <Table.Cell textAlign="center">
                              <Checkbox
                                checked={selectedRowIds.includes(tada.id)}
                                onChange={() =>
                                  handleRowCheckboxChange(tada.id)
                                }
                                disabled={isApproved}
                                style={{
                                  cursor: isApproved
                                    ? "not-allowed"
                                    : "pointer",
                                  opacity: isApproved ? 0.5 : 1,
                                }}
                                title={
                                  isApproved
                                    ? "This claim is already approved"
                                    : ""
                                }
                              />
                            </Table.Cell>

                            <Table.Cell>{tada.service_id}</Table.Cell>
                            <Table.Cell>{tada.technician_name}</Table.Cell>
                            <Table.Cell>{tada.technician_id}</Table.Cell>
                            <Table.Cell>{tada.gl_code || "-"}</Table.Cell>

                            <Table.Cell>
                              {tada.visit_date
                                ? new Date(tada.visit_date).toLocaleDateString(
                                    "en-GB",
                                  )
                                : "-"}
                            </Table.Cell>

                            <Table.Cell>
                              {tada.created_date
                                ? new Date(
                                    tada.created_date,
                                  ).toLocaleDateString("en-GB")
                                : "-"}
                            </Table.Cell>

                            <Table.Cell>{tada.remarks || "-"}</Table.Cell>
                            <Table.Cell>{tada.call_station_status}</Table.Cell>
                            <Table.Cell>{tada.value}</Table.Cell>

                            <Table.Cell>
                              <Label
                                color={getStatusColor(tada.payment_status === "paid" ? "paid" : tada.claim_status)}
                                size="small"
                              >
                                {tada.payment_status === "paid" ? "paid" : (tada.claim_status || "Unknown")}
                              </Label>
                            </Table.Cell>

                            <Table.Cell>
                              <select
                                value={
                                  tada.payment_status
                                    ? tada.payment_status.toLowerCase()
                                    : "unpaid"
                                }
                                onChange={(e) => {
                                  const newStatus = e.target.value;
                                  handlePaymentStatusChange(tada, newStatus);
                                }}
                                disabled={!isApproved || approvingIds.has(tada.id) || tada.payment_status === "paid"} // Disable if: not approved, approving in progress, or already paid
                                style={{
                                  padding: "6px 12px",
                                  borderRadius: 6,
                                  border: "1px solid #d9d9d9",
                                  fontSize: "14px",
                                  cursor: isApproved && !approvingIds.has(tada.id) && tada.payment_status !== "paid"
                                    ? "pointer"
                                    : "not-allowed",
                                  backgroundColor: isApproved && !approvingIds.has(tada.id) && tada.payment_status !== "paid"
                                    ? "white"
                                    : tada.payment_status === "paid"
                                      ? "#f6ffed"
                                      : "#f5f5f5",
                                  color: isApproved && !approvingIds.has(tada.id) && tada.payment_status !== "paid" ? "#000" : "#999",
                                  opacity: isApproved && !approvingIds.has(tada.id) && tada.payment_status !== "paid" ? 1 : 0.6,
                                  fontWeight:
                                    tada.payment_status === "paid"
                                      ? "600"
                                      : "400",
                                  transition: "all 0.3s ease",
                                }}
                              >
                                <option value="unpaid">Unpaid</option>
                                <option value="paid">Paid</option>
                              </select>
                            </Table.Cell>
                            <Table.Cell>
                              {(() => {
                                // If sap_doc_number is a comma-separated list, show the last entry
                                if (tada.sap_doc_number && typeof tada.sap_doc_number === 'string' && tada.sap_doc_number.includes(',')) {
                                  const parts = tada.sap_doc_number.split(',').map(s => s.trim()).filter(Boolean);
                                  return parts[parts.length - 1] || '-';
                                }
                                // If sap_doc_number is a number or non-empty string
                                if (tada.sap_doc_number && tada.sap_doc_number !== '-') {
                                  return tada.sap_doc_number;
                                }
                                // Fallback to sapDocEntry or '-'
                                return tada.sapDocEntry || '-';
                              })()}
                            </Table.Cell>
                            <Table.Cell>
                              {tada.approval_date
                                ? new Date(
                                    tada.approval_date,
                                  ).toLocaleDateString("en-GB")
                                : "-"}
                            </Table.Cell>

                            <Table.Cell>
                              {hasFiles(tada) ? (
                                <Button
                                  size="small"
                                  color="blue"
                                  onClick={() => openModal(tada)}
                                >
                                  View Bill
                                </Button>
                              ) : (
                                <span style={{ color: "#999" }}>No Bill</span>
                              )}
                            </Table.Cell>

                 <Table.Cell>
  {isApproved ? (
    <div style={{ display: 'flex', gap: '8px', flexDirection: 'column' }}>
      <Button
        size="small"
        style={{
          backgroundColor: '#52c41a',
          color: 'white',
          border: 'none',
          cursor: 'default',
          pointerEvents: 'none',
        }}
      >
        ✓ Approved
      </Button>
    </div>
  ) : isRejected ? (
    <Button
      size="small"
      style={{
        backgroundColor: '#f5222d',
        color: 'white',
        border: 'none',
        cursor: 'default',
        pointerEvents: 'none',
      }}
    >
      ✗ Rejected
    </Button>
  ) : (
    <div style={{ display: 'flex', gap: '8px' }}>
      <Button
        size="small"
        color="green"
        onClick={() => handleApprove(tada)}
        loading={approvingIds.has(tada.id)}
        disabled={approvingIds.has(tada.id) || rejectingIds.has(tada.id)}
      >
        {approvingIds.has(tada.id) ? 'Approving...' : 'Approve'}
      </Button>
      <Button
        size="small"
        color="red"
        onClick={() => handleReject(tada)}
        loading={rejectingIds.has(tada.id)}
        disabled={approvingIds.has(tada.id) || rejectingIds.has(tada.id)}
      >
        {rejectingIds.has(tada.id) ? 'Rejecting...' : 'Reject'}
      </Button>
    </div>
  )}
</Table.Cell>
                          </Table.Row>
                        );
                      })}
                    </Table.Body>
                  </Table>
                </TableWrapper>
              )}
            </>
          )}
        </ActivityContainer>
      </Container>
      {isModalOpen && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100vw",
            height: "100vh",
            backgroundColor: "rgba(0, 0, 0, 0.5)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 9999,
            backdropFilter: "blur(5px)",
          }}
        >
          <div
            style={{
              background: "white",
              padding: "12px",
              borderRadius: "12px",
              boxShadow: "0px 5px 15px rgba(0, 0, 0, 0.3)",
              width: "70%",
              maxWidth: "600px",
              maxHeight: "75vh",
              overflowY: "auto",
              textAlign: "center",
            }}
          >
            <h2>Media Files</h2>
            {selectedCall && hasFiles(selectedCall) && (
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "center",
                  gap: "10px",
                  marginTop: "10px",
                }}
              >
                {getFileList(selectedCall).map((file, index) => {
                  const fileUrl = file.url;
                  const name = file.name || fileUrl;
                  const isImage = /\.(jpe?g|png|gif|bmp|webp)$/i.test(name);
                  const isPdf = /\.pdf$/i.test(name);

                  return (
                    <div
                      key={index}
                      style={{ marginRight: "10px", marginBottom: "10px" }}
                    >
                      {isImage ? (
                        <img
                          src={fileUrl}
                          alt={`Photo ${index + 1}`}
                          style={{
                            width: "100%",
                            maxWidth: "500px",
                            height: "auto",
                            maxHeight: "50vh",
                            borderRadius: "12px",
                            cursor: "pointer",
                            transition: "transform 0.3s",
                            border: "2px solid #ddd",
                            objectFit: "contain",
                          }}
                          onClick={() => window.open(fileUrl, "_blank")}
                          onError={(e) => {
                            e.target.style.border = "2px solid red";
                            e.target.alt = `Failed to load: ${name}`;
                          }}
                        />
                      ) : isPdf ? (
                        <button
                          onClick={() => window.open(fileUrl, "_blank")}
                          style={{
                            padding: "10px",
                            border: "1px solid #ccc",
                            borderRadius: "8px",
                            cursor: "pointer",
                            background: "#f0f0f0",
                          }}
                        >
                          View PDF {index + 1}
                        </button>
                      ) : (
                        <span>Unsupported file type</span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            <div
              style={{
                display: "flex",
                gap: "12px",
                marginTop: "20px",
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <Button
                size="small"
                color="green"
                onClick={() => {
                  handleApprove(selectedCall);
                  setIsModalOpen(false);
                }}
                loading={selectedCall && approvingIds.has(selectedCall.id)}
                disabled={
                  selectedCall &&
                  (approvingIds.has(selectedCall.id) ||
                    rejectingIds.has(selectedCall.id))
                }
                style={{
                  width: "110px",
                  height: "40px",
                  padding: "0",
                  fontSize: "13px",
                  fontWeight: "700",
                  borderRadius: "6px",
                  border: "none",
                  cursor:
                    selectedCall && approvingIds.has(selectedCall.id)
                      ? "not-allowed"
                      : "pointer",
                  transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                  backgroundColor:
                    selectedCall && approvingIds.has(selectedCall.id)
                      ? "#95de64"
                      : "#52c41a",
                  color: "white",
                  boxShadow: "0 2px 8px rgba(82, 196, 26, 0.35)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
                onMouseEnter={(e) => {
                  if (!(selectedCall && approvingIds.has(selectedCall.id))) {
                    e.target.style.backgroundColor = "#389e0d";
                    e.target.style.boxShadow =
                      "0 4px 12px rgba(82, 196, 26, 0.5)";
                    e.target.style.transform = "translateY(-2px)";
                  }
                }}
                onMouseLeave={(e) => {
                  if (!(selectedCall && approvingIds.has(selectedCall.id))) {
                    e.target.style.backgroundColor = "#52c41a";
                    e.target.style.boxShadow =
                      "0 2px 8px rgba(82, 196, 26, 0.35)";
                    e.target.style.transform = "translateY(0)";
                  }
                }}
              >
                {selectedCall && approvingIds.has(selectedCall.id)
                  ? "Approving..."
                  : "✓ Approve"}
              </Button>
              <Button
                size="small"
                color="red"
                onClick={() => {
                  handleReject(selectedCall);
                  setIsModalOpen(false);
                }}
                loading={selectedCall && rejectingIds.has(selectedCall.id)}
                disabled={
                  selectedCall &&
                  (approvingIds.has(selectedCall.id) ||
                    rejectingIds.has(selectedCall.id))
                }
                style={{
                  width: "110px",
                  height: "40px",
                  padding: "0",
                  fontSize: "13px",
                  fontWeight: "700",
                  borderRadius: "6px",
                  border: "none",
                  cursor:
                    selectedCall && rejectingIds.has(selectedCall.id)
                      ? "not-allowed"
                      : "pointer",
                  transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                  backgroundColor:
                    selectedCall && rejectingIds.has(selectedCall.id)
                      ? "#ff85c0"
                      : "#f5222d",
                  color: "white",
                  boxShadow: "0 2px 8px rgba(245, 34, 45, 0.35)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
                onMouseEnter={(e) => {
                  if (!(selectedCall && rejectingIds.has(selectedCall.id))) {
                    e.target.style.backgroundColor = "#cf1322";
                    e.target.style.boxShadow =
                      "0 4px 12px rgba(245, 34, 45, 0.5)";
                    e.target.style.transform = "translateY(-2px)";
                  }
                }}
                onMouseLeave={(e) => {
                  if (!(selectedCall && rejectingIds.has(selectedCall.id))) {
                    e.target.style.backgroundColor = "#f5222d";
                    e.target.style.boxShadow =
                      "0 2px 8px rgba(245, 34, 45, 0.35)";
                    e.target.style.transform = "translateY(0)";
                  }
                }}
              >
                {selectedCall && rejectingIds.has(selectedCall.id)
                  ? "Rejecting..."
                  : "✗ Reject"}
              </Button>
              <button
                style={{
                  width: "110px",
                  height: "40px",
                  padding: "0",
                  fontSize: "13px",
                  fontWeight: "700",
                  backgroundColor: "#8c8c8c",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  cursor: "pointer",
                  transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                  boxShadow: "0 2px 8px rgba(140, 140, 140, 0.35)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
                onClick={() => setIsModalOpen(false)}
                onMouseEnter={(e) => {
                  e.target.style.backgroundColor = "#595959";
                  e.target.style.boxShadow =
                    "0 4px 12px rgba(140, 140, 140, 0.5)";
                  e.target.style.transform = "translateY(-2px)";
                }}
                onMouseLeave={(e) => {
                  e.target.style.backgroundColor = "#8c8c8c";
                  e.target.style.boxShadow =
                    "0 2px 8px rgba(140, 140, 140, 0.35)";
                  e.target.style.transform = "translateY(0)";
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          setCurrentPage={setCurrentPage}
        />
      </div>

      {/* UTR Modal */}
      {utrModalOpen && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0, 0, 0, 0.5)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 2000,
          }}
        >
          <div
            style={{
              backgroundColor: theme.cardBackground,
              color: theme.textColor,
              borderRadius: "12px",
              padding: "30px",
              maxWidth: "500px",
              width: "90%",
              boxShadow: "0 10px 40px rgba(0, 0, 0, 0.3)",
            }}
          >
            <h2 style={{ marginTop: 0, marginBottom: "20px" }}>
              Enter UTR Number
            </h2>
            <p style={{ marginBottom: "20px", color: theme.textColor }}>
              Please enter the UTR (Unique Transaction Reference) number for this payment.
            </p>
            <input
              type="text"
              value={utrInput}
              onChange={(e) => setUtrInput(e.target.value)}
              placeholder="Enter UTR number..."
              style={{
                width: "100%",
                padding: "10px",
                marginBottom: "20px",
                border: "1px solid #d9d9d9",
                borderRadius: "6px",
                fontSize: "14px",
                boxSizing: "border-box",
                backgroundColor: theme.backgroundColor,
                color: theme.textColor,
              }}
              onKeyPress={(e) => {
                if (e.key === "Enter") {
                  handleUtrSubmit(utrInput);
                }
              }}
            />
            <label style={{ display: "block", marginBottom: "10px", marginTop: "15px", fontWeight: 500 }}>
              Select Bank Account
            </label>
            <select
              value={selectedBank}
              onChange={(e) => setSelectedBank(e.target.value)}
              disabled={loadingBanks}
              style={{
                width: "100%",
                padding: "10px",
                marginBottom: "20px",
                border: "1px solid #d9d9d9",
                borderRadius: "6px",
                fontSize: "14px",
                boxSizing: "border-box",
                backgroundColor: theme.backgroundColor,
                color: theme.textColor,
                opacity: loadingBanks ? 0.6 : 1,
                cursor: loadingBanks ? 'not-allowed' : 'pointer',
              }}
            >
              <option value="">
                {loadingBanks ? '⏳ Loading banks...' : '-- Select a Bank --'}
              </option>
              {bankAccounts.length > 0 ? (
                bankAccounts.map((bank) => (
                  <option key={bank.value} value={bank.code || bank.value}>
                    {bank.label || `${bank.code} - ${bank.name}`}
                  </option>
                ))
              ) : (
                <option value="">No banks available</option>
              )}
            </select>
            <div
              style={{
                display: "flex",
                gap: "10px",
                justifyContent: "flex-end",
              }}
            >
              <button
                onClick={handleUtrCancel}
                style={{
                  padding: "8px 16px",
                  backgroundColor: "#8c8c8c",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontSize: "14px",
                }}
              >
                Cancel
              </button>
              <button
                onClick={() => handleUtrSubmit(utrInput)}
                style={{
                  padding: "8px 16px",
                  backgroundColor: "#52c41a",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontSize: "14px",
                }}
              >
                Submit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Operations Modal */}
      {bulkOperationModalOpen && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0, 0, 0, 0.5)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 2000,
          }}
        >
          <div
            style={{
              backgroundColor: theme.cardBackground,
              color: theme.textColor,
              borderRadius: "12px",
              padding: "30px",
              maxWidth: "600px",
              width: "90%",
              boxShadow: "0 10px 40px rgba(0, 0, 0, 0.3)",
            }}
          >
            <h2 style={{ marginTop: 0, marginBottom: "20px" }}>
              Bulk Payment Operations
            </h2>
            <p style={{ marginBottom: "20px", color: theme.textColor, fontSize: "14px" }}>
              You are about to process <strong>{selectedRowIds.length} payment(s)</strong>.
              <br />
              This will:
              <ul style={{ marginTop: "10px", lineHeight: "1.8" }}>
                <li>Approve selected TADA claims (if not approved)</li>
                <li>Create Journal Entries in SAP</li>
                <li>Change status to "Paid"</li>
                <li>Create Outgoing Payments in SAP</li>
              </ul>
            </p>
            
            <label style={{ display: "block", marginBottom: "10px", fontWeight: 500 }}>
              UTR Number <span style={{ color: "red" }}>*</span>
            </label>
            <input
              type="text"
              value={bulkUtrInput}
              onChange={(e) => setBulkUtrInput(e.target.value)}
              placeholder="Enter UTR number for all payments..."
              style={{
                width: "100%",
                padding: "10px",
                marginBottom: "20px",
                border: "1px solid #d9d9d9",
                borderRadius: "6px",
                fontSize: "14px",
                boxSizing: "border-box",
                backgroundColor: theme.backgroundColor,
                color: theme.textColor,
              }}
            />
            
            <label style={{ display: "block", marginBottom: "10px", fontWeight: 500 }}>
              Select Bank Account <span style={{ color: "red" }}>*</span>
            </label>
            <select
              value={bulkSelectedBank}
              onChange={(e) => setBulkSelectedBank(e.target.value)}
              disabled={loadingBanks}
              style={{
                width: "100%",
                padding: "10px",
                marginBottom: "20px",
                border: "1px solid #d9d9d9",
                borderRadius: "6px",
                fontSize: "14px",
                boxSizing: "border-box",
                backgroundColor: theme.backgroundColor,
                color: theme.textColor,
                opacity: loadingBanks ? 0.6 : 1,
                cursor: loadingBanks ? "not-allowed" : "pointer",
              }}
            >
              <option value="">
                {loadingBanks ? "⏳ Loading banks..." : "-- Select a Bank --"}
              </option>
              {bankAccounts.length > 0 ? (
                bankAccounts.map((bank) => (
                  <option key={bank.value} value={bank.code || bank.value}>
                    {bank.label || `${bank.code} - ${bank.name}`}
                  </option>
                ))
              ) : (
                <option value="">No banks available</option>
              )}
            </select>
            
            <div
              style={{
                backgroundColor: "#fff7e6",
                border: "1px solid #ffd591",
                borderRadius: "6px",
                padding: "12px",
                marginBottom: "20px",
                fontSize: "13px",
                color: "#ad8b00",
              }}
            >
              <strong>Warning:</strong> This operation cannot be undone. All selected records will be marked as paid and payments will be created in SAP.
            </div>
            
            <div
              style={{
                display: "flex",
                gap: "10px",
                justifyContent: "flex-end",
              }}
            >
              <button
                onClick={() => {
                  setBulkOperationModalOpen(false);
                  setBulkUtrInput("");
                  setBulkSelectedBank("");
                }}
                style={{
                  padding: "10px 20px",
                  backgroundColor: "#8c8c8c",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontSize: "14px",
                  fontWeight: 500,
                }}
              >
                Cancel
              </button>
              <button
                onClick={executeBulkOperations}
                disabled={!bulkUtrInput || !bulkSelectedBank}
                style={{
                  padding: "10px 20px",
                  backgroundColor: !bulkUtrInput || !bulkSelectedBank ? "#d9d9d9" : "#1890ff",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  cursor: !bulkUtrInput || !bulkSelectedBank ? "not-allowed" : "pointer",
                  fontSize: "14px",
                  fontWeight: 500,
                  opacity: !bulkUtrInput || !bulkSelectedBank ? 0.6 : 1,
                }}
              >
                Process {selectedRowIds.length} Payment(s)
              </button>
            </div>
          </div>
        </div>
      )}
    </ThemeProvider>
  );
};

export default TadaStatus;
