"use client";

import { createContext, useContext, ReactNode } from "react";
import { CurrencyConfig, defaultCurrency } from "@/lib/currency";

const CurrencyContext = createContext<CurrencyConfig>(defaultCurrency);

export function CurrencyProvider({
  children,
  currency,
}: {
  children: ReactNode;
  currency: CurrencyConfig;
}) {
  return (
    <CurrencyContext.Provider value={currency}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  return useContext(CurrencyContext);
}
