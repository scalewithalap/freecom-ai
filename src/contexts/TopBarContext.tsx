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

export function TopBarProvider({ children }: { children: ReactNode }) {
  const [isTopBarVisible, setIsTopBarVisible] = useState(true);

  // Default to true, no persistence
  useEffect(() => {
    setIsTopBarVisible(true);
  }, []);

  const dismissTopBar = () => {
    setIsTopBarVisible(false);
  };

  const resetTopBar = () => {
    setIsTopBarVisible(true);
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
