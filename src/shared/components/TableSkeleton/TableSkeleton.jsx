import React from "react";
import "./TableSkeleton.css";
import { TableWrapper } from "../../../features/tada/TadaStatus.styles";
import useIsMobile from "../../hooks/useIsMobile";

const CardSkeleton = ({ rows = 4 }) => {
  return (
    <div className="skeleton-card-list">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="skeleton-card">
          {/* Header: name + amount */}
          <div className="skeleton-card-header">
            <div
              className="skeleton-box"
              style={{ width: "55%", height: 16, borderRadius: 4 }}
            />
            <div
              className="skeleton-box"
              style={{ width: "22%", height: 16, borderRadius: 4 }}
            />
          </div>

          {/* 2-column field grid */}
          <div className="skeleton-card-grid">
            {Array.from({ length: 6 }).map((_, j) => (
              <div key={j} className="skeleton-card-field">
                <div
                  className="skeleton-box"
                  style={{ width: "40%", height: 10, borderRadius: 3, marginBottom: 4 }}
                />
                <div
                  className="skeleton-box"
                  style={{
                    width: j % 2 === 0 ? "75%" : "60%",
                    height: 13,
                    borderRadius: 3,
                  }}
                />
              </div>
            ))}
          </div>

          {/* Status row */}
          <div className="skeleton-card-status">
            <div
              className="skeleton-box"
              style={{ width: 90, height: 22, borderRadius: 12 }}
            />
            <div
              className="skeleton-box"
              style={{ width: 70, height: 22, borderRadius: 6 }}
            />
          </div>

          {/* Action row */}
          <div className="skeleton-card-actions">
            <div
              className="skeleton-box"
              style={{ width: 72, height: 28, borderRadius: 6 }}
            />
            <div
              className="skeleton-box"
              style={{ width: 72, height: 28, borderRadius: 6 }}
            />
          </div>
        </div>
      ))}
    </div>
  );
};

const TableSkeleton = ({ columns = 8, rows = 6 }) => {
  const isMobile = useIsMobile(768);

  if (isMobile) {
    return <CardSkeleton rows={Math.min(rows, 5)} />;
  }

  return (
    <TableWrapper style={{ opacity: 0.8 }}>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr>
            {Array.from({ length: columns }).map((_, i) => (
              <th
                key={i}
                style={{
                  padding: "20px 24px",
                  borderBottom: "1px solid #f0f2f5",
                }}
              >
                <div
                  className="skeleton-box"
                  style={{ width: "60%", height: "16px", borderRadius: "4px" }}
                />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, rowIndex) => (
            <tr key={rowIndex}>
              {Array.from({ length: columns }).map((_, colIndex) => (
                <td
                  key={colIndex}
                  style={{
                    padding: "18px 24px",
                    borderBottom: "1px solid #f0f2f5",
                  }}
                >
                  <div
                    className="skeleton-box"
                    style={{
                      width:
                        colIndex === 0
                          ? "30%"
                          : Math.random() > 0.5
                            ? "80%"
                            : "50%",
                      height: "14px",
                      borderRadius: "4px",
                    }}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </TableWrapper>
  );
};

export default TableSkeleton;
