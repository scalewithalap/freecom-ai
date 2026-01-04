"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";

// Context for credit balance
interface CreditContextType {
  balance: {
    totalAvailable: number;
    subscriptionCredits: number;
    subscriptionRemaining: number;
    topupCredits: number;
    currentTier: string;
    daysRemaining: number | null;
  } | null;
  refreshBalance: () => Promise<void>;
  isLoading: boolean;
}

const CreditContext = createContext<CreditContextType>({
  balance: null,
  refreshBalance: async () => {},
  isLoading: true,
});

export const useCreditBalance = () => useContext(CreditContext);

interface CreditProviderProps {
  children: ReactNode;
}

export function CreditProvider({ children }: CreditProviderProps) {
  const [balance, setBalance] = useState<CreditContextType["balance"]>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchBalance = async () => {
    try {
      const response = await fetch("/api/credits/balance");
      if (response.ok) {
        const data = await response.json();
        setBalance(data.balance);
      }
    } catch (error) {
      console.error("Error fetching balance:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBalance();
  }, []);

  return (
    <CreditContext.Provider
      value={{ balance, refreshBalance: fetchBalance, isLoading }}
    >
      {children}
    </CreditContext.Provider>
  );
}
