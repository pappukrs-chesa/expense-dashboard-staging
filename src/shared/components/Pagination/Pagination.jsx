import React from "react";
import { Button } from "antd";
import styled from "styled-components";
import "semantic-ui-css/semantic.min.css";

const PaginationWrapper = styled.div`
  margin-top: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 6px;

  @media (max-width: 575.98px) {
    margin-top: 14px;
    gap: 4px;
  }
`;

const PageButton = styled(Button)`
  @media (max-width: 575.98px) {
    min-width: 32px;
    padding: 0 8px;
    font-size: 12px;
    height: 28px;
  }
`;

const NavButton = styled(Button)`
  @media (max-width: 575.98px) {
    padding: 0 10px;
    font-size: 12px;
    height: 28px;
  }
`;

const Ellipsis = styled.span`
  margin: 0 2px;
  user-select: none;

  @media (max-width: 575.98px) {
    font-size: 12px;
  }
`;

const Pagination = ({ currentPage, totalPages, setCurrentPage }) => {
  const getPageNumbers = () => {
    const pages = [];
    const maxVisible = 3;

    for (let i = 1; i <= Math.min(maxVisible, totalPages); i++) {
      pages.push(i);
    }

    if (currentPage > maxVisible + 1) {
      pages.push("...");
    }

    const start = Math.max(maxVisible + 1, currentPage - 1);
    const end = Math.min(totalPages - maxVisible, currentPage + 1);
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }

    if (currentPage < totalPages - maxVisible - 1) {
      pages.push("...");
    }

    for (
      let i = Math.max(totalPages - maxVisible + 1, maxVisible + 1);
      i <= totalPages;
      i++
    ) {
      if (i > 0) pages.push(i);
    }

    return pages;
  };

  const pageNumbers = getPageNumbers();

  return (
    <PaginationWrapper className="pagination-controls">
      <NavButton
        onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
        disabled={currentPage === 1}
      >
        Previous
      </NavButton>

      {pageNumbers.map((number, index) =>
        number === "..." ? (
          <Ellipsis key={`ellipsis-${index}`}>...</Ellipsis>
        ) : (
          <PageButton
            key={number}
            onClick={() => setCurrentPage(number)}
            type={number === currentPage ? "primary" : "default"}
          >
            {number}
          </PageButton>
        )
      )}

      <NavButton
        onClick={() =>
          setCurrentPage((prev) => Math.min(prev + 1, totalPages))
        }
        disabled={currentPage === totalPages}
      >
        Next
      </NavButton>
    </PaginationWrapper>
  );
};

export default Pagination;
