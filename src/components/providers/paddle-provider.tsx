"use client";

import { useEffect, useState } from "react";

// Declare Paddle on window for TypeScript
declare global {
  interface Window {
    Paddle: {
      Environment: {
        set: (env: "sandbox" | "production") => void;
      };
      Initialize: (config: {
        token: string;
        eventCallback?: (event: PaddleEvent) => void;
      }) => void;
      Checkout: {
        open: (config: PaddleCheckoutConfig) => void;
      };
    };
  }
}

export interface PaddleEvent {
  name: string;
  type?: string;
  data?: {
    transaction_id?: string;
    status?: string;
    error?: {
      type: string;
      code: string;
      detail: string;
    };
    customer?: {
      email?: string;
    };
    items?: Array<{
      price_id: string;
      product: {
        name: string;
      };
    }>;
  };
}

export interface PaddleCheckoutConfig {
  items: Array<{ priceId: string; quantity?: number }>;
  customer?: {
    email?: string;
  };
  customData?: Record<string, string>;
  settings?: {
    successUrl?: string;
    displayMode?: "overlay" | "inline";
    theme?: "light" | "dark";
    locale?: string;
  };
}

interface PaddleProviderProps {
  children: React.ReactNode;
}

export function PaddleProvider({ children }: PaddleProviderProps) {
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const initPaddle = () => {
      if (typeof window !== "undefined" && window.Paddle && !isInitialized) {
        const clientToken = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN;
        const environment =
          (process.env.NEXT_PUBLIC_PADDLE_ENVIRONMENT as
            | "sandbox"
            | "production") || "sandbox";

        if (!clientToken) {
          console.warn(
            "Paddle: No client token configured. Payment processing disabled."
          );
          return;
        }

        console.log("=== Paddle Debug Info ===");
        console.log("Client Token:", clientToken.substring(0, 10) + "...");
        console.log("Environment:", environment);

        // Set environment (sandbox for testing, production for live)
        window.Paddle.Environment.set(environment);

        // Initialize with client token and comprehensive event callback
        window.Paddle.Initialize({
          token: clientToken,
          eventCallback: (event: PaddleEvent) => {
            console.log("=== Paddle Event ===");
            console.log("Event Name:", event.name);
            console.log("Event Data:", JSON.stringify(event.data, null, 2));

            // Handle all event types
            switch (event.name) {
              case "checkout.loaded":
                console.log("✓ Checkout loaded successfully");
                break;
              case "checkout.completed":
                console.log(
                  "✓ Checkout completed:",
                  event.data?.transaction_id
                );
                break;
              case "checkout.closed":
                console.log("Checkout closed by user");
                break;
              case "checkout.error":
                console.error("✗ Checkout error:", event.data?.error);
                alert(
                  `Paddle Error: ${
                    event.data?.error?.detail || "Unknown error"
                  }`
                );
                break;
              case "checkout.warning":
                console.warn("Checkout warning:", event.data);
                break;
              default:
                console.log("Other event:", event.name);
            }
          },
        });

        setIsInitialized(true);
        console.log(`✓ Paddle initialized in ${environment} mode`);
      }
    };

    // Try to initialize immediately
    initPaddle();

    // Also set up an interval to retry if script hasn't loaded yet
    const interval = setInterval(() => {
      if (window.Paddle && !isInitialized) {
        initPaddle();
        clearInterval(interval);
      }
    }, 100);

    // Cleanup
    return () => clearInterval(interval);
  }, [isInitialized]);

  return <>{children}</>;
}

// Hook to access Paddle checkout
export function usePaddle() {
  const openCheckout = (config: PaddleCheckoutConfig) => {
    if (typeof window !== "undefined" && window.Paddle) {
      console.log("=== Opening Paddle Checkout ===");
      console.log("Items:", JSON.stringify(config.items, null, 2));
      console.log("Customer:", config.customer?.email);
      console.log("Settings:", JSON.stringify(config.settings, null, 2));

      try {
        window.Paddle.Checkout.open(config);
      } catch (error) {
        console.error("Error opening Paddle checkout:", error);
      }
    } else {
      console.error("Paddle not initialized - window.Paddle is undefined");
    }
  };

  return { openCheckout };
}
