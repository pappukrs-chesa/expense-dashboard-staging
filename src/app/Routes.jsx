import React from "react";
import { Route, Routes, Navigate } from "react-router-dom";
import { useAuth } from "../features/auth/AuthContext";
import Login from "../features/auth/Login";
import Home from "../features/home/Home";
import TadaPage from "../features/tada/TadaPage";
import TadaDetailView from "../features/tada/TadaDetailView";
import TechnicianGlCodes from "../features/tada/TechnicianGlCodes";
import TadaManagerApproval from "../features/tada/TadaManagerApproval";
import VisitConflicts from "../features/tada/VisitConflicts";
import PendingClosures from "../features/tada/PendingClosures";
import ExpenseProd from "../features/expenses/ExpensesProduction";
import Vendors from "../features/vendors/Vendors";
import Categories from "../features/categories/Categories";
import TestExpense from "../features/test-expense/TestExpense";
import EmployeeGlCodeMap from "../features/employee-glcode-map/EmployeeGlCodeMap";
import SystemHealth from "../features/system-health/SystemHealth";
import TestWorkbench from "../features/test-workbench/TestWorkbench";
import { apiConfig } from "../config/apiConfig";
import PIRaisedIntimations from "../features/pi-intimations/PIRaisedIntimations";
import GlobalExpenses from "../features/global-expenses/GlobalExpenses";
import Profile from "../features/profile/Profile";

const AppRoutes = () => {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/" element={<Login />} />

      {/* No auth required */}
      <Route path="/pi-raised-intimations" element={<PIRaisedIntimations />} />

      {user ? (
        <>
          <Route path="/home" element={<Home />} />
          <Route path="/tada-approval" element={<TadaPage />} />
          <Route path="/tada-approval/:id" element={<TadaDetailView />} />
          <Route path="/tada-lifecycle" element={<TadaPage />} />
          <Route path="/tada-lifecycle/:id" element={<TadaDetailView />} />
          <Route path="/tada-gl-codes" element={<TechnicianGlCodes />} />
          <Route path="/tada-manager" element={<TadaManagerApproval />} />
          <Route path="/tada-conflicts" element={<VisitConflicts />} />
          <Route path="/pending-closures" element={<PendingClosures />} />
          <Route path="/expenses-production" element={<ExpenseProd />} />
          <Route path="/global-expenses" element={<GlobalExpenses />} />
          <Route path="/categories" element={<Categories />} />
          <Route path="/vendors" element={<Vendors />} />
          <Route path="/admin-employee-glcode" element={<EmployeeGlCodeMap />} />
          <Route path="/system-health" element={<SystemHealth />} />
          <Route path="/profile" element={<Profile />} />
          {apiConfig.sidebarMenus.test && (
            <>
              <Route path="/test-workbench" element={<TestWorkbench />} />
              <Route path="/test-expense" element={<TestExpense />} />
            </>
          )}
        </>
      ) : (
        <Route path="*" element={<Navigate to="/" />} />
      )}
    </Routes>
  );
};

export default AppRoutes;
