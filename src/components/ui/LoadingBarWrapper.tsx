"use client";

import { Suspense } from "react";
import { LoadingBar } from "./LoadingBar";

// Wrapper component to handle Suspense boundary for LoadingBar
// LoadingBar uses useSearchParams which requires Suspense
export function LoadingBarWrapper() {
  return (
    <Suspense fallback={null}>
      <LoadingBar />
    </Suspense>
  );
}
