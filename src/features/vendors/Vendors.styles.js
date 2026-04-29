import styled from "styled-components";

export const Container = styled.div`
  width: 100%;
`;

export const TopBar = styled.div`
  display: flex;
  gap: 10px;
  margin-bottom: 14px;
  padding: 12px 16px;
  background: white;
  border: 1px solid #e8ecf1;
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;

  @media (max-width: 575.98px) {
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
    padding: 10px 12px;
  }
`;

export const SearchInput = styled.input`
  padding: 8px 14px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  font-size: 13px;
  background: #f8fafc;
  color: #334155;
  min-width: 220px;
  transition: all 0.2s;

  &:focus {
    outline: none;
    border-color: #4f46e5;
    background: white;
    box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.08);
  }

  &::placeholder { color: #94a3b8; }

  @media (max-width: 575.98px) {
    min-width: 0;
    width: 100%;
  }
`;

export const AddButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  background: linear-gradient(135deg, #4f46e5, #6366f1);
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
  transition: all 0.2s;
  box-shadow: 0 2px 8px rgba(79, 70, 229, 0.25);

  &:hover {
    box-shadow: 0 4px 16px rgba(79, 70, 229, 0.35);
    transform: translateY(-1px);
  }
  &:active { transform: translateY(0); }
  &:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
`;

export const SyncButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  background: white;
  color: #475569;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  white-space: nowrap;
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
`;

export const TableWrapper = styled.div`
  width: 100%;
  overflow-x: auto;
  margin-top: 0;
  background: white;
  border: 1px solid #e8ecf1;
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);

  &::-webkit-scrollbar { height: 5px; }
  &::-webkit-scrollbar-track { background: #f8fafc; border-radius: 4px; }
  &::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 4px; }
  &::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
`;

export const Table = styled.table`
  min-width: 600px;
  width: 100%;
  border-collapse: collapse;

  th,
  td {
    border-bottom: 1px solid #f1f5f9;
    padding: 10px 14px;
    text-align: left;
    font-size: 13px;
    vertical-align: middle;
    white-space: nowrap;
    line-height: 1.4;
    color: #334155;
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
`;

export const StatusDot = styled.span`
  display: inline-block;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: ${({ active }) => (active ? "#10b981" : "#ef4444")};
  margin-right: 6px;
  vertical-align: middle;
`;

export const ActionBtn = styled.button`
  padding: 4px 12px;
  background: white;
  color: #4f46e5;
  border: 1px solid #c7d2fe;
  border-radius: 6px;
  cursor: pointer;
  font-size: 12px;
  font-weight: 500;
  transition: all 0.15s;

  &:hover {
    background: #eef2ff;
    border-color: #4f46e5;
  }
`;

export const ToggleBtn = styled.button`
  padding: 4px 12px;
  background: white;
  color: ${({ active }) => (active ? "#ef4444" : "#10b981")};
  border: 1px solid ${({ active }) => (active ? "#fecaca" : "#a7f3d0")};
  border-radius: 6px;
  cursor: pointer;
  font-size: 12px;
  font-weight: 500;
  margin-left: 6px;
  transition: all 0.15s;

  &:hover {
    background: ${({ active }) => (active ? "#fef2f2" : "#ecfdf5")};
    border-color: ${({ active }) => (active ? "#ef4444" : "#10b981")};
  }
`;

// Modal
export const Overlay = styled.div`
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

export const ModalBox = styled.div`
  background: white;
  border-radius: 16px;
  padding: 24px;
  max-width: 460px;
  width: 100%;
  box-shadow: 0 25px 60px rgba(0, 0, 0, 0.2), 0 0 0 1px rgba(0,0,0,0.05);
  margin: auto;
`;

export const ModalTitle = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 18px;
  padding-bottom: 14px;
  border-bottom: 1px solid #f1f5f9;

  h3 {
    margin: 0;
    font-size: 16px;
    font-weight: 700;
    color: #0f172a;
  }

  button {
    background: none;
    border: none;
    font-size: 20px;
    cursor: pointer;
    color: #94a3b8;
    padding: 4px 8px;
    border-radius: 6px;
    transition: all 0.15s;

    &:hover {
      color: #ef4444;
      background: #fef2f2;
    }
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

  input,
  select {
    width: 100%;
    padding: 9px 12px;
    border: 1.5px solid #e2e8f0;
    border-radius: 8px;
    font-size: 13px;
    background: #fafbfc;
    color: #334155;
    box-sizing: border-box;
    transition: all 0.15s;

    &:focus {
      outline: none;
      border-color: #4f46e5;
      background: white;
      box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.08);
    }
  }
`;

export const CheckboxGroup = styled.div`
  margin-bottom: 16px;
  display: flex;
  align-items: center;
  gap: 8px;

  label {
    font-weight: 500;
    font-size: 13px;
    color: #475569;
    cursor: pointer;
  }

  input[type="checkbox"] {
    width: 16px;
    height: 16px;
    cursor: pointer;
    accent-color: #4f46e5;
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

export const SaveBtn = styled.button`
  padding: 9px 20px;
  background: linear-gradient(135deg, #4f46e5, #6366f1);
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 600;
  transition: all 0.2s;
  box-shadow: 0 2px 8px rgba(79, 70, 229, 0.25);

  &:hover {
    box-shadow: 0 4px 16px rgba(79, 70, 229, 0.35);
  }
  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

export const CancelBtn = styled.button`
  padding: 9px 20px;
  background: white;
  color: #475569;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  transition: all 0.2s;

  &:hover {
    border-color: #94a3b8;
    background: #f8fafc;
  }
`;
