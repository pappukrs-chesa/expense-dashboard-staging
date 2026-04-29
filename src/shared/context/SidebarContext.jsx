// Jira-style sidebar: Pinned (always open) vs Unpinned (collapsed icon-only, hover flyout)
import React, { createContext, useState, useCallback } from "react";

export const SidebarContext = createContext();

export const SidebarProvider = ({ children }) => {
  // isPinned: true = sidebar always expanded, false = collapsed with hover flyout
  const [isPinned, setIsPinned] = useState(() => {
    const saved = localStorage.getItem("sidebarPinned");
    return saved === null ? true : saved === "true";
  });

  // isHoverOpen: true = flyout is showing (hover state, only when unpinned)
  const [isHoverOpen, setIsHoverOpen] = useState(false);

  // Effective state: sidebar is visually expanded if pinned OR hover-open
  const isSidebarOpen = isPinned || isHoverOpen;

  const togglePin = useCallback(() => {
    setIsPinned((prev) => {
      const next = !prev;
      localStorage.setItem("sidebarPinned", String(next));
      if (next) setIsHoverOpen(false);
      return next;
    });
  }, []);

  // Called on nav item click — only collapse if unpinned
  const closeSidebar = useCallback(() => {
    if (!isPinned) {
      setIsHoverOpen(false);
    }
  }, [isPinned]);

  // Hover handlers (only effective when unpinned)
  const handleMouseEnter = useCallback(() => {
    if (!isPinned) setIsHoverOpen(true);
  }, [isPinned]);

  const handleMouseLeave = useCallback(() => {
    if (!isPinned) setIsHoverOpen(false);
  }, [isPinned]);

  // Backward compat
  const toggleSidebar = togglePin;

  return (
    <SidebarContext.Provider
      value={{
        isSidebarOpen,
        isPinned,
        isHoverOpen,
        toggleSidebar,
        togglePin,
        closeSidebar,
        handleMouseEnter,
        handleMouseLeave,
      }}
    >
      {children}
    </SidebarContext.Provider>
  );
};
