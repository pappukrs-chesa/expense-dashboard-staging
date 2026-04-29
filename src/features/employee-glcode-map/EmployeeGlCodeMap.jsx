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
import {
  Container,
  TopBar,
  SearchInput,
  TableWrapper,
  Table,
  StatusDot,
  ToggleBtn,
} from "./EmployeeGlCodeMap.styles";
import TableScrollNav from "../../shared/components/TableScrollNav/TableScrollNav";

const EmployeeGlCodeMap = () => {
  const { theme } = useTheme();
  const { isPinned } = useContext(SidebarContext);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [togglingId, setTogglingId] = useState(null);

  const scrollRef = useRef(null);

  const fetchEmployees = useCallback(async () => {
    try {
      setLoading(true);
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (departmentFilter) params.department = departmentFilter;
      const res = await api.get("/employee-list", { params });
      setEmployees(res.data?.data || []);
    } catch (err) {
      toast.error("Failed to load employees");
    } finally {
      setLoading(false);
    }
  }, [search, departmentFilter]);

  useEffect(() => {
    const timer = setTimeout(() => fetchEmployees(), 300);
    return () => clearTimeout(timer);
  }, [fetchEmployees]);

  const toggleActive = async (item) => {
    const key = `${item.source}-${item.id}`;
    setTogglingId(key);
    try {
      const res = await api.patch(`/employee-list/${item.source}/${item.id}/toggle`);
      const newIsActive = res.data?.is_active;
      setEmployees((prev) =>
        prev.map((emp) =>
          emp.source === item.source && emp.id === item.id
            ? { ...emp, is_active: newIsActive, app_access: newIsActive ? "yes" : "no" }
            : emp
        )
      );
      toast.success(`${item.employee_name} ${newIsActive ? "activated" : "deactivated"}`);
    } catch (err) {
      toast.error("Failed to update status");
    } finally {
      setTogglingId(null);
    }
  };

  const activeCount = employees.filter((e) => e.is_active).length;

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
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <SearchInput
                placeholder="Search by name, mobile..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <select
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                style={{
                  padding: "8px 14px",
                  border: "1px solid #e2e8f0",
                  borderRadius: 8,
                  fontSize: 13,
                  background: "#f8fafc",
                  color: "#334155",
                  cursor: "pointer",
                  transition: "all 0.2s",
                }}
              >
                <option value="">All Departments</option>
                <option value="Technician">Technician</option>
                <option value="Sales">Sales</option>
              </select>
              <span style={{ fontSize: 13, color: "#64748b", fontWeight: 500 }}>
                <strong style={{ color: "#0f172a" }}>{employees.length}</strong> employees
                {activeCount < employees.length && (
                  <span style={{ marginLeft: 4, fontSize: 11, color: "#94a3b8" }}>({activeCount} active)</span>
                )}
              </span>
            </div>
          </TopBar>

          {loading ? (
            <div style={{ background: "white", borderRadius: 12, border: "1px solid #e8ecf1", overflow: "hidden", boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}>
              <TableSkeleton columns={7} rows={12} />
            </div>
          ) : employees.length === 0 ? (
            <div style={{
              textAlign: "center", padding: "60px 20px", background: "white",
              borderRadius: 12, border: "1px solid #e8ecf1", color: "#94a3b8",
            }}>
              <div style={{ fontSize: 40, marginBottom: 12, opacity: 0.25 }}>&#128100;</div>
              <div style={{ fontSize: 15, fontWeight: 600, color: "#475569" }}>No employees found</div>
              <div style={{ fontSize: 13, marginTop: 4 }}>Try a different search or department filter</div>
            </div>
          ) : (
            <>
              <TableWrapper ref={scrollRef}>
                <Table>
                  <thead>
                    <tr>
                      <th style={{ width: 45 }}>#</th>
                      <th>Employee Name</th>
                      <th>Department</th>
                      <th>Mobile No</th>
                      <th>App Access</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {employees.map((item, idx) => {
                      const key = `${item.source}-${item.id}`;
                      return (
                        <tr key={key}>
                          <td style={{ color: "#94a3b8", fontSize: 12 }}>{idx + 1}</td>
                          <td style={{ fontWeight: 500 }}>{item.employee_name}</td>
                          <td>
                            {item.department ? (
                              <span style={{
                                padding: "2px 8px", borderRadius: 4, fontSize: 11, fontWeight: 500,
                                background: item.department === "Technician" ? "#eef2ff" : "#fdf4ff",
                                color: item.department === "Technician" ? "#4f46e5" : "#a21caf",
                              }}>
                                {item.department}
                              </span>
                            ) : (
                              <span style={{ color: "#cbd5e1" }}>—</span>
                            )}
                          </td>
                          <td style={{ fontSize: 12, color: "#64748b" }}>{item.mobile_no || <span style={{ color: "#cbd5e1" }}>—</span>}</td>
                          <td>
                            <span style={{
                              display: "inline-flex", alignItems: "center", gap: 4,
                              padding: "2px 8px", borderRadius: 4, fontSize: 11, fontWeight: 600,
                              background: item.app_access === "yes" ? "#ecfdf5" : "#fef2f2",
                              color: item.app_access === "yes" ? "#059669" : "#dc2626",
                            }}>
                              {item.app_access === "yes" ? "Yes" : "No"}
                            </span>
                          </td>
                          <td>
                            <span style={{
                              display: "inline-flex", alignItems: "center", gap: 5,
                              padding: "3px 10px", borderRadius: 20, fontSize: 11, fontWeight: 600,
                              background: item.is_active ? "#ecfdf5" : "#fef2f2",
                              color: item.is_active ? "#059669" : "#dc2626",
                            }}>
                              <StatusDot active={item.is_active} />
                              {item.is_active ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td>
                            <ToggleBtn
                              active={item.is_active}
                              onClick={() => toggleActive(item)}
                              disabled={togglingId === key}
                            >
                              {togglingId === key ? "..." : item.is_active ? "Deactivate" : "Activate"}
                            </ToggleBtn>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </Table>
              </TableWrapper>
              <TableScrollNav scrollRef={scrollRef} />
            </>
          )}
        </Container>
      </div>
      <Footer />
    </ThemeProvider>
  );
};

export default EmployeeGlCodeMap;
