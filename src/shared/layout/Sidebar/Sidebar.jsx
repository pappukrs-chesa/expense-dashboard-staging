import React, { useContext, useRef, useEffect, useState } from "react";
import { Navbar, Nav } from "react-bootstrap";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { SidebarContext } from "../../context/SidebarContext";
import "./Sidebar.css";
import {
  FaHome,
  FaDonate,
  FaChevronDown,
  FaChevronRight,
  FaCheckCircle,
  FaHistory,
  FaMoneyBillWave,
  FaFileInvoiceDollar,
  FaTags,
  FaTruck,
  FaFlask,
  FaCodeBranch,
  FaUserCheck,
  FaCogs,
  FaIdBadge,
  FaExclamationTriangle,
  FaHeadset,
  FaClipboardCheck,
  FaShieldAlt,
  FaGlobeAmericas,
} from "react-icons/fa";
import { toast } from "../../utils/toastUtils";
import LogoutModal from "../../components/LogoutModal/LogoutModal";
import { useAuth } from "../../../features/auth/AuthContext";
import { apiConfig } from "../../../config/apiConfig";

const companyLogo = "/images/chesa.png";

const Sidebar = () => {
  const {
    isSidebarOpen,
    isPinned,
    isHoverOpen,
    togglePin,
    closeSidebar,
    handleMouseEnter,
    handleMouseLeave,
  } = useContext(SidebarContext);

  const { logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const hoverTimerRef = useRef(null);

  // Active route detection
  const isServiceRoute = ["/tada-conflicts", "/pending-closures", "/tada-manager", "/system-health"].includes(location.pathname);
  const isTadaRoute = location.pathname.startsWith("/tada-") && !isServiceRoute;
  const isFinanceRoute = location.pathname.startsWith("/expenses-") || location.pathname.startsWith("/categories") || location.pathname.startsWith("/vendors") || location.pathname.startsWith("/pi-raised");
  const isAdminRoute = location.pathname.startsWith("/admin-");
  const isTestRoute = location.pathname === "/test-workbench" || location.pathname === "/test-expense";

  // Open menu state — auto-opens based on current route
  const [openMenu, setOpenMenu] = useState("");

  useEffect(() => {
    if (isServiceRoute) setOpenMenu("service");
    else if (isTadaRoute) setOpenMenu("tada");
    else if (isFinanceRoute) setOpenMenu("finance");
    else if (isAdminRoute) setOpenMenu("admin");
    else if (isTestRoute) setOpenMenu("test");
  }, [location.pathname]);

  const toggleMenu = (menu) => {
    setOpenMenu((prev) => (prev === menu ? "" : menu));
  };

  // Hover with 200ms delay to prevent accidental flyout
  const onSidebarEnter = () => {
    hoverTimerRef.current = setTimeout(() => {
      handleMouseEnter();
    }, 200);
  };

  const onSidebarLeave = () => {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    handleMouseLeave();
  };

  // Close sidebar on nav click (search auto-clears on route change via SearchContext)
  const handleNavClick = () => {
    closeSidebar();
  };

  const handleLogout = () => {
    setShowLogoutModal(true);
  };

  const confirmLogout = () => {
    logout();
    toast.success("Logged out successfully!");
    navigate("/");
    closeSidebar();
  };

  const isMenuOpen = (menu) => openMenu === menu;

  return (
    <>
      {/* Backdrop — visible on mobile when sidebar open */}
      {isHoverOpen && !isPinned && (
        <div className="sidebar-backdrop" onClick={closeSidebar} />
      )}

      <Navbar
        bg="transparent"
        variant="dark"
        className={`flex-column sidebar ${!isSidebarOpen ? "collapsed" : ""} ${isHoverOpen && !isPinned ? "flyout" : ""}`}
        onMouseEnter={onSidebarEnter}
        onMouseLeave={onSidebarLeave}
      >
        <div className="sidebar-header">
          {isSidebarOpen && (
            <button
              className="sidebar-pin-btn"
              onClick={togglePin}
              title={isPinned ? "Unpin sidebar (auto-collapse)" : "Pin sidebar (keep open)"}
            >
              {isPinned ? "📌" : "📍"}
            </button>
          )}
          <img
            src={companyLogo}
            alt="Company Logo"
            className="company-logo"
          />
          {isSidebarOpen && <h5>CHESA DENTAL CARE</h5>}
        </div>

        <Nav className="flex-column nav">
          {/* Home */}
          <Nav.Link
            as={Link}
            to="/home"
            className={`sidebar-option1 ${location.pathname === "/home" ? "active" : ""}`}
            onClick={handleNavClick}
            title={!isSidebarOpen ? "Home" : undefined}
          >
            <FaHome className="sidebar-icon" />
            {isSidebarOpen && <span>Home</span>}
          </Nav.Link>

          {/* Global Expenses */}
          <Nav.Link
            as={Link}
            to="/global-expenses"
            className={`sidebar-option1 ${location.pathname === "/global-expenses" ? "active" : ""}`}
            onClick={handleNavClick}
            title={!isSidebarOpen ? "Global Expenses" : undefined}
          >
            <FaGlobeAmericas className="sidebar-icon" />
            {isSidebarOpen && <span>Global Expenses</span>}
          </Nav.Link>

          {/* Service Submenu */}
          {apiConfig.sidebarMenus.service && (
            <div className="sidebar-submenu-wrapper">
              <div
                className={`sidebar-option1 sidebar-submenu-trigger ${isServiceRoute ? "active" : ""}`}
                onClick={() => isSidebarOpen ? toggleMenu("service") : null}
                title={!isSidebarOpen ? "Service" : undefined}
              >
                <FaHeadset className="sidebar-icon" />
                {isSidebarOpen && (
                  <>
                    <span>Service</span>
                    {isMenuOpen("service") ? (
                      <FaChevronDown className="submenu-arrow open" />
                    ) : (
                      <FaChevronRight className="submenu-arrow" />
                    )}
                  </>
                )}
              </div>
              {isSidebarOpen && isMenuOpen("service") && (
                <div className="sidebar-submenu open">
                  <Nav.Link as={Link} to="/tada-conflicts" className={`sidebar-submenu-item ${location.pathname === "/tada-conflicts" ? "active" : ""}`} onClick={handleNavClick}>
                    <FaExclamationTriangle className="sidebar-icon-sub" /> Visit Conflicts
                  </Nav.Link>
                  <Nav.Link as={Link} to="/pending-closures" className={`sidebar-submenu-item ${location.pathname === "/pending-closures" ? "active" : ""}`} onClick={handleNavClick}>
                    <FaClipboardCheck className="sidebar-icon-sub" /> Pending Closures
                  </Nav.Link>
                  <Nav.Link as={Link} to="/tada-manager" className={`sidebar-submenu-item ${location.pathname === "/tada-manager" ? "active" : ""}`} onClick={handleNavClick}>
                    <FaUserCheck className="sidebar-icon-sub" /> Manager Approval
                  </Nav.Link>
                  <Nav.Link as={Link} to="/system-health" className={`sidebar-submenu-item ${location.pathname === "/system-health" ? "active" : ""}`} onClick={handleNavClick}>
                    <FaShieldAlt className="sidebar-icon-sub" /> System Health
                  </Nav.Link>
                </div>
              )}
            </div>
          )}

          {/* TADA Submenu */}
          {apiConfig.sidebarMenus.tada && (
            <div className="sidebar-submenu-wrapper">
              <div
                className={`sidebar-option1 sidebar-submenu-trigger ${isTadaRoute ? "active" : ""}`}
                onClick={() => isSidebarOpen ? toggleMenu("tada") : null}
                title={!isSidebarOpen ? "TADA" : undefined}
              >
                <FaDonate className="sidebar-icon" />
                {isSidebarOpen && (
                  <>
                    <span>TADA</span>
                    {isMenuOpen("tada") ? (
                      <FaChevronDown className="submenu-arrow open" />
                    ) : (
                      <FaChevronRight className="submenu-arrow" />
                    )}
                  </>
                )}
              </div>
              {isSidebarOpen && isMenuOpen("tada") && (
                <div className="sidebar-submenu open">
                  <Nav.Link as={Link} to="/tada-approval" className={`sidebar-submenu-item ${location.pathname === "/tada-approval" || location.pathname === "/tada-lifecycle" ? "active" : ""}`} onClick={handleNavClick}>
                    <FaCheckCircle className="sidebar-icon-sub" /> TADA Claims
                  </Nav.Link>
                  <Nav.Link as={Link} to="/tada-gl-codes" className={`sidebar-submenu-item ${location.pathname === "/tada-gl-codes" ? "active" : ""}`} onClick={handleNavClick}>
                    <FaCodeBranch className="sidebar-icon-sub" /> GL Code Mapping
                  </Nav.Link>
                </div>
              )}
            </div>
          )}

          {/* Finance Submenu */}
          {apiConfig.sidebarMenus.finance && (
            <div className="sidebar-submenu-wrapper">
              <div
                className={`sidebar-option1 sidebar-submenu-trigger ${isFinanceRoute ? "active" : ""}`}
                onClick={() => isSidebarOpen ? toggleMenu("finance") : null}
                title={!isSidebarOpen ? "Finance" : undefined}
              >
                <FaMoneyBillWave className="sidebar-icon" />
                {isSidebarOpen && (
                  <>
                    <span>Finance</span>
                    {isMenuOpen("finance") ? (
                      <FaChevronDown className="submenu-arrow open" />
                    ) : (
                      <FaChevronRight className="submenu-arrow" />
                    )}
                  </>
                )}
              </div>
              {isSidebarOpen && isMenuOpen("finance") && (
                <div className="sidebar-submenu open">
                  <Nav.Link as={Link} to="/categories" className={`sidebar-submenu-item ${location.pathname === "/categories" ? "active" : ""}`} onClick={handleNavClick}>
                    <FaTags className="sidebar-icon-sub" /> Categories
                  </Nav.Link>
                  <Nav.Link as={Link} to="/vendors" className={`sidebar-submenu-item ${location.pathname === "/vendors" ? "active" : ""}`} onClick={handleNavClick}>
                    <FaTruck className="sidebar-icon-sub" /> Vendors
                  </Nav.Link>
                  <Nav.Link as={Link} to="/expenses-production" className={`sidebar-submenu-item ${location.pathname === "/expenses-production" ? "active" : ""}`} onClick={handleNavClick}>
                    <FaFileInvoiceDollar className="sidebar-icon-sub" /> Production Expenses
                  </Nav.Link>
                  <Nav.Link as={Link} to="/pi-raised-intimations" className={`sidebar-submenu-item ${location.pathname === "/pi-raised-intimations" ? "active" : ""}`} onClick={handleNavClick}>
                    <FaFileInvoiceDollar className="sidebar-icon-sub" /> PI Raised Intimations
                  </Nav.Link>
                </div>
              )}
            </div>
          )}

          {/* Admin Submenu */}
          {apiConfig.sidebarMenus.admin && (
            <div className="sidebar-submenu-wrapper">
              <div
                className={`sidebar-option1 sidebar-submenu-trigger ${isAdminRoute ? "active" : ""}`}
                onClick={() => isSidebarOpen ? toggleMenu("admin") : null}
                title={!isSidebarOpen ? "Admin" : undefined}
              >
                <FaCogs className="sidebar-icon" />
                {isSidebarOpen && (
                  <>
                    <span>Admin</span>
                    {isMenuOpen("admin") ? (
                      <FaChevronDown className="submenu-arrow open" />
                    ) : (
                      <FaChevronRight className="submenu-arrow" />
                    )}
                  </>
                )}
              </div>
              {isSidebarOpen && isMenuOpen("admin") && (
                <div className="sidebar-submenu open">
                  <Nav.Link as={Link} to="/admin-employee-glcode" className={`sidebar-submenu-item ${location.pathname === "/admin-employee-glcode" ? "active" : ""}`} onClick={handleNavClick}>
                    <FaIdBadge className="sidebar-icon-sub" /> Employee GL Code Map
                  </Nav.Link>
                </div>
              )}
            </div>
          )}

          {/* Test Submenu */}
          {apiConfig.sidebarMenus.test && (
            <div className="sidebar-submenu-wrapper">
              <div
                className={`sidebar-option1 sidebar-submenu-trigger ${isTestRoute ? "active" : ""}`}
                onClick={() => isSidebarOpen ? toggleMenu("test") : null}
                title={!isSidebarOpen ? "Test" : undefined}
              >
                <FaFlask className="sidebar-icon" />
                {isSidebarOpen && (
                  <>
                    <span>Test</span>
                    {isMenuOpen("test") ? (
                      <FaChevronDown className="submenu-arrow open" />
                    ) : (
                      <FaChevronRight className="submenu-arrow" />
                    )}
                  </>
                )}
              </div>
              {isSidebarOpen && isMenuOpen("test") && (
                <div className="sidebar-submenu open">
                  <Nav.Link as={Link} to="/test-workbench" className={`sidebar-submenu-item ${location.pathname === "/test-workbench" ? "active" : ""}`} onClick={handleNavClick}>
                    <FaFlask className="sidebar-icon-sub" /> Test Workbench
                  </Nav.Link>
                  <Nav.Link as={Link} to="/test-expense" className={`sidebar-submenu-item ${location.pathname === "/test-expense" ? "active" : ""}`} onClick={handleNavClick}>
                    <FaFileInvoiceDollar className="sidebar-icon-sub" /> Test Expense
                  </Nav.Link>
                </div>
              )}
            </div>
          )}
        </Nav>

        <button className="buttonside" onClick={handleLogout}>
          <svg
            className="svgside"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth="1.5"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4.5 12h15m0 0l-6.75-6.75M19.5 12l-6.75 6.75"
            />
          </svg>
          {isSidebarOpen && <div className="textside">Logout</div>}
        </button>
      </Navbar>

      <LogoutModal
        isOpen={showLogoutModal}
        onClose={() => setShowLogoutModal(false)}
        onConfirm={confirmLogout}
      />
    </>
  );
};

export default Sidebar;
