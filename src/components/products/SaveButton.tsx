"use client";

import { useState, useEffect } from "react";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { useUser } from "@clerk/nextjs";
import { useWishlistStore } from "@/lib/store/wishlist-store";
import { cn } from "@/lib/utils";

interface SaveButtonProps {
  productId: string;
  className?: string;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
}

export function SaveButton({
  productId,
  className,
  size = "md",
  showLabel = false,
}: SaveButtonProps) {
  const { isSignedIn } = useUser();
  const { isSaved, toggleItem, syncWithServer } = useWishlistStore();
  const [hasMounted, setHasMounted] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);

  const saved = isSaved(productId);

  // Handle hydration - separate from sync to avoid cascading renders
  useEffect(() => {
    setHasMounted(true);
  }, []);

  // Sync with server when user signs in
  useEffect(() => {
    if (isSignedIn && hasMounted) {
      syncWithServer();
    }
  }, [isSignedIn, hasMounted, syncWithServer]);

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const wasSaved = saved;
    setIsAnimating(true);
    toggleItem(productId);

    // Show toast notification
    if (wasSaved) {
      toast.info("Removed from wishlist");
    } else {
      toast.success("Saved to wishlist!", {
        description: "View your saved items in your account.",
      });
    }

    setTimeout(() => setIsAnimating(false), 300);
  };

  const sizeClasses = {
    sm: "w-7 h-7",
    md: "w-9 h-9",
    lg: "w-11 h-11",
  };

  const iconSizes = {
    sm: "w-4 h-4",
    md: "w-5 h-5",
    lg: "w-6 h-6",
  };

  // Prevent hydration mismatch
  if (!hasMounted) {
    return (
      <button
        className={cn(
          "flex items-center justify-center rounded-full bg-white/90 backdrop-blur-sm shadow-md transition-all duration-200 hover:scale-110",
          sizeClasses[size],
          className
        )}
        aria-label="Save for later"
      >
        <Heart className={cn(iconSizes[size], "text-gray-400")} />
      </button>
    );
  }

  return (
    <button
      onClick={handleClick}
      className={cn(
        "flex items-center justify-center rounded-full bg-white/90 backdrop-blur-sm shadow-md transition-all duration-200 hover:scale-110",
        sizeClasses[size],
        isAnimating && "scale-125",
        className
      )}
      aria-label={saved ? "Remove from saved" : "Save for later"}
      title={saved ? "Remove from saved" : "Save for later"}
    >
      <Heart
        className={cn(
          iconSizes[size],
          "transition-all duration-200",
          saved
            ? "text-zh-primary fill-(--zh-primary)"
            : "text-gray-400 hover:text-zh-primary",
          isAnimating && "scale-110"
        )}
      />
      {showLabel && (
        <span className="ml-2 text-sm font-medium">
          {saved ? "Saved" : "Save"}
        </span>
      )}
    </button>
  );
}
