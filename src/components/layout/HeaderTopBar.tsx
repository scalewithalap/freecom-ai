"use client";

import { X } from "lucide-react";
import { useTopBar } from "@/contexts/TopBarContext";

export function HeaderTopBar() {
  const { isTopBarVisible, dismissTopBar } = useTopBar();

  if (!isTopBarVisible) return null;

  return (
    <div className="w-full dark-gradient-background text-white">
      <div className="mx-auto px-4 py-3 flex items-center justify-between sm:justify-center relative">
        <div className="max-w-[1440px] text-md font-semibold text-white">
          <p>
            <span>🔥 Special Launch Offer: Get </span>
            <span className="font-bold text-[#ffe601]">50% OFF</span>
            <span> on all Annual Plans.</span>
            <span className="ml-1 underline underline-offset-4 cursor-pointer hover:text-[#ffe601] transition-colors">
              Claim Now →
            </span>
          </p>
        </div>

        <button
          onClick={dismissTopBar}
          className="sm:absolute sm:right-4 p-1 mr-5 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
          aria-label="Dismiss Topbar"
        >
          <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        </button>
      </div>
    </div>
  );
}
