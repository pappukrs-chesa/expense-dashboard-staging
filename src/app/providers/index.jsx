import React from "react";
import { BrowserRouter as Router } from "react-router-dom";
import { ThemeProvider } from "../../shared/context/ThemeContext";
import { SearchProvider } from "../../shared/context/SearchContext";
import { AuthProvider } from "../../features/auth/AuthContext";
import { SidebarProvider } from "../../shared/context/SidebarContext";

const AppProviders = ({ children }) => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SidebarProvider>
          <Router>
            <SearchProvider>{children}</SearchProvider>
          </Router>
        </SidebarProvider>
      </AuthProvider>
    </ThemeProvider>
  );
};

export default AppProviders;
