import styled, { keyframes, css } from "styled-components";

export const Container = styled.div`
  width: 100%;
  max-width: 900px;
`;

export const StepCard = styled.div`
  background: white;
  border: 1px solid #e8ecf1;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 14px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  border-left: 4px solid ${({ $active, $done }) =>
    $done ? '#10b981' : $active ? '#4f46e5' : '#e2e8f0'};
  opacity: ${({ $disabled }) => ($disabled ? 0.45 : 1)};
  pointer-events: ${({ $disabled }) => ($disabled ? 'none' : 'auto')};
  transition: border-color 0.2s, opacity 0.2s;
`;

export const StepHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;

  .step-number {
    width: 28px;
    height: 28px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 13px;
    font-weight: 700;
    color: white;
    background: ${({ $done }) => ($done ? '#10b981' : '#4f46e5')};
    box-shadow: 0 2px 6px ${({ $done }) => ($done ? 'rgba(16,185,129,0.3)' : 'rgba(79,70,229,0.3)')};
  }

  h3 {
    margin: 0;
    font-size: 15px;
    font-weight: 700;
    color: #0f172a;
  }

  .step-badge {
    margin-left: auto;
    font-size: 11px;
    padding: 3px 10px;
    border-radius: 20px;
    font-weight: 600;
  }
`;

export const FormRow = styled.div`
  display: flex;
  gap: 12px;

  @media (max-width: 575.98px) {
    flex-direction: column;
    gap: 0;
  }
`;

export const FormGroup = styled.div`
  margin-bottom: 12px;
  flex: ${({ $flex }) => $flex || 1};

  label {
    display: block;
    font-weight: 600;
    font-size: 11px;
    margin-bottom: 5px;
    color: #64748b;
    text-transform: uppercase;
    letter-spacing: 0.3px;
  }

  input,
  select {
    width: 100%;
    padding: 8px 12px;
    border: 1.5px solid #e2e8f0;
    border-radius: 8px;
    font-size: 13px;
    background: #f8fafc;
    color: #334155;
    box-sizing: border-box;
    font-family: inherit;
    transition: all 0.15s;

    &:focus {
      outline: none;
      border-color: #4f46e5;
      background: white;
      box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.08);
    }
  }
`;

export const RadioGroup = styled.div`
  display: flex;
  gap: 16px;
  align-items: center;
  margin-top: 4px;

  label {
    display: flex;
    align-items: center;
    gap: 5px;
    font-weight: 500;
    font-size: 13px;
    cursor: pointer;
    margin-bottom: 0;
    text-transform: none;
    letter-spacing: 0;
    color: #475569;
  }

  input[type="radio"] {
    width: auto;
    margin: 0;
    accent-color: #4f46e5;
  }
`;

export const ActionBtn = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 20px;
  background: ${({ $variant }) =>
    $variant === 'success' ? 'linear-gradient(135deg, #059669, #10b981)' :
    $variant === 'secondary' ? 'white' :
    'linear-gradient(135deg, #4f46e5, #6366f1)'};
  color: ${({ $variant }) => $variant === 'secondary' ? '#475569' : 'white'};
  border: ${({ $variant }) => $variant === 'secondary' ? '1px solid #e2e8f0' : 'none'};
  border-radius: 8px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 600;
  transition: all 0.2s;
  box-shadow: ${({ $variant }) => $variant === 'secondary' ? '0 1px 2px rgba(0,0,0,0.04)' : '0 2px 8px rgba(79,70,229,0.25)'};

  &:hover {
    transform: translateY(-1px);
    box-shadow: ${({ $variant }) => $variant === 'secondary' ? '0 2px 8px rgba(0,0,0,0.08)' : '0 4px 16px rgba(79,70,229,0.35)'};
  }
  &:active { transform: translateY(0); }
  &:disabled { opacity: 0.5; cursor: not-allowed; transform: none; box-shadow: none; }
`;

export const ResultBox = styled.div`
  margin-top: 10px;
  padding: 10px 14px;
  background: ${({ $error }) => ($error ? '#fef2f2' : '#ecfdf5')};
  border: 1px solid ${({ $error }) => ($error ? '#fecaca' : '#a7f3d0')};
  border-radius: 8px;
  font-size: 12.5px;
  color: ${({ $error }) => ($error ? '#dc2626' : '#059669')};
  word-break: break-word;

  code { font-weight: 700; color: ${({ $error }) => ($error ? '#b91c1c' : '#047857')}; }
`;

export const ManualIdRow = styled.div`
  display: flex;
  align-items: flex-end;
  gap: 8px;
  margin-bottom: 12px;

  .or-divider {
    font-size: 11px;
    color: #94a3b8;
    padding-bottom: 10px;
  }
`;

// Status dashboard styles
export const StatusGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 10px;
  margin-top: 10px;
`;

export const StatusCard = styled.div`
  padding: 12px 14px;
  border-radius: 10px;
  background: #f8fafc;
  border: 1px solid #e8ecf1;

  .label {
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    color: #94a3b8;
    margin-bottom: 4px;
    letter-spacing: 0.5px;
  }

  .value {
    font-size: 14px;
    font-weight: 700;
    color: #0f172a;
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
  text-transform: capitalize;

  &::before {
    content: "";
    width: 6px;
    height: 6px;
    border-radius: 50%;
  }

  ${({ $status }) => {
    switch ($status) {
      case 'Scheduled':
      case 'pending':
      case 'draft':
        return css`background: #fffbeb; color: #d97706; &::before { background: #d97706; }`;
      case 'Completed':
      case 'verified':
      case 'approved':
      case 'manager_approved':
      case 'accounts_approved':
        return css`background: #ecfdf5; color: #059669; &::before { background: #059669; }`;
      case 'waiting':
        return css`background: #eff6ff; color: #2563eb; &::before { background: #2563eb; }`;
      case 'expired':
      case 'rejected':
        return css`background: #fef2f2; color: #dc2626; &::before { background: #dc2626; }`;
      default:
        return css`background: #f1f5f9; color: #64748b; &::before { background: #94a3b8; }`;
    }
  }}
`;

export const RefreshBar = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  font-size: 12px;
  color: #64748b;

  .auto-refresh {
    display: flex;
    align-items: center;
    gap: 5px;
    font-size: 12px;
    color: #64748b;

    input[type="checkbox"] {
      accent-color: #4f46e5;
    }
  }
`;

export const TimelineRow = styled.div`
  display: flex;
  gap: 12px;
  padding: 8px 0;
  border-bottom: 1px solid #f1f5f9;
  font-size: 13px;
  align-items: center;

  &:last-child { border-bottom: none; }

  .tech-name {
    font-weight: 600;
    min-width: 120px;
    color: #0f172a;
  }

  .date {
    color: #64748b;
    min-width: 90px;
    font-size: 12px;
  }
`;

export const OtpCode = styled.code`
  background: #fffbeb;
  color: #d97706;
  padding: 3px 10px;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 800;
  letter-spacing: 3px;
  border: 1px solid #fde68a;
`;
