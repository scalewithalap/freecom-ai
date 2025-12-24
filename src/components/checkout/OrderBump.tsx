"use client";

import { useState } from "react";
import Image from "next/image";
import { Check, Zap, Gift } from "lucide-react";
import { cn } from "@/lib/utils";

interface OrderBumpItem {
  id: string;
  product_id: string;
  product_name: string;
  product_image: string;
  original_price: number;
  bump_price: number;
  discount_percent: number;
  headline: string;
  description: string;
}

interface OrderBumpProps {
  bump: OrderBumpItem;
  isSelected: boolean;
  onToggle: (bump: OrderBumpItem) => void;
}

export function OrderBump({ bump, isSelected, onToggle }: OrderBumpProps) {
  return (
    <div
      className={cn(
        "relative border-2 rounded-xl p-4 transition-all cursor-pointer",
        isSelected
          ? "border-[#CB0000] bg-red-50/30"
          : "border-dashed border-gray-300 hover:border-[#CB0000]/50"
      )}
      onClick={() => onToggle(bump)}
    >
      {/* Badge */}
      <div className="absolute -top-3 left-4 px-3 py-1 bg-linear-to-r from-[#CB0000] to-[#FF4444] text-white text-xs font-bold rounded-full flex items-center gap-1">
        <Gift className="w-3 h-3" />
        ONE-TIME OFFER
      </div>

      <div className="flex items-start gap-4 mt-2">
        {/* Checkbox */}
        <div
          className={cn(
            "w-6 h-6 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors",
            isSelected
              ? "bg-[#CB0000] border-[#CB0000]"
              : "border-gray-300 bg-white"
          )}
        >
          {isSelected && <Check className="w-4 h-4 text-white" />}
        </div>

        {/* Image */}
        <div className="relative w-16 h-16 rounded-lg overflow-hidden shrink-0 bg-gray-100">
          <Image
            src={bump.product_image}
            alt={bump.product_name}
            fill
            className="object-cover"
          />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <h4 className="font-bold text-[#070707] text-sm leading-tight mb-1">
            {bump.headline}
          </h4>
          <p className="text-xs text-gray-600 mb-2 line-clamp-2">
            {bump.description}
          </p>
          <div className="flex items-center gap-2">
            <span className="text-lg font-bold text-[#CB0000]">
              ${bump.bump_price.toFixed(2)}
            </span>
            <span className="text-sm text-gray-400 line-through">
              ${bump.original_price.toFixed(2)}
            </span>
            <span className="text-xs font-bold text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
              Save {bump.discount_percent}%
            </span>
          </div>
        </div>
      </div>

      {/* Bottom indicator */}
      <div className="mt-3 pt-3 border-t border-gray-200 flex items-center justify-center gap-2 text-sm">
        <Zap className="w-4 h-4 text-[#F5A623]" />
        <span className="text-gray-600">
          {isSelected ? (
            <span className="text-[#CB0000] font-medium">
              Added to your order!
            </span>
          ) : (
            "Check the box to add this to your order"
          )}
        </span>
      </div>
    </div>
  );
}

// Container for multiple order bumps
interface OrderBumpsContainerProps {
  bumps: OrderBumpItem[];
  selectedBumps: Set<string>;
  onToggle: (bump: OrderBumpItem) => void;
}

export function OrderBumpsContainer({
  bumps,
  selectedBumps,
  onToggle,
}: OrderBumpsContainerProps) {
  if (bumps.length === 0) return null;

  return (
    <div className="space-y-4">
      <h3 className="font-bold text-[#070707] flex items-center gap-2">
        <Gift className="w-5 h-5 text-[#CB0000]" />
        Special Offers Just For You
      </h3>
      {bumps.map((bump) => (
        <OrderBump
          key={bump.id}
          bump={bump}
          isSelected={selectedBumps.has(bump.id)}
          onToggle={onToggle}
        />
      ))}
    </div>
  );
}
