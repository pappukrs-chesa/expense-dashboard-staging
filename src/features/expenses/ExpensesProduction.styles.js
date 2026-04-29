import styled from "styled-components";

export const ActivityContainer = styled.div`
  width: 100%;
  overflow-x: hidden;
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

  &::-webkit-scrollbar { height: 5px; }
  &::-webkit-scrollbar-track { background: #f8fafc; border-radius: 4px; }
  &::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 4px; }
  &::-webkit-scrollbar-thumb:hover { background: #94a3b8; }

  @media (max-width: 575.98px) {
    border-radius: 8px;
    &::-webkit-scrollbar { height: 4px; }
  }
`;

export const Table = styled.table`
  min-width: 900px;
  width: 100%;
  border-collapse: collapse;

  th, td {
    border-bottom: 1px solid #f1f5f9;
    padding: 7px 10px;
    text-align: left;
    font-size: 12.5px;
    vertical-align: middle;
    white-space: nowrap;
    line-height: 1.3;
    color: #334155;
  }

  th {
    background: #f8fafc;
    color: #64748b;
    font-weight: 700;
    text-transform: uppercase;
    font-size: 10.5px;
    letter-spacing: 0.5px;
    position: sticky;
    top: 0;
    z-index: 10;
    padding-top: 8px;
    padding-bottom: 8px;
    border-bottom: 1px solid #e8ecf1;
  }

  tr:last-child td { border-bottom: none; }
  tbody tr { transition: background 0.1s ease; }
  tbody tr:hover { background-color: #f8faff !important; }

  @media (max-width: 768px) {
    th, td { padding: 8px 10px; font-size: 12px; }
    th { font-size: 10.5px; }
  }

  @media (max-width: 575.98px) {
    th, td { padding: 7px 8px; font-size: 11.5px; }
    th { font-size: 10px; letter-spacing: 0.4px; }
  }
`;

export const FilterContainer = styled.div`
  display: flex;
  gap: 8px;
  margin-bottom: 10px;
  padding: 8px 14px;
  background: white;
  border: 1px solid #e8ecf1;
  border-radius: 10px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  flex-wrap: wrap;
  align-items: center;

  @media (max-width: 575.98px) {
    gap: 8px;
    padding: 10px 12px;
  }
`;

export const Select = styled.select`
  padding: 5px 10px;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  background: #f8fafc;
  color: #334155;
  font-size: 12.5px;
  cursor: pointer;
  transition: all 0.2s;

  &:focus {
    outline: none;
    border-color: #4f46e5;
    background: white;
    box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.08);
  }

  @media (max-width: 575.98px) {
    flex: 1 1 calc(50% - 4px);
    min-width: 0;
    font-size: 12px;
    padding: 7px 10px;
  }
`;

export const Button = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 5px 12px;
  background: white;
  color: #475569;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  cursor: pointer;
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
  flex-shrink: 0;
  transition: all 0.2s;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);

  &:hover {
    border-color: #4f46e5;
    color: #4f46e5;
    box-shadow: 0 2px 8px rgba(79, 70, 229, 0.1);
  }
  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
    &:hover { border-color: #e2e8f0; color: #475569; box-shadow: none; }
  }

  @media (max-width: 575.98px) {
    font-size: 12px;
    padding: 6px 12px;
  }
`;

export const StatusBadge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 10px;
  border-radius: 20px;
  font-size: 11px;
  font-weight: 600;
  min-width: 70px;
  text-align: center;
  text-transform: capitalize;

  &::before {
    content: "";
    width: 6px;
    height: 6px;
    border-radius: 50%;
  }

  ${({ status }) => {
    switch (status) {
      case "waiting":
        return "background: #fffbeb; color: #d97706; &::before { background: #d97706; }";
      case "approved":
        return "background: #eff6ff; color: #2563eb; &::before { background: #2563eb; }";
      case "POCreated":
        return "background: #ecfeff; color: #0891b2; &::before { background: #0891b2; }";
      case "PostedToSAP":
        return "background: #eef2ff; color: #4f46e5; &::before { background: #4f46e5; }";
      case "paid":
        return "background: #ecfdf5; color: #059669; &::before { background: #059669; }";
      case "pending":
        return "background: #fffbeb; color: #d97706; &::before { background: #d97706; }";
      case "completed":
        return "background: #ecfdf5; color: #059669; &::before { background: #059669; }";
      case "rejected":
        return "background: #fef2f2; color: #dc2626; &::before { background: #dc2626; }";
      default:
        return "background: #f1f5f9; color: #64748b; &::before { background: #94a3b8; }";
    }
  }}
`;

export const Modal = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.5);
  backdrop-filter: blur(6px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 3000;
  padding: 24px 16px;
  overflow-y: auto;
`;

export const ModalContent = styled.div`
  background: white;
  border-radius: 16px;
  padding: 28px;
  max-width: 900px;
  width: 100%;
  max-height: calc(100vh - 48px);
  overflow-y: auto;
  box-shadow: 0 25px 60px rgba(0, 0, 0, 0.2), 0 0 0 1px rgba(0,0,0,0.05);
  margin: auto;

  @media (max-width: 768px) { padding: 20px; }
  @media (max-width: 575.98px) { padding: 16px; }
`;

export const ModalHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding-bottom: 16px;
  border-bottom: 1px solid #f1f5f9;

  h2 { margin: 0; font-size: 16px; font-weight: 700; color: #0f172a; }
`;

export const CloseButton = styled.button`
  background: none;
  border: none;
  font-size: 24px;
  cursor: pointer;
  color: #94a3b8;
  padding: 4px 8px;
  border-radius: 6px;
  transition: all 0.15s;

  &:hover { color: #ef4444; background: #fef2f2; }
`;

export const BillInfo = styled.div`
  background: #f8fafc;
  padding: 16px;
  border-radius: 10px;
  border: 1px solid #e8ecf1;
  margin-bottom: 20px;

  p {
    margin: 6px 0;
    font-size: 13px;
    color: #475569;
    strong { color: #0f172a; }
  }
`;

export const POButton = styled.button`
  padding: 5px 12px;
  background: white;
  color: #d97706;
  border: 1px solid #fcd34d;
  border-radius: 6px;
  cursor: pointer;
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
  transition: all 0.15s;

  &:hover { background: #fffbeb; border-color: #f59e0b; }
  &:disabled { opacity: 0.45; cursor: not-allowed; }
`;

export const InvoiceButton = styled.button`
  padding: 5px 12px;
  background: white;
  color: #4f46e5;
  border: 1px solid #c7d2fe;
  border-radius: 6px;
  cursor: pointer;
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
  transition: all 0.15s;

  &:hover { background: #eef2ff; border-color: #4f46e5; }
  &:disabled { opacity: 0.45; cursor: not-allowed; }
`;

export const PaymentButton = styled.button`
  padding: 5px 12px;
  background: white;
  color: #7c3aed;
  border: 1px solid #ddd6fe;
  border-radius: 6px;
  cursor: pointer;
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
  transition: all 0.15s;

  &:hover { background: #f5f3ff; border-color: #8b5cf6; }
  &:disabled { opacity: 0.45; cursor: not-allowed; }
`;

export const PaidBadge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 12px;
  background: #ecfdf5;
  color: #059669;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;

  &::before {
    content: "";
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #059669;
  }
`;

export const FormGroup = styled.div`
  margin-bottom: 16px;

  label {
    display: block;
    font-weight: 600;
    font-size: 12px;
    margin-bottom: 6px;
    color: #475569;
    text-transform: uppercase;
    letter-spacing: 0.3px;
  }

  select, input {
    width: 100%;
    padding: 9px 12px;
    border: 1.5px solid #e2e8f0;
    border-radius: 8px;
    font-size: 13px;
    background: #fafbfc;
    color: #334155;
    transition: all 0.15s;

    &:focus {
      outline: none;
      border-color: #4f46e5;
      background: white;
      box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.08);
    }
  }
`;

export const ModalActions = styled.div`
  display: flex;
  gap: 8px;
  justify-content: flex-end;
  margin-top: 18px;
  padding-top: 14px;
  border-top: 1px solid #f1f5f9;
`;

export const BillImageContainer = styled.div`
  margin-top: 16px;
  border: 1px solid #e8ecf1;
  border-radius: 10px;
  padding: 16px;
  background: white;

  img { max-width: 100%; height: auto; border-radius: 6px; }
  iframe { width: 100%; border: none; border-radius: 6px; }

  @media (max-width: 575.98px) { padding: 10px; }
`;
