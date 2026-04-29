import styled, { css, keyframes } from "styled-components";

/* ── Main Container ── */
export const ActivityContainer = styled.div`
  padding: 14px;
  background-color: ${({ theme }) => theme.backgroundColor};
  color: ${({ theme }) => theme.textColor};
  border-radius: 10px;
  box-shadow: 0px 5px 15px rgba(0, 0, 0, 0.1);
  min-height: 100vh;
  width: 100%;
  overflow-x: hidden;

  h2 {
    margin-top: 0;
    font-size: 18px;
    margin-bottom: 10px;
  }

  @media (max-width: 768px) {
    padding: 10px;
    border-radius: 8px;
    h2 { font-size: 17px; }
  }
  @media (max-width: 575.98px) {
    padding: 8px;
    border-radius: 6px;
    h2 { font-size: 16px; }
  }
`;

/* ── Filters ── */
export const FilterContainer = styled.div`
  display: flex;
  gap: 8px;
  margin-bottom: 10px;
  flex-wrap: wrap;
  align-items: center;

  @media (max-width: 575.98px) {
    gap: 6px;
    margin-bottom: 8px;
  }
`;

export const Select = styled.select`
  padding: 5px 10px;
  border: 1px solid #e0e0e0;
  border-radius: 5px;
  background: ${({ theme }) => theme.cardBackground};
  color: ${({ theme }) => theme.textColor};
  font-size: 12.5px;
  cursor: pointer;

  &:focus {
    outline: none;
    border-color: #4caf50;
  }
  @media (max-width: 575.98px) {
    flex: 1 1 calc(50% - 4px);
    min-width: 0;
    font-size: 12px;
    padding: 5px 8px;
  }
`;

export const RefreshButton = styled.button`
  padding: 5px 12px;
  background: #4caf50;
  color: white;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  font-size: 12px;
  transition: background 0.2s;
  display: flex;
  align-items: center;
  gap: 4px;

  &:hover { background: #45a049; }
  &:disabled { background: #ccc; cursor: not-allowed; }
`;

/* ── Accordion ── */
export const AccordionSection = styled.div`
  margin-bottom: 8px;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  overflow: hidden;
  background: ${({ theme }) => theme.cardBackground};
`;

export const AccordionHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  cursor: pointer;
  user-select: none;
  background: ${({ theme }) => theme.headerBgColor};
  transition: background 0.15s;

  &:hover {
    filter: brightness(0.97);
  }

  @media (max-width: 575.98px) {
    padding: 8px 10px;
  }
`;

export const AccordionTitle = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  font-size: 13px;

  @media (max-width: 575.98px) {
    font-size: 12px;
  }
`;

export const CountBadge = styled.span`
  background: #4caf50;
  color: white;
  font-size: 11px;
  font-weight: 600;
  padding: 1px 7px;
  border-radius: 10px;
  min-width: 20px;
  text-align: center;
`;

export const ChevronIcon = styled.span`
  font-size: 12px;
  transition: transform 0.25s ease;
  transform: ${({ $open }) => ($open ? "rotate(180deg)" : "rotate(0)")};
`;

export const AccordionBody = styled.div`
  max-height: ${({ $open }) => ($open ? "2000px" : "0")};
  overflow: hidden;
  transition: max-height 0.35s ease;
`;

/* ── Table ── */
export const TableWrapper = styled.div`
  width: 100%;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;

  &::-webkit-scrollbar { height: 5px; }
  &::-webkit-scrollbar-track { background: #f1f1f1; border-radius: 4px; }
  &::-webkit-scrollbar-thumb { background: #ccc; border-radius: 4px; }
  &::-webkit-scrollbar-thumb:hover { background: #a8a8a8; }
`;

export const Table = styled.table`
  min-width: 850px;
  width: 100%;
  border-collapse: collapse;
  background: ${({ theme }) => theme.cardBackground};

  th, td {
    border-bottom: 1px solid #f0f2f5;
    padding: 7px 10px;
    text-align: left;
    font-size: 12.5px;
    vertical-align: middle;
    white-space: nowrap;
    line-height: 1.3;
  }

  th {
    background: ${({ theme }) => theme.headerBgColor};
    color: ${({ theme }) => theme.textColor};
    font-weight: 600;
    text-transform: uppercase;
    font-size: 11px;
    letter-spacing: 0.5px;
    position: sticky;
    top: 0;
    z-index: 10;
    padding-top: 8px;
    padding-bottom: 8px;
  }

  tr:last-child td { border-bottom: none; }
  tbody tr { transition: background 0.15s ease; }
  tbody tr:hover { background-color: rgba(0, 0, 0, 0.02) !important; }

  @media (max-width: 768px) {
    th, td { padding: 6px 8px; font-size: 12px; }
    th { font-size: 10.5px; }
  }
  @media (max-width: 575.98px) {
    th, td { padding: 5px 7px; font-size: 11.5px; }
    th { font-size: 10px; }
  }
`;

export const SortableTh = styled.th`
  cursor: pointer;
  user-select: none;
  &:hover { text-decoration: underline; }
`;

export const StatusBadge = styled.span`
  padding: 2px 8px;
  border-radius: 10px;
  font-size: 11px;
  font-weight: 600;
  display: inline-block;
  min-width: 70px;
  text-align: center;
  text-transform: capitalize;

  ${({ status }) => {
    switch (status) {
      case "pending":
        return "background: #fff3cd; color: #856404;";
      case "approved":
        return "background: #d1ecf1; color: #0c5460;";
      case "paid":
        return "background: #d4edda; color: #155724;";
      case "rejected":
        return "background: #f8d7da; color: #721c24;";
      case "deleted":
        return "background: #e2e3e5; color: #383d41;";
      default:
        return "background: #e2e3e5; color: #383d41;";
    }
  }}
`;

export const DeleteRequestBadge = styled.span`
  padding: 1px 6px;
  border-radius: 8px;
  font-size: 10px;
  font-weight: 600;
  background: #fce4ec;
  color: #c62828;
  margin-left: 4px;
`;

/* ── Action Buttons ── */
const btnBase = css`
  padding: 3px 8px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 11px;
  white-space: nowrap;
  transition: background 0.2s, opacity 0.2s;
  color: white;

  &:disabled { opacity: 0.5; cursor: not-allowed; }
`;

export const ApproveBtn = styled.button`
  ${btnBase}
  background: #4caf50;
  &:hover:not(:disabled) { background: #45a049; }
`;

export const RejectBtn = styled.button`
  ${btnBase}
  background: #ef4444;
  &:hover:not(:disabled) { background: #dc2626; }
`;

export const PaidBtn = styled.button`
  ${btnBase}
  background: #8b5cf6;
  &:hover:not(:disabled) { background: #7c3aed; }
`;

export const DeleteBtn = styled.button`
  ${btnBase}
  background: #78909c;
  &:hover:not(:disabled) { background: #607d8b; }
`;

export const ViewBtn = styled.button`
  ${btnBase}
  background: #3b82f6;
  &:hover:not(:disabled) { background: #2563eb; }
`;

export const ActionGroup = styled.div`
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
`;

/* ── Modal ── */
export const Modal = styled.div`
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1300;
  padding: 20px;

  @media (max-width: 575.98px) { padding: 10px; }
`;

export const ModalContent = styled.div`
  background: ${({ theme }) => theme.cardBackground};
  color: ${({ theme }) => theme.textColor};
  border-radius: 12px;
  padding: 24px;
  max-width: ${({ $wide }) => ($wide ? "900px" : "500px")};
  width: 100%;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3);

  @media (max-width: 768px) { padding: 18px; }
  @media (max-width: 575.98px) { padding: 14px; max-height: 92vh; }
`;

export const ModalHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 2px solid #e0e0e0;

  h3 { margin: 0; font-size: 16px; }

  @media (max-width: 575.98px) {
    h3 { font-size: 15px; }
  }
`;

export const CloseButton = styled.button`
  background: none;
  border: none;
  font-size: 24px;
  cursor: pointer;
  color: ${({ theme }) => theme.textColor};
  padding: 2px 6px;
  border-radius: 6px;
  transition: all 0.2s;

  &:hover { color: #f44336; background: rgba(244, 67, 54, 0.08); }
`;

export const ModalActions = styled.div`
  display: flex;
  gap: 10px;
  justify-content: flex-end;
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid #e0e0e0;
`;

export const ConfirmBtn = styled.button`
  padding: 8px 20px;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
  color: white;
  transition: background 0.2s;
  background: ${({ $variant }) => {
    switch ($variant) {
      case "danger": return "#ef4444";
      case "success": return "#4caf50";
      case "purple": return "#8b5cf6";
      default: return "#4caf50";
    }
  }};

  &:hover {
    filter: brightness(0.9);
  }
  &:disabled { opacity: 0.5; cursor: not-allowed; }
`;

export const CancelBtn = styled.button`
  padding: 8px 20px;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
  background: transparent;
  color: ${({ theme }) => theme.textColor};
  transition: background 0.2s;

  &:hover { background: rgba(0, 0, 0, 0.04); }
`;

export const FormGroup = styled.div`
  margin-bottom: 14px;

  label {
    display: block;
    font-weight: 600;
    font-size: 13px;
    margin-bottom: 5px;
    color: ${({ theme }) => theme.textColor};
  }

  textarea, input {
    width: 100%;
    padding: 8px 10px;
    border: 1px solid #e0e0e0;
    border-radius: 6px;
    font-size: 13px;
    background: ${({ theme }) => theme.cardBackground};
    color: ${({ theme }) => theme.textColor};
    resize: vertical;

    &:focus {
      outline: none;
      border-color: #4caf50;
      box-shadow: 0 0 0 2px rgba(76, 175, 80, 0.15);
    }
  }
`;

/* ── Info strip inside modals ── */
export const InfoStrip = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  background: #f8f9fa;
  padding: 10px 14px;
  border-radius: 8px;
  margin-bottom: 14px;
  font-size: 12.5px;

  span {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  strong { font-weight: 600; }
`;

/* ── Lines table inside modal ── */
export const LinesTable = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: 12.5px;

  th, td {
    border: 1px solid #e0e0e0;
    padding: 6px 10px;
    text-align: left;
  }

  th {
    background: ${({ theme }) => theme.headerBgColor};
    font-weight: 600;
    font-size: 11px;
    text-transform: uppercase;
  }

  tfoot td {
    font-weight: 700;
    background: #f8f9fa;
  }
`;

/* ── Empty state ── */
export const EmptyState = styled.div`
  text-align: center;
  padding: 30px 20px;
  color: #999;
  font-size: 13px;
`;

const spin = keyframes`
  to { transform: rotate(360deg); }
`;

export const Spinner = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 40px;

  &::after {
    content: "";
    width: 28px;
    height: 28px;
    border: 3px solid #e0e0e0;
    border-top-color: #4caf50;
    border-radius: 50%;
    animation: ${spin} 0.6s linear infinite;
  }
`;
