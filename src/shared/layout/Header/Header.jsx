import React, { useState, useContext, useRef, useEffect } from "react";
import styled from "styled-components";
import { FaSearch, FaUser, FaSignOutAlt, FaTimes, FaBars } from "react-icons/fa";
import { Button } from "react-bootstrap";
const ChesaImage = "/images/chesa.png";
import { SidebarContext } from "../../context/SidebarContext";
import { useLocation, useNavigate } from "react-router-dom";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import { useAuth } from "../../../features/auth/AuthContext";
import { toast } from "../../utils/toastUtils";
import { SearchContext } from "../../context/SearchContext";
// Breadcrumb removed — page title shown inline instead (SaaS standard pattern)
import NotificationsIcon from "@mui/icons-material/Notifications";
import { Badge } from "@mui/material";
import NotificationModal from "../../components/Modal/NotificationModal";
import LogoutModal from "../../components/LogoutModal/LogoutModal";
import CommandPalette from "../../components/CommandPalette/CommandPalette";
import "./Header.css";

const HeaderContainer = styled.header`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  width: 100%;
  background: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  color: ${({ theme }) => theme.textColor};
  padding: 10px 24px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid rgba(0, 0, 0, 0.06);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
  z-index: 1050;
  gap: 12px;
  height: 64px;

  @media (max-width: 992px) {
    padding: 10px 16px;
  }

  @media (max-width: 575.98px) {
    padding: 8px 12px;
    gap: 8px;
    height: 56px;
  }
`;

// ── Route → Page Title mapping ──
const ROUTE_TITLES = {
  "/home": "Home",
  "/global-expenses": "Global Expenses",
  "/tada-approval": "TADA Claims",
  "/tada-lifecycle": "TADA Claims",
  "/tada-gl-codes": "GL Code Mapping",
  "/tada-manager": "Manager Approval",
  "/tada-conflicts": "Visit Conflicts",
  "/pending-closures": "Pending Closures",
  "/expenses-production": "Production Expenses",
  "/categories": "Categories",
  "/vendors": "Vendors",
  "/pi-raised-intimations": "PI Raised Intimations",
  "/admin-employee-glcode": "Employee GL Code Map",
  "/system-health": "System Health",
  "/test-workbench": "Test Workbench",
  "/test-expense": "Test Expense",
  "/profile": "Profile",
};

const HeaderPageTitle = styled.span`
  font-size: 14px;
  font-weight: 600;
  color: #0f172a;
  white-space: nowrap;
  letter-spacing: -0.1px;

  @media (max-width: 575.98px) {
    font-size: 13px;
  }
`;

const HeaderSeparator = styled.span`
  width: 1px;
  height: 20px;
  background: #e2e8f0;
  flex-shrink: 0;
`;

const ToggleButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 1px solid rgba(0, 0, 0, 0.1);
  cursor: pointer;
  z-index: 1001;
  padding: 0;
  transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
  flex-shrink: 0;

  /* Desktop: chevron style at sidebar edge */
  background-color: ${({ $isPinned }) =>
    $isPinned ? "#fff" : "rgba(44, 62, 80, 0.9)"};
  color: ${({ $isPinned }) => ($isPinned ? "#2c3e50" : "#fff")};
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);

  &:hover {
    transform: scale(1.05);
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.18);
  }

  @media (max-width: 992px) {
    /* Mobile: hamburger style */
    background-color: transparent;
    color: ${({ theme }) => theme.textColor || "#2c3e50"};
    border-color: transparent;
    box-shadow: none;
    width: 40px;
    height: 40px;
    font-size: 20px;

    &:hover {
      background-color: rgba(0, 0, 0, 0.05);
      box-shadow: none;
    }
  }

  @media (max-width: 575.98px) {
    width: 36px;
    height: 36px;
  }
`;

const LogoContainer = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;

  @media (max-width: 575.98px) {
    gap: 8px;
  }
`;

const LogoImage = styled.img`
  height: 44px;
  width: auto;
  object-fit: contain;
  flex-shrink: 0;

  @media (max-width: 767.98px) {
    height: 36px;
  }

  @media (max-width: 575.98px) {
    height: 32px;
  }

  @media (max-width: 359.98px) {
    display: none;
  }
`;


const SearchBar = styled.div`
  display: ${({ $isVisible }) => ($isVisible ? "flex" : "none")};
  align-items: center;
  position: relative;
  flex: 1;
  max-width: 280px;
  margin-left: auto;

  input {
    width: 100%;
    padding: 8px 40px 8px 15px;
    border-radius: 25px;
    border: 1px solid ${({ theme }) => theme.searchBorderColor};
    background-color: ${({ theme }) => theme.searchBgColor};
    color: ${({ theme }) => theme.textColor};
    font-size: 14px;
    outline: none;
    transition: all 0.3s ease;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);

    &:focus {
      border-color: ${({ theme }) => theme.buttonHoverBgColor};
      box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
    }
  }

  button {
    background: none;
    border: none;
    color: ${({ theme }) => theme.iconColor};
    cursor: pointer;
    position: absolute;
    right: 12px;
    font-size: 14px;
    padding: 4px;
  }

  @media (max-width: 767.98px) {
    position: absolute;
    top: 100%;
    left: 0;
    right: 0;
    max-width: 100%;
    padding: 8px 12px;
    background: rgba(255, 255, 255, 0.95);
    backdrop-filter: blur(10px);
    border-bottom: 1px solid rgba(0, 0, 0, 0.08);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
    z-index: 1000;
    margin-left: 0;

    input {
      width: 100%;
    }
  }
`;

const ActionsContainer = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  flex-shrink: 0;

  @media (max-width: 767.98px) {
    gap: 8px;
  }

  @media (max-width: 575.98px) {
    gap: 6px;
  }
`;

const IconWrapper = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background-color: ${({ theme }) => theme.searchBgColor || "#f0f2f5"};
  color: ${({ theme }) => theme.iconColor || "#5f6368"};
  cursor: pointer;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  flex-shrink: 0;

  &:hover {
    background-color: ${({ theme }) =>
      theme.buttonHoverBgColor || "#e2e6eb"};
    color: ${({ theme }) => theme.buttonHoverColor || "#1a73e8"};
    transform: translateY(-1px);
    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.08);
  }

  svg {
    font-size: 18px;
  }

  @media (max-width: 575.98px) {
    width: 36px;
    height: 36px;

    svg {
      font-size: 16px;
    }
  }
`;

const ProfileButton = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 16px 6px 6px;
  border-radius: 30px;
  background-color: ${({ theme }) => theme.searchBgColor || "#f0f2f5"};
  cursor: pointer;
  border: 1px solid transparent;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  flex-shrink: 0;

  &:hover {
    background-color: ${({ theme }) =>
      theme.buttonHoverBgColor || "#e2e6eb"};
    border: 1px solid rgba(0, 0, 0, 0.05);
    transform: translateY(-1px);
    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.08);
  }

  .avatar {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background-color: ${({ theme }) => theme.primaryColor || "#1a73e8"};
    color: white;
    font-weight: 600;
    font-size: 14px;
    flex-shrink: 0;
  }

  .username {
    font-size: 14px;
    font-weight: 500;
    color: ${({ theme }) => theme.textColor};
    white-space: nowrap;
  }

  /* Mobile: avatar only, hide username */
  @media (max-width: 767.98px) {
    padding: 4px;
    border-radius: 50%;
    gap: 0;

    .username {
      display: none;
    }
  }
`;

const SkeletonCircle = styled.div`
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: linear-gradient(
    90deg,
    #f0f2f5 25%,
    #e2e6eb 50%,
    #f0f2f5 75%
  );
  background-size: 200% 100%;
  animation: bg-skeleton-shimmer 1.5s infinite linear;
  flex-shrink: 0;

  @media (max-width: 575.98px) {
    width: 36px;
    height: 36px;
  }
`;

const SkeletonPill = styled.div`
  width: 120px;
  height: 40px;
  border-radius: 30px;
  background: linear-gradient(
    90deg,
    #f0f2f5 25%,
    #e2e6eb 50%,
    #f0f2f5 75%
  );
  background-size: 200% 100%;
  animation: bg-skeleton-shimmer 1.5s infinite linear;

  @media (max-width: 767.98px) {
    width: 36px;
    height: 36px;
    border-radius: 50%;
  }
`;

const StyledBadge = styled(Badge)`
  & .MuiBadge-badge {
    background-color: #f5222d;
    color: white;
    font-weight: 600;
    box-shadow: 0 0 0 2px ${({ theme }) => theme.headerBgColor};
  }
`;

const ProfileDropdown = styled.div`
  position: absolute;
  top: 120%;
  right: 0;
  background-color: white;
  border-radius: 12px;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.12);
  width: 220px;
  z-index: 1000;
  overflow: hidden;
  border: 1px solid rgba(0, 0, 0, 0.05);
  animation: dropdownFadeIn 0.2s ease;

  @media (max-width: 575.98px) {
    width: 200px;
    right: -8px;
  }

  @keyframes dropdownFadeIn {
    from {
      opacity: 0;
      transform: translateY(-8px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
`;

const DropdownItem = styled.div`
  padding: 12px 16px;
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  transition: background 0.2s;
  font-size: 14px;
  color: ${({ $danger }) => ($danger ? "#f5222d" : "#333")};
  font-weight: ${({ $danger }) => ($danger ? 500 : 400)};

  &:hover {
    background-color: ${({ $danger }) => ($danger ? "#fff1f0" : "#f8f9fa")};
  }

  svg {
    color: ${({ $danger }) => ($danger ? "#f5222d" : "#555")};
    flex-shrink: 0;
  }
`;

const Header = () => {
  const { isPinned, togglePin } = useContext(SidebarContext);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isSearchBarVisible, setIsSearchBarVisible] = useState(false);
  const profileRef = useRef(null);
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { searchTerm, setSearchTerm } = useContext(SearchContext);
  const [notificationData, setNotificationData] = useState({
    technicianData: [],
    closeCallsData: [],
  });
  const [open, setOpen] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsInitializing(false);
    }, 800);
    return () => clearTimeout(timer);
  }, []);

  // Ctrl+K / Cmd+K shortcut for command palette
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setIsProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  const unreadTechnicianDataCount =
    notificationData.technicianData?.filter((item) => item.read === "unread")
      .length || 0;
  const unreadCloseCallsDataCount =
    notificationData.closeCallsData?.filter(
      (item) =>
        item.read === "unread" &&
        (item.status === "Closed" || item.status === "Not Satisfied")
    ).length || 0;

  const totalUnreadNotifications =
    unreadTechnicianDataCount + unreadCloseCallsDataCount;

  const handleSearchIconClick = () => {
    setIsSearchBarVisible(!isSearchBarVisible);
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };

  const clearSearch = () => {
    setSearchTerm("");
  };

  const handleViewProfile = () => {
    navigate("/profile");
    setIsProfileOpen(false);
  };

  const handleLogout = () => {
    setShowLogoutModal(true);
    setIsProfileOpen(false);
  };

  const confirmLogout = () => {
    logout();
    toast.success("Logged out successfully!");
    navigate("/");
  };

  return (
    <HeaderContainer>
      <LogoContainer>
        <LogoImage src={ChesaImage} alt="Chesa Logo" />
        {location.pathname !== "/" && (
          <>
            <HeaderSeparator />
            <HeaderPageTitle>
              {ROUTE_TITLES[location.pathname]
                || ROUTE_TITLES["/" + location.pathname.split("/").filter(Boolean)[0]]
                || location.pathname.split("/").filter(Boolean)[0]?.split("-").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")}
            </HeaderPageTitle>
          </>
        )}
      </LogoContainer>

      <ActionsContainer>
        {isInitializing ? (
          <>
            <SkeletonCircle />
            <SkeletonCircle />
            <SkeletonPill />
          </>
        ) : (
          <>
            <div
              onClick={() => setCommandPaletteOpen(true)}
              title="Search (Ctrl+K)"
              style={{
                display: "flex", alignItems: "center", gap: 8, padding: "6px 14px",
                background: "#f1f5f9", borderRadius: 8, cursor: "pointer",
                border: "1px solid #e2e8f0", transition: "all 0.15s", minWidth: 160,
              }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#4f46e5"; e.currentTarget.style.background = "#f8faff"; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = "#e2e8f0"; e.currentTarget.style.background = "#f1f5f9"; }}
            >
              <FaSearch style={{ color: "#94a3b8", fontSize: 13 }} />
              <span style={{ color: "#94a3b8", fontSize: 13, flex: 1 }}>Search...</span>
              <kbd style={{ fontSize: 10, color: "#94a3b8", background: "white", border: "1px solid #e2e8f0", borderRadius: 4, padding: "1px 5px", fontFamily: "inherit", fontWeight: 600 }}>
                Ctrl+K
              </kbd>
            </div>

            <IconWrapper title="Notifications" onClick={() => setOpen(true)}>
              <StyledBadge badgeContent={totalUnreadNotifications} max={99}>
                <NotificationsIcon style={{ fontSize: "22px" }} />
              </StyledBadge>
            </IconWrapper>

            <div style={{ position: "relative" }} ref={profileRef}>
              <ProfileButton
                onClick={() => setIsProfileOpen(!isProfileOpen)}
              >
                <div className="avatar">
                  {(typeof user === "string" ? user : user?.name || user?.username || user?.userId || "U").charAt(0).toUpperCase()}
                </div>
                <div className="username">
                  {(typeof user === "string" ? user : user?.name || user?.username || user?.userId || "USER").toUpperCase()}
                </div>
              </ProfileButton>

              {isProfileOpen && (
                <ProfileDropdown>
                  <div
                    style={{
                      padding: "16px",
                      borderBottom: "1px solid #f0f2f5",
                    }}
                  >
                    <div
                      style={{
                        fontWeight: 600,
                        fontSize: "14px",
                        color: "#333",
                      }}
                    >
                      {typeof user === "string" ? user : user?.name || user?.username || user?.userId || "User Account"}
                    </div>
                    <div
                      style={{
                        fontSize: "12px",
                        color: "#888",
                        marginTop: "4px",
                      }}
                    >
                      Manage your account
                    </div>
                  </div>
                  <DropdownItem onClick={handleViewProfile}>
                    <FaUser /> <span>Profile</span>
                  </DropdownItem>
                  <DropdownItem $danger onClick={handleLogout}>
                    <FaSignOutAlt /> <span>Logout</span>
                  </DropdownItem>
                </ProfileDropdown>
              )}
            </div>
          </>
        )}
      </ActionsContainer>

      <NotificationModal
        open={open}
        onClose={() => setOpen(false)}
        data={notificationData}
      />

      <LogoutModal
        isOpen={showLogoutModal}
        onClose={() => setShowLogoutModal(false)}
        onConfirm={confirmLogout}
      />

      <CommandPalette
        open={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
      />
    </HeaderContainer>
  );
};

export default Header;
