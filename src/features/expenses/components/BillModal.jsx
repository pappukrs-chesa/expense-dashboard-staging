import React from "react";
import { toast } from "../../../shared/utils/toastUtils";
import {
  Modal,
  ModalContent,
  ModalHeader,
  CloseButton,
  BillInfo,
  BillImageContainer,
} from "../ExpensesProduction.styles";
import { formatCurrency, formatDate } from "../utils/expenseUtils";

const BillModal = ({ billModal, onClose }) => {
  if (!billModal.visible) return null;

  return (
    <Modal>
      <ModalContent>
        <ModalHeader>
          <h2>View Bills</h2>
          <CloseButton onClick={onClose}>×</CloseButton>
        </ModalHeader>

        {billModal.claim && (
          <BillInfo>
            <p>
              <strong>ID:</strong> {billModal.claim.id}
            </p>
            <p>
              <strong>Category:</strong> {billModal.claim.category}
            </p>
            <p>
              <strong>Amount:</strong> {formatCurrency(billModal.claim.amount)}
            </p>
            <p>
              <strong>Vendor:</strong> {billModal.claim.vendor || "-"}
            </p>
            <p>
              <strong>Date:</strong> {formatDate(billModal.claim.bill_date)}
            </p>
            {billModal.claim.bill_due_date && (
              <p>
                <strong>Due Date:</strong> {formatDate(billModal.claim.bill_due_date)}
              </p>
            )}
            {billModal.claim.bill_description && (
              <p>
                <strong>Description:</strong>{" "}
                {billModal.claim.bill_description}
              </p>
            )}
            {billModal.claim.remarks && (
              <p>
                <strong>Remarks:</strong> {billModal.claim.remarks}
              </p>
            )}
          </BillInfo>
        )}

        <div>
          <h3>Attached Bills ({billModal.files.length})</h3>
          {billModal.files.map((file, index) => (
            <BillImageContainer key={index}>
              <p style={{ marginBottom: "10px", fontWeight: "bold" }}>
                Bill {index + 1}: {file.name}
              </p>
              {file.type === "application/pdf" ? (
                <iframe
                  src={file.url}
                  width="100%"
                  height={window.innerWidth <= 576 ? "350px" : "600px"}
                  title={`Bill ${index + 1}`}
                  style={{ border: "none", borderRadius: "4px" }}
                />
              ) : (
                <img
                  src={file.url}
                  alt={`Bill ${index + 1}`}
                  style={{
                    maxWidth: "100%",
                    height: "auto",
                    borderRadius: "4px",
                  }}
                  onError={() => {
                    console.error("Image failed to load:", file.url);
                    toast.error(`Failed to load image: ${file.name}`);
                  }}
                />
              )}
            </BillImageContainer>
          ))}
        </div>
      </ModalContent>
    </Modal>
  );
};

export default BillModal;
