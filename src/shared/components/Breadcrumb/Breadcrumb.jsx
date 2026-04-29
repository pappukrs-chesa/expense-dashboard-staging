import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import styled from "styled-components";
import { FaChevronRight, FaHome } from "react-icons/fa";

const BreadcrumbContainer = styled.nav`
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  min-width: 0;
  overflow: hidden;

  @media (max-width: 575.98px) {
    font-size: 12px;
    gap: 4px;
  }
`;

const BreadcrumbItem = styled.span`
  display: flex;
  align-items: center;
  gap: 4px;
  color: ${({ $active, theme }) => ($active ? theme.textColor || "#1a1a1a" : "#8c8c8c")};
  font-weight: ${({ $active }) => ($active ? 600 : 400)};
  cursor: ${({ $active }) => ($active ? "default" : "pointer")};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: ${({ $active }) => ($active ? "200px" : "150px")};
  transition: color 0.2s;

  &:hover {
    color: ${({ $active }) => ($active ? undefined : "#1890ff")};
  }

  @media (max-width: 575.98px) {
    max-width: ${({ $active }) => ($active ? "120px" : "80px")};
  }
`;

const Separator = styled(FaChevronRight)`
  color: #bfbfbf;
  font-size: 10px;
  flex-shrink: 0;

  @media (max-width: 575.98px) {
    font-size: 8px;
  }
`;

const HomeIcon = styled(FaHome)`
  font-size: 14px;
  flex-shrink: 0;

  @media (max-width: 575.98px) {
    font-size: 12px;
  }
`;

// Route segment to display label mapping
const ROUTE_LABELS = {
  home: "Home",
  "tada-approval": "TADA Claims",
  "tada-lifecycle": "TADA Claims",
  "expenses-production": "Production Expenses",
  profile: "Profile",
};

const Breadcrumb = () => {
  const location = useLocation();
  const navigate = useNavigate();

  // Don't show breadcrumb on login page
  if (location.pathname === "/") return null;

  const pathSegments = location.pathname.split("/").filter(Boolean);

  // Build breadcrumb items from path segments
  const crumbs = pathSegments.map((segment, index) => {
    const path = "/" + pathSegments.slice(0, index + 1).join("/");
    const isLast = index === pathSegments.length - 1;

    // Check if segment is a dynamic ID (number or UUID-like)
    const isId = /^\d+$/.test(segment) || segment.length > 20;

    let label;
    if (isId) {
      label = `#${segment}`;
    } else {
      label = ROUTE_LABELS[segment] || segment
        .split("-")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ");
    }

    return { label, path, isLast };
  });

  return (
    <BreadcrumbContainer aria-label="Breadcrumb">
      <BreadcrumbItem
        onClick={() => navigate("/home")}
        title="Home"
      >
        <HomeIcon />
      </BreadcrumbItem>

      {crumbs.map((crumb, index) => (
        <React.Fragment key={crumb.path}>
          <Separator />
          <BreadcrumbItem
            $active={crumb.isLast}
            onClick={() => !crumb.isLast && navigate(crumb.path)}
            title={crumb.label}
          >
            {crumb.label}
          </BreadcrumbItem>
        </React.Fragment>
      ))}
    </BreadcrumbContainer>
  );
};

export default Breadcrumb;
