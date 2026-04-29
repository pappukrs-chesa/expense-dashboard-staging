import React, { useState, useContext, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import styled from "styled-components";
import { SidebarContext } from "../../shared/context/SidebarContext";
import Header from "../../shared/layout/Header/Header";
import Sidebar from "../../shared/layout/Sidebar/Sidebar";
import TadaStatus from "./TadaStatus";
import TadaLifecycle from "./TadaLifecycle";

const PageWrapper = styled.div`
  min-height: 100vh;
  margin-left: ${({ $isPinned }) => ($isPinned ? "210px" : "48px")};
  width: ${({ $isPinned }) => ($isPinned ? "calc(100% - 210px)" : "calc(100% - 48px)")};
  transition: margin-left 0.25s cubic-bezier(0.4, 0, 0.2, 1), width 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  background: linear-gradient(180deg, #f0f2f8 0%, #f8f9fb 100%);
  padding: 84px 28px 28px;

  @media (max-width: 992px) {
    margin-left: 0;
    width: 100%;
    padding: 80px 16px 16px;
  }
`;

const TabBar = styled.div`
  display: inline-flex;
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid #e2e8f0;
  background: #f1f5f9;
  padding: 3px;
  margin-bottom: 16px;
`;

const Tab = styled.button`
  padding: 8px 22px;
  font-size: 13px;
  font-weight: 600;
  color: ${({ $active }) => ($active ? "#0f172a" : "#64748b")};
  background: ${({ $active }) => ($active ? "white" : "transparent")};
  border: none;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
  box-shadow: ${({ $active }) => ($active ? "0 1px 3px rgba(0,0,0,0.1)" : "none")};
  white-space: nowrap;

  &:hover {
    color: #0f172a;
    background: ${({ $active }) => ($active ? "white" : "#f8fafc")};
  }
`;

const TadaPage = () => {
  const { isPinned } = useContext(SidebarContext);
  const location = useLocation();
  const navigate = useNavigate();

  const getTab = (path) => path.startsWith("/tada-lifecycle") ? "lifecycle" : "approval";
  const [activeTab, setActiveTab] = useState(getTab(location.pathname));

  // Sync tab when URL changes (sidebar click, browser back/forward)
  useEffect(() => {
    setActiveTab(getTab(location.pathname));
  }, [location.pathname]);

  const switchTab = (tab) => {
    setActiveTab(tab);
    if (tab === "approval") navigate("/tada-approval", { replace: true });
    else navigate("/tada-lifecycle", { replace: true });
  };

  return (
    <>
      <Header />
      <Sidebar />
      <PageWrapper $isPinned={isPinned}>
        <TabBar>
          <Tab $active={activeTab === "approval"} onClick={() => switchTab("approval")}>
            TADA Approval
          </Tab>
          <Tab $active={activeTab === "lifecycle"} onClick={() => switchTab("lifecycle")}>
            TADA Lifecycle
          </Tab>
        </TabBar>

        {activeTab === "approval" ? <TadaStatus embedded /> : <TadaLifecycle embedded />}
      </PageWrapper>
    </>
  );
};

export default TadaPage;
