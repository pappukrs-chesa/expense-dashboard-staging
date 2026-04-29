import React, { useState, useEffect, useContext } from "react";
import { toast, Toaster } from "../../shared/utils/toastUtils";
import { ThemeProvider } from "styled-components";
import { SidebarContext } from "../../shared/context/SidebarContext";
import Header from "../../shared/layout/Header/Header";
import Sidebar from "../../shared/layout/Sidebar/Sidebar";
import { useTheme } from "../../shared/context/ThemeContext";
import { SearchContext } from "../../shared/context/SearchContext";
import Pagination from "../../shared/components/Pagination/Pagination";
import api from "../../config/axiosInstance";
import "semantic-ui-css/semantic.min.css";
import { apiConfig } from "../../config/apiConfig";

// Styled Components
import { ActivityContainer } from "./TadaStatus.styles";

// Sub-components
import TadaToolbar from "./components/TadaToolbar";
import TadaTable from "./components/TadaTable";
import MediaFilesModal from "./components/MediaFilesModal";
import TadaExportModal from "./components/TadaExportModal";
import TableSkeleton from "../../shared/components/TableSkeleton/TableSkeleton";

// Utilities
import { normalizeTadaData } from "./utils/tadaUtils";

const NOOP = () => {};
const EMPTY_SET = new Set();

const STATUS_OPTIONS = [
  { value: "all", label: "All Status" },
  { value: "draft", label: "Draft" },
  { value: "waiting", label: "Waiting" },
  { value: "manager_approved", label: "Manager Approved" },
  { value: "manager_rejected", label: "Manager Rejected" },
  { value: "accounts_approved", label: "Accounts Approved" },
  { value: "accounts_rejected", label: "Accounts Rejected" },
  { value: "paid", label: "Paid" },
];

const TadaLifecycle = ({ embedded = false }) => {
  const { theme } = useTheme();
  const { isPinned } = useContext(SidebarContext);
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
  const [statusFilter, setStatusFilter] = useState("all");
  const [exportModalOpen, setExportModalOpen] = useState(false);

  useEffect(() => {
    fetchTadaClaims();
  }, []);

  const fetchTadaClaims = async () => {
    setLoading(true);
    try {
      api.get(`/cache/clear`).catch(() => {});
      const response = await api.get(apiConfig.endpoints.getTadaClaims);
      if (Array.isArray(response.data)) {
        setServiceCalls(response.data.map((item) => normalizeTadaData(item)));
      } else {
        setServiceCalls([]);
      }
      setCurrentPage(1);
    } catch (error) {
      console.error("Error fetching TADA claims:", error);
      toast.error("Failed to fetch TADA claims");
    } finally {
      setLoading(false);
    }
  };

  const openModal = (call) => {
    setSelectedCall(call);
    setIsModalOpen(true);
  };

  // Sorting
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
        if (a[sortConfig.key] < b[sortConfig.key])
          return sortConfig.direction === "ascending" ? -1 : 1;
        if (a[sortConfig.key] > b[sortConfig.key])
          return sortConfig.direction === "ascending" ? 1 : -1;
        return 0;
      });
    }
    return sortableData;
  };

  // Filtering
  const filteredData = sortedData().filter((item) => {
    const searchMatches =
      (item.value &&
        item.value.toString().toLowerCase().includes(searchTerm.toLowerCase())) ||
      (item.technician_name &&
        item.technician_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (item.customer_name &&
        item.customer_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (item.service_id &&
        item.service_id.toString().includes(searchTerm.toString())) ||
      (item.technician_id &&
        item.technician_id.toLowerCase().includes(searchTerm.toLowerCase()));

    if (!searchMatches) return false;

    if (statusFilter !== "all") {
      if ((item.claim_status || "").toLowerCase() !== statusFilter) return false;
    }

    if (filteredByDate && dateRange[0] && dateRange[1]) {
      const creationDate = new Date(item.created_date).setHours(0, 0, 0, 0);
      const startDate = dateRange[0].startOf("day").toDate().getTime();
      const endDate = dateRange[1].endOf("day").toDate().getTime();
      return creationDate >= startDate && creationDate <= endDate;
    }

    return true;
  });

  // Pagination
  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentData = filteredData.slice(indexOfFirstItem, indexOfLastItem);

  // Selection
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

  const handleExportToExcel = () => {
    setExportModalOpen(true);
  };

  return (
    <ThemeProvider theme={theme}>
      <Toaster position="top-right" toastOptions={{ duration: 4000 }} />
      {!embedded && <Header />}
      {!embedded && <Sidebar />}
      <div
        style={embedded ? {} : {
          minHeight: "100vh",
          padding: "84px 28px 28px",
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
            fetchApprovedTadaClaims={fetchTadaClaims}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            statusOptions={STATUS_OPTIONS}
            dateRange={dateRange}
            setDateRange={setDateRange}
            handleApplyDateFilter={() => setFilteredByDate(true)}
            filteredByDate={filteredByDate}
            clearDateFilter={() => {
              setDateRange([null, null]);
              setFilteredByDate(false);
            }}
            exportToExcel={handleExportToExcel}
            selectedRowIds={selectedRowIds}
            handleMultiApprove={NOOP}
            showBulkPaymentButton={false}
            handleBulkPayment={NOOP}
            showBulkApproveButton={false}
            searchTerm={localSearchTerm}
            onSearchChange={(val) => { setLocalSearchTerm(val); setCurrentPage(1); }}
          />
          {loading ? (
            <TableSkeleton columns={10} rows={8} />
          ) : filteredData.length === 0 ? (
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
              handlePaymentStatusChange={NOOP}
              handleApprove={NOOP}
              handleReject={NOOP}
              approvingIds={EMPTY_SET}
              rejectingIds={EMPTY_SET}
              openModal={openModal}
              readOnly
            />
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

      <TadaExportModal
        open={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        allData={filteredData}
        selectedRowIds={selectedRowIds}
      />
    </ThemeProvider>
  );
};

export default TadaLifecycle;
