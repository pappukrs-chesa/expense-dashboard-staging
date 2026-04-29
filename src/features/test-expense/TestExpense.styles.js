import styled from "styled-components";

export const Container = styled.div`
  width: 100%;
`;

export const TopBar = styled.div`
  display: flex;
  gap: 10px;
  margin-bottom: 12px;
  padding: 10px 16px;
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

export const FilterGroup = styled.div`
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  align-items: center;

  @media (max-width: 575.98px) {
    flex-direction: column;
    align-items: stretch;
  }
`;

export const FilterSelect = styled.select`
  padding: 8px 14px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  font-size: 13px;
  background: #f8fafc;
  color: #334155;
  min-width: 150px;
  cursor: pointer;
  transition: all 0.2s;

  &:focus {
    outline: none;
    border-color: #4f46e5;
    background: white;
    box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.08);
  }
`;

export const AddButton = styled.button`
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
`;

export const PrimaryButton = styled(AddButton)`
  background: linear-gradient(135deg, #4f46e5, #6366f1);
  color: white;
  border: none;
  box-shadow: 0 2px 8px rgba(79, 70, 229, 0.25);

  &:hover {
    color: white;
    box-shadow: 0 4px 16px rgba(79, 70, 229, 0.35);
    transform: translateY(-1px);
  }
  &:active { transform: translateY(0); }
`;

export const TableWrapper = styled.div`
  width: 100%;
  overflow-x: auto;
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
  min-width: 800px;
  width: 100%;
  border-collapse: collapse;

  th, td {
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

  tr:last-child td { border-bottom: none; }
  tbody tr { transition: background 0.1s ease; }
  tbody tr:hover { background-color: #f8faff !important; }
`;

export const StatusBadge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 10px;
  border-radius: 20px;
  font-size: 11px;
  font-weight: 600;
  text-transform: capitalize;

  &::before {
    content: "";
    width: 6px;
    height: 6px;
    border-radius: 50%;
  }

  ${({ $status }) => {
    switch ($status) {
      case "waiting": return "background: #fffbeb; color: #d97706; &::before { background: #d97706; }";
      case "approved": return "background: #eff6ff; color: #2563eb; &::before { background: #2563eb; }";
      case "PostedToSAP": return "background: #eef2ff; color: #4f46e5; &::before { background: #4f46e5; }";
      case "paid":
      case "completed": return "background: #ecfdf5; color: #059669; &::before { background: #059669; }";
      case "rejected": return "background: #fef2f2; color: #dc2626; &::before { background: #dc2626; }";
      default: return "background: #f1f5f9; color: #64748b; &::before { background: #94a3b8; }";
    }
  }}
`;

// Modal
export const Overlay = styled.div`
  position: fixed; inset: 0;
  background: rgba(15, 23, 42, 0.5);
  backdrop-filter: blur(6px);
  display: flex; align-items: center; justify-content: center;
  z-index: 3000; padding: 24px 16px; overflow-y: auto;
`;

export const ModalBox = styled.div`
  background: white;
  border-radius: 16px;
  padding: 24px;
  max-width: 520px;
  width: 100%;
  max-height: calc(100vh - 48px);
  overflow-y: auto;
  box-shadow: 0 25px 60px rgba(0, 0, 0, 0.2), 0 0 0 1px rgba(0,0,0,0.05);
  margin: auto;
`;

export const ModalTitle = styled.div`
  display: flex; justify-content: space-between; align-items: center;
  margin-bottom: 18px; padding-bottom: 14px; border-bottom: 1px solid #f1f5f9;
  h3 { margin: 0; font-size: 16px; font-weight: 700; color: #0f172a; }
  button {
    background: none; border: none; font-size: 20px; cursor: pointer;
    color: #94a3b8; padding: 4px 8px; border-radius: 6px; transition: all 0.15s;
    &:hover { color: #ef4444; background: #fef2f2; }
  }
`;

export const FormRow = styled.div`
  display: flex; gap: 12px;
  @media (max-width: 575.98px) { flex-direction: column; gap: 0; }
`;

export const FormGroup = styled.div`
  margin-bottom: 14px;
  flex: ${({ $flex }) => $flex || 1};

  label {
    display: block; font-weight: 600; font-size: 11px; margin-bottom: 5px;
    color: #64748b; text-transform: uppercase; letter-spacing: 0.3px;
  }

  input, select, textarea {
    width: 100%; padding: 9px 12px;
    border: 1.5px solid #e2e8f0; border-radius: 8px;
    font-size: 13px; background: #f8fafc; color: #334155;
    box-sizing: border-box; font-family: inherit; transition: all 0.15s;

    &:focus {
      outline: none; border-color: #4f46e5; background: white;
      box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.08);
    }
  }

  textarea { resize: vertical; min-height: 70px; }
`;

export const FileInput = styled.div`
  margin-bottom: 14px;

  label {
    display: block; font-weight: 600; font-size: 11px; margin-bottom: 5px;
    color: #64748b; text-transform: uppercase; letter-spacing: 0.3px;
  }

  input[type="file"] {
    width: 100%; padding: 9px 12px;
    border: 1.5px dashed #c7d2fe; border-radius: 8px;
    font-size: 12px; background: #f8fafc; color: #475569;
    box-sizing: border-box; cursor: pointer; transition: border-color 0.15s;

    &:hover { border-color: #4f46e5; }

    &::file-selector-button {
      padding: 4px 12px; border: 1px solid #c7d2fe; border-radius: 6px;
      background: #eef2ff; color: #4f46e5; cursor: pointer;
      font-size: 11px; font-weight: 600; margin-right: 10px; transition: all 0.15s;
      &:hover { background: #4f46e5; color: white; }
    }
  }

  .file-hint { font-size: 11px; color: #94a3b8; margin-top: 4px; }
`;

export const ModalActions = styled.div`
  display: flex; gap: 8px; justify-content: flex-end;
  margin-top: 18px; padding-top: 14px; border-top: 1px solid #f1f5f9;
`;

export const SaveBtn = styled.button`
  padding: 9px 20px;
  background: linear-gradient(135deg, #4f46e5, #6366f1);
  color: white; border: none; border-radius: 8px; cursor: pointer;
  font-size: 13px; font-weight: 600; transition: all 0.2s;
  box-shadow: 0 2px 8px rgba(79, 70, 229, 0.25);
  &:hover { box-shadow: 0 4px 16px rgba(79, 70, 229, 0.35); }
  &:disabled { opacity: 0.5; cursor: not-allowed; }
`;

export const CancelBtn = styled.button`
  padding: 9px 20px; background: white; color: #475569;
  border: 1px solid #e2e8f0; border-radius: 8px; cursor: pointer;
  font-size: 13px; font-weight: 500; transition: all 0.2s;
  &:hover { border-color: #94a3b8; background: #f8fafc; }
`;
