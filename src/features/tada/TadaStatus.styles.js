import styled from "styled-components";
import { Button } from "antd";

export const ActivityContainer = styled.div`
  width: 100%;
  overflow-x: hidden;
`;

export const ActionButton = styled(Button)`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 16px;
  height: 34px;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
  background: white;
  color: #475569;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
  white-space: nowrap;
  flex-shrink: 0;

  &:hover {
    border-color: #4f46e5 !important;
    color: #4f46e5 !important;
    background: white !important;
    box-shadow: 0 2px 8px rgba(79, 70, 229, 0.1);
  }

  @media (max-width: 575.98px) {
    font-size: 12px;
    padding: 4px 12px;
    height: 32px;
  }
`;

export const PrimaryActionButton = styled(ActionButton)`
  background: linear-gradient(135deg, #4f46e5, #6366f1) !important;
  color: white !important;
  border: none !important;
  box-shadow: 0 2px 8px rgba(79, 70, 229, 0.25);

  &:hover {
    color: white !important;
    background: linear-gradient(135deg, #4338ca, #4f46e5) !important;
    box-shadow: 0 4px 16px rgba(79, 70, 229, 0.35);
  }
`;

export const SuccessActionButton = styled(ActionButton)`
  background: #059669 !important;
  color: white !important;
  border: none !important;
  box-shadow: 0 2px 8px rgba(5, 150, 105, 0.25);

  &:hover {
    background: #047857 !important;
    color: white !important;
    box-shadow: 0 4px 16px rgba(5, 150, 105, 0.35);
  }
`;

export const DangerActionButton = styled(ActionButton)`
  background: #dc2626 !important;
  color: white !important;
  border: none !important;

  &:hover {
    background: #b91c1c !important;
    color: white !important;
  }
`;

export const TitleContainer = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 14px;
  padding: 12px 16px;
  background: white;
  border: 1px solid #e8ecf1;
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);

  @media (max-width: 768px) {
    padding: 10px 12px;
    gap: 8px;
    margin-bottom: 10px;
  }

  @media (max-width: 575.98px) {
    padding: 8px 10px;
    gap: 6px;
    margin-bottom: 8px;
    border-radius: 8px;
  }
`;

export const TableWrapper = styled.div`
  width: 100%;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  margin-top: 0;
  background: white;
  border: 1px solid #e8ecf1;
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);

  &::-webkit-scrollbar {
    height: 5px;
  }
  &::-webkit-scrollbar-track {
    background: #f8fafc;
    border-radius: 4px;
  }
  &::-webkit-scrollbar-thumb {
    background: #cbd5e1;
    border-radius: 4px;
  }
  &::-webkit-scrollbar-thumb:hover {
    background: #94a3b8;
  }

  table {
    min-width: 900px;
    border-collapse: collapse;
    width: 100%;

    th,
    td {
      border-bottom: 1px solid #f1f5f9;
      padding: 10px 12px;
      text-align: left;
      font-size: 13px;
      vertical-align: middle;
      color: #334155;
      white-space: nowrap;
      line-height: 1.4;
    }

    th {
      background: #f8fafc;
      color: #64748b;
      font-weight: 700;
      text-transform: uppercase;
      font-size: 11px;
      letter-spacing: 0.5px;
      position: sticky;
      top: 0;
      z-index: 10;
      padding-top: 11px;
      padding-bottom: 11px;
      border-bottom: 1px solid #e8ecf1;
    }

    tr:last-child td {
      border-bottom: none;
    }

    tbody tr {
      transition: background 0.1s ease;
    }

    tbody tr:hover {
      background-color: #f8faff !important;
    }
  }

  @media (max-width: 768px) {
    margin-top: 0;
    border-radius: 10px;

    table {
      th,
      td {
        padding: 8px 10px;
        font-size: 12px;
      }

      th {
        font-size: 10.5px;
        padding-top: 9px;
        padding-bottom: 9px;
      }
    }
  }

  @media (max-width: 575.98px) {
    border-radius: 8px;

    &::-webkit-scrollbar {
      height: 4px;
    }

    table {
      th,
      td {
        padding: 7px 8px;
        font-size: 11.5px;
      }

      th {
        font-size: 10px;
        letter-spacing: 0.4px;
      }
    }
  }
`;
