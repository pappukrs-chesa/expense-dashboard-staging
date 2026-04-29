import React, { useContext, useState, useMemo } from "react";
import styled from "styled-components";
import { SidebarContext } from "../../shared/context/SidebarContext";
import { useAuth } from "../auth/AuthContext";
import Header from "../../shared/layout/Header/Header";
import Sidebar from "../../shared/layout/Sidebar/Sidebar";
import Footer from "../../shared/layout/Footer/Footer";
import { useNavigate } from "react-router-dom";
import { toast } from "../../shared/utils/toastUtils";

// ── Styled Components ─────────────────────────────────────────────────────────

const PageWrapper = styled.div`
  min-height: 100vh;
  padding: 84px 28px 28px;
  margin-left: ${({ $isPinned }) => ($isPinned ? "210px" : "48px")};
  width: ${({ $isPinned }) => ($isPinned ? "calc(100% - 210px)" : "calc(100% - 48px)")};
  transition: margin-left 0.25s cubic-bezier(0.4, 0, 0.2, 1), width 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  background: linear-gradient(180deg, #f0f2f8 0%, #f8f9fb 100%);
  display: flex;
  justify-content: center;

  @media (max-width: 992px) {
    margin-left: 0;
    width: 100%;
    padding: 80px 16px 16px;
  }
`;

const ProfileCard = styled.div`
  width: 100%;
  max-width: 560px;
  margin-top: 20px;
`;

const AvatarSection = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 36px 28px 28px;
  background: white;
  border: 1px solid #e8ecf1;
  border-radius: 16px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  margin-bottom: 16px;
`;

const Avatar = styled.div`
  width: 80px;
  height: 80px;
  border-radius: 20px;
  background: linear-gradient(135deg, #4f46e5, #7c3aed);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32px;
  font-weight: 800;
  margin-bottom: 16px;
  box-shadow: 0 4px 16px rgba(79, 70, 229, 0.3);
  letter-spacing: -1px;
`;

const UserName = styled.div`
  font-size: 20px;
  font-weight: 800;
  color: #0f172a;
  letter-spacing: -0.3px;
`;

const UserRole = styled.div`
  font-size: 13px;
  color: #64748b;
  margin-top: 4px;
`;

const OnlineBadge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: 12px;
  padding: 4px 12px;
  border-radius: 20px;
  background: #ecfdf5;
  color: #059669;
  font-size: 12px;
  font-weight: 600;

  &::before {
    content: "";
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #059669;
  }
`;

const InfoCard = styled.div`
  background: white;
  border: 1px solid #e8ecf1;
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  margin-bottom: 16px;
  overflow: hidden;
`;

const CardHeader = styled.div`
  padding: 14px 20px;
  border-bottom: 1px solid #f1f5f9;
  font-size: 13px;
  font-weight: 700;
  color: #0f172a;
  text-transform: uppercase;
  letter-spacing: 0.4px;
`;

const InfoRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 20px;
  border-bottom: 1px solid #f8fafc;
  transition: background 0.1s;

  &:last-child { border-bottom: none; }
  &:hover { background: #f8faff; }
`;

const InfoLabel = styled.span`
  font-size: 13px;
  color: #64748b;
  font-weight: 500;
`;

const InfoValue = styled.span`
  font-size: 13px;
  color: #0f172a;
  font-weight: 600;
  text-align: right;
  max-width: 60%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const CodeValue = styled.code`
  font-size: 12px;
  background: #f1f5f9;
  padding: 2px 8px;
  border-radius: 4px;
  color: #4f46e5;
  font-weight: 600;
`;

const SessionBar = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 3px 0;
`;

const SessionProgress = styled.div`
  flex: 1;
  height: 6px;
  background: #f1f5f9;
  border-radius: 3px;
  overflow: hidden;
`;

const SessionFill = styled.div`
  height: 100%;
  border-radius: 3px;
  background: ${({ $pct }) =>
    $pct > 75 ? "linear-gradient(90deg, #059669, #10b981)" :
    $pct > 40 ? "linear-gradient(90deg, #d97706, #f59e0b)" :
    "linear-gradient(90deg, #dc2626, #ef4444)"};
  width: ${({ $pct }) => Math.max(2, $pct)}%;
  transition: width 0.5s ease;
`;

const LogoutBtn = styled.button`
  width: 100%;
  padding: 12px;
  border: 1px solid #fecaca;
  border-radius: 10px;
  background: white;
  color: #dc2626;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  margin-top: 4px;

  &:hover {
    background: #fef2f2;
    border-color: #ef4444;
  }
`;

// ── Component ─────────────────────────────────────────────────────────────────

const Profile = () => {
  const { isPinned } = useContext(SidebarContext);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const sessionInfo = useMemo(() => {
    const expiry = localStorage.getItem("expiry");
    const token = localStorage.getItem("token");
    const userId = localStorage.getItem("userId");
    const employeeId = localStorage.getItem("employeeId");
    const rememberMe = localStorage.getItem("rememberMe") === "true";

    if (!expiry) return null;

    const expiryDate = new Date(expiry);
    const now = new Date();
    const remainingMs = expiryDate.getTime() - now.getTime();
    const totalMs = rememberMe ? 7 * 24 * 60 * 60 * 1000 : 12 * 60 * 60 * 1000;
    const elapsedMs = totalMs - remainingMs;
    const pct = Math.max(0, Math.min(100, (remainingMs / totalMs) * 100));

    const remainingHours = Math.floor(remainingMs / (1000 * 60 * 60));
    const remainingMins = Math.floor((remainingMs % (1000 * 60 * 60)) / (1000 * 60));

    return {
      expiry: expiryDate.toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }),
      remaining: remainingMs > 0 ? `${remainingHours}h ${remainingMins}m` : "Expired",
      pct: remainingMs > 0 ? pct : 0,
      rememberMe,
      token: token ? `${token.slice(0, 12)}...${token.slice(-8)}` : null,
      userId: userId ? (() => { try { const p = JSON.parse(userId); return typeof p === "object" ? (p.userId || p.id || null) : p; } catch { return userId; } })() : null,
      employeeId,
      isExpired: remainingMs <= 0,
    };
  }, []);

  const rawName = typeof user === "string" ? user
    : user?.name || user?.username || (typeof user?.userId === "string" ? user.userId : null) || "User";
  const displayName = typeof rawName === "object" ? JSON.stringify(rawName) : String(rawName);
  const initials = displayName.split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2) || "U";

  const handleLogout = () => {
    logout();
    toast.success("Logged out successfully!");
    navigate("/");
  };

  return (
    <>
      <Header />
      <Sidebar />
      <PageWrapper $isPinned={isPinned}>
        <ProfileCard>
          {/* Avatar + Name */}
          <AvatarSection>
            <Avatar>{initials}</Avatar>
            <UserName>{displayName}</UserName>
            <UserRole>Finance Team</UserRole>
            <OnlineBadge>Online</OnlineBadge>
          </AvatarSection>

          {/* Account Info */}
          <InfoCard>
            <CardHeader>Account</CardHeader>
            <InfoRow>
              <InfoLabel>Username</InfoLabel>
              <InfoValue>{displayName}</InfoValue>
            </InfoRow>
            {sessionInfo?.userId && (
              <InfoRow>
                <InfoLabel>User ID</InfoLabel>
                <InfoValue><CodeValue>{sessionInfo.userId}</CodeValue></InfoValue>
              </InfoRow>
            )}
            {sessionInfo?.employeeId && (
              <InfoRow>
                <InfoLabel>Employee ID</InfoLabel>
                <InfoValue><CodeValue>{sessionInfo.employeeId}</CodeValue></InfoValue>
              </InfoRow>
            )}
            {typeof user === "object" && user?.chesaInc != null && (
              <InfoRow>
                <InfoLabel>Chesa Inc</InfoLabel>
                <InfoValue>{typeof user.chesaInc === "object" ? JSON.stringify(user.chesaInc) : String(user.chesaInc)}</InfoValue>
              </InfoRow>
            )}
            {typeof user === "object" && user?.coordinator != null && (
              <InfoRow>
                <InfoLabel>Coordinator</InfoLabel>
                <InfoValue>{typeof user.coordinator === "object" ? JSON.stringify(user.coordinator) : String(user.coordinator)}</InfoValue>
              </InfoRow>
            )}
          </InfoCard>

          {/* Session Info */}
          {sessionInfo && (
            <InfoCard>
              <CardHeader>Session</CardHeader>
              <InfoRow>
                <InfoLabel>Status</InfoLabel>
                <InfoValue>
                  {sessionInfo.isExpired ? (
                    <span style={{ color: "#dc2626", fontWeight: 600 }}>Expired</span>
                  ) : (
                    <span style={{ color: "#059669", fontWeight: 600 }}>Active</span>
                  )}
                </InfoValue>
              </InfoRow>
              <InfoRow>
                <InfoLabel>Expires</InfoLabel>
                <InfoValue>{sessionInfo.expiry}</InfoValue>
              </InfoRow>
              <InfoRow>
                <InfoLabel>Remaining</InfoLabel>
                <InfoValue>
                  <SessionBar>
                    <span>{sessionInfo.remaining}</span>
                    <SessionProgress>
                      <SessionFill $pct={sessionInfo.pct} />
                    </SessionProgress>
                  </SessionBar>
                </InfoValue>
              </InfoRow>
              <InfoRow>
                <InfoLabel>Remember Me</InfoLabel>
                <InfoValue>{sessionInfo.rememberMe ? "Enabled (7 days)" : "Off (12 hours)"}</InfoValue>
              </InfoRow>
            </InfoCard>
          )}

          {/* Logout */}
          <LogoutBtn onClick={handleLogout}>
            Sign Out
          </LogoutBtn>
        </ProfileCard>
      </PageWrapper>
      <Footer />
    </>
  );
};

export default Profile;
