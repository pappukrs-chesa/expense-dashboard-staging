import * as XLSX from "xlsx";
import { apiConfig } from "../../../config/apiConfig";

const BaseUrl = apiConfig.imageBaseUrl;

export const derivePaymentStatus = (paymentStatus, claimStatus) => {
  return paymentStatus || "unpaid";
};

export const getStatusColor = (status) => {
  switch (status) {
    case "draft":
      return "yellow";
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
export const extractFilename = (str) => {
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

export const buildFileUrl = (file) => {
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

export const getFileList = (tada) => {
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

export const hasFiles = (tada) => getFileList(tada).length > 0;

export const exportToExcel = (selectedRowIds, currentData, toast) => {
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

// Normalize TADA data from API response
export const normalizeTadaData = (item) => {
  const managerName = (item.ManagerName || item.manager_name || "")
    .replace(/\s*\(ID:.*\)\s*$/g, "")
    .trim();

  return {
    id: item.TadaID,
    service_id: item.ServiceCallID,
    technician_id: String(item.TechnicianID),
    technician_name: item.TechnicianName,
    customer_name: item.CustomerName || "-",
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
    hr_employee_code: item.HrEmployeeCode || item.hr_employee_code || null,
    bank_gl_code: item.BankGLCode || item.bank_gl_code || null,
    utr_number: item.UTRNumber || item.utr_number || null,
    payment_journal_entry: item.PaymentJournalEntry || item.payment_journal_entry || null,
    payment_id: item.PaymentID || item.payment_id || null,
    bank_account: item.BankAccount || item.bank_account || null,
  };
};

// Normalize approved TADA claims data
export const normalizeApprovedTadaData = (item) => {
  const managerName = (item.ManagerName || item.manager_name || "")
    .replace(/\s*\(ID:.*\)\s*$/g, "")
    .trim();

  const glCode = item.GLCode || item.gl_code || "-";

  return {
    id: item.TadaID || item.id,
    service_id: item.ServiceCallID || item.service_call_id,
    technician_id: String(item.TechnicianID || item.technician_id),
    technician_name: item.TechnicianName || item.technician_name,
    customer_name: item.CustomerName || item.customer_name || "-",
    visit_date: item.VisitDate || item.visit_date,
    created_date: item.CreatedAt || item.created_at,
    value: item.TotalAmount || item.total_amount,
    remarks: item.Remarks || item.remarks,
    call_station_status: item.StationType || item.station_type,
    claim_status: item.ClaimStatus || item.claim_status,
    source_db: item.SourceDB || item.source_db || apiConfig.database,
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
    utr_number: item.UTRNumber || item.utr_number || null,
    payment_journal_entry: item.PaymentJournalEntry || item.payment_journal_entry || null,
    payment_id: item.PaymentID || item.payment_id || null,
    bank_account: item.BankAccount || item.bank_account || null,
    bank_gl_code: item.BankGLCode || item.bank_gl_code || null,
    hr_employee_code: item.HrEmployeeCode || item.hr_employee_code || null,
  };
};

// Map bank account code to GL code
// Bank accounts fetched from SAP already use their actual GL codes as code/value,
// so we pass them through directly. No hardcoded remapping needed.
export const getBankGLCode = (bankAccountCode, bankName) => {
  if (bankAccountCode && bankAccountCode !== '') {
    return bankAccountCode;
  }
  return '-';
};
