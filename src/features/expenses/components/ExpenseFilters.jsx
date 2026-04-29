import React, { useEffect, useState } from "react";
import { FilterContainer, Select, Button } from "../ExpensesProduction.styles";
import api from "../../../config/axiosInstance";
import { apiConfig } from "../../../config/apiConfig";

const ExpenseFilters = ({ filters, onFilterChange, onRefresh, onExport, dataCount }) => {
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await api.get(apiConfig.endpoints.getCategories, { params: { limit: 200 } });
        const active = (res.data?.data || []).filter((c) => c.is_active);
        setCategories(active);
      } catch (err) {
        console.error("Failed to fetch categories:", err);
      }
    };
    fetchCategories();
  }, []);

  return (
    <FilterContainer>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <Select
          value={filters.status}
          onChange={(e) => onFilterChange("status", e.target.value)}
        >
          <option value="">All Status</option>
          <option value="waiting">Waiting</option>
          <option value="approved">Approved</option>
          <option value="POCreated">PO Created</option>
          <option value="PostedToSAP">Invoiced (SAP)</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="rejected">Rejected</option>
        </Select>

        <Select
          value={filters.category}
          onChange={(e) => onFilterChange("category", e.target.value)}
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.name}>
              {c.name}
            </option>
          ))}
        </Select>

        {dataCount > 0 && (
          <span style={{ fontSize: 13, color: "#64748b", fontWeight: 500 }}>
            <strong style={{ color: "#0f172a" }}>{dataCount}</strong> records
          </span>
        )}
      </div>

      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <button
          onClick={onRefresh}
          style={{
            padding: "5px 14px", borderRadius: 8, border: "none",
            background: "linear-gradient(135deg, #4f46e5, #6366f1)",
            color: "white", fontSize: 12, fontWeight: 600, cursor: "pointer",
            transition: "all 0.15s",
          }}
          onMouseEnter={(e) => { e.currentTarget.style.boxShadow = "0 2px 8px rgba(79,70,229,0.3)"; }}
          onMouseLeave={(e) => { e.currentTarget.style.boxShadow = "none"; }}
        >
          Refresh
        </button>
        {onExport && (
          <Button onClick={onExport} style={{
            background: "linear-gradient(135deg, #059669, #10b981)",
            color: "white", border: "none",
            boxShadow: "0 2px 8px rgba(5, 150, 105, 0.25)",
          }}>
            Export
          </Button>
        )}
      </div>
    </FilterContainer>
  );
};

export default ExpenseFilters;
