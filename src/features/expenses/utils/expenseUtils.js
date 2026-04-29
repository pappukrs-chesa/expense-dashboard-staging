import { apiConfig } from "../../../config/apiConfig";

const { imageBaseUrl } = apiConfig;

export const formatCurrency = (amount) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(amount);
};

export const formatDate = (dateString) => {
  if (!dateString) return "-";
  return new Date(dateString).toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

export const buildBillFileObjects = (data) => {
  const fileObjects = [];

  if (data.bill_image_path && data.bill_image_path !== "null") {
    const fileUrl = `${imageBaseUrl}${encodeURI(data.bill_image_path)}`;
    fileObjects.push({
      url: fileUrl,
      type: data.bill_image_path.toLowerCase().includes(".pdf")
        ? "application/pdf"
        : "image/jpeg",
      name: data.bill_image_path,
    });
  }

  if (data.bills && Array.isArray(data.bills)) {
    data.bills.forEach((bill) => {
      if (bill.bill_image_path && bill.bill_image_path !== "null") {
        const fileUrl = `${imageBaseUrl}${encodeURI(bill.bill_image_path)}`;
        fileObjects.push({
          url: fileUrl,
          type: bill.bill_image_path.toLowerCase().includes(".pdf")
            ? "application/pdf"
            : "image/jpeg",
          name: bill.bill_image_path,
        });
      }
    });
  }

  return fileObjects;
};
