"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";

interface TopBarContextType {
  isTopBarVisible: boolean;
  dismissTopBar: () => void;
  resetTopBar: () => void;
}

const TopBarContext = createContext<TopBarContextType | undefined>(undefined);

const TOPBAR_DISMISSED_KEY = "zh_topbar_dismissed";

export function TopBarProvider({ children }: { children: ReactNode }) {
  const [isTopBarVisible, setIsTopBarVisible] = useState(true);

  // Check localStorage on mount
  useEffect(() => {
    const isDismissed = localStorage.getItem(TOPBAR_DISMISSED_KEY) === "true";
    setIsTopBarVisible(!isDismissed);
  }, []);

  const dismissTopBar = () => {
    setIsTopBarVisible(false);
    localStorage.setItem(TOPBAR_DISMISSED_KEY, "true");
  };

  const resetTopBar = () => {
    setIsTopBarVisible(true);
    localStorage.removeItem(TOPBAR_DISMISSED_KEY);
  };

  return (
    <TopBarContext.Provider
      value={{ isTopBarVisible, dismissTopBar, resetTopBar }}
    >
      {children}
    </TopBarContext.Provider>
  );
}

export function useTopBar() {
  const context = useContext(TopBarContext);
  if (context === undefined) {
    // Return default values if used outside provider
    return {
      isTopBarVisible: true,
      dismissTopBar: () => {},
      resetTopBar: () => {},
    };
  }
  return context;
}
