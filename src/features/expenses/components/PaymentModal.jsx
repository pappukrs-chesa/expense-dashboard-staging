import React, { useState } from "react";
import {
  Modal,
  ModalContent,
  ModalHeader,
  CloseButton,
  BillInfo,
  Button,
  PaymentButton,
  FormGroup,
  ModalActions,
} from "../ExpensesProduction.styles";
import { formatCurrency, formatDate } from "../utils/expenseUtils";

const PaymentModal = ({ visible, expense, bankAccounts, loading, onClose, onSubmit }) => {
  const [bankAccount, setBankAccount] = useState("");
  const [utrNumber, setUtrNumber] = useState("");
  const [docDate, setDocDate] = useState(new Date().toISOString().split("T")[0]);

  if (!visible || !expense) return null;

  const handleSubmit = () => {
    if (!bankAccount) return;
    if (!utrNumber.trim()) return;
    const selectedBankObj = bankAccounts.find(b => b.value === bankAccount);
    onSubmit({
      expenseId: expense.id,
      bankAccount,
      utrNumber: utrNumber.trim(),
      bplId: selectedBankObj?.bplId || null,
      docDate,
    });
  };

  return (
    <Modal>
      <ModalContent>
        <ModalHeader>
          <h2>Make Payment</h2>
          <CloseButton onClick={onClose}>&times;</CloseButton>
        </ModalHeader>

        <BillInfo>
          <p><strong>ID:</strong> #{expense.id}</p>
          <p><strong>Category:</strong> {expense.category}</p>
          <p><strong>Vendor:</strong> {expense.vendor || "-"}</p>
          <p><strong>Amount:</strong> {formatCurrency(expense.amount)}</p>
          <p><strong>Bill Date:</strong> {formatDate(expense.bill_date)}</p>
          <p><strong>SAP Invoice:</strong> Doc #{expense.sap_doc_number} / J#{expense.journal_number}</p>
        </BillInfo>

        <FormGroup>
          <label>Bank Account *</label>
          <select value={bankAccount} onChange={(e) => setBankAccount(e.target.value)}>
            <option value="">Select Bank Account</option>
            {bankAccounts.map((bank) => (
              <option key={bank.value} value={bank.value}>
                {bank.label}
              </option>
            ))}
          </select>
        </FormGroup>

        <FormGroup>
          <label>UTR Number *</label>
          <input
            type="text"
            placeholder="Enter UTR / Transaction Reference"
            value={utrNumber}
            onChange={(e) => setUtrNumber(e.target.value)}
          />
        </FormGroup>

        <FormGroup>
          <label>Payment Date</label>
          <input
            type="date"
            value={docDate}
            onChange={(e) => setDocDate(e.target.value)}
            style={{
              backgroundColor: "#f0f9ff",
              border: "1px solid #91d5ff",
            }}
          />
        </FormGroup>

        <ModalActions>
          <Button
            onClick={onClose}
            style={{ background: "#6b7280" }}
          >
            Cancel
          </Button>
          <PaymentButton
            onClick={handleSubmit}
            disabled={loading || !bankAccount || !utrNumber.trim()}
          >
            {loading ? "Processing..." : `Pay ${formatCurrency(expense.amount)}`}
          </PaymentButton>
        </ModalActions>
      </ModalContent>
    </Modal>
  );
};

export default PaymentModal;
