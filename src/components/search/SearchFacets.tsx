"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

interface FacetItem {
  value: string;
  label: string;
  count: number;
}

interface SearchFacetsProps {
  categories: FacetItem[];
  formats: FacetItem[];
  priceRange?: { min: number; max: number; median: number };
  selectedCategory: string;
  selectedFormat: string;
  minPrice: number | null;
  maxPrice: number | null;
  onCategoryChange: (category: string) => void;
  onFormatChange: (format: string) => void;
  onPriceChange: (min: number | null, max: number | null) => void;
  onClearAll: () => void;
  className?: string;
}

export function SearchFacets({
  categories,
  formats,
  priceRange,
  selectedCategory,
  selectedFormat,
  minPrice,
  maxPrice,
  onCategoryChange,
  onFormatChange,
  onPriceChange,
  onClearAll,
  className = "",
}: SearchFacetsProps) {
  const [expandedSections, setExpandedSections] = useState<
    Record<string, boolean>
  >({
    categories: true,
    formats: true,
    price: true,
  });

  const toggleSection = (section: string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const hasActiveFilters =
    selectedCategory || selectedFormat || minPrice || maxPrice;

  // Price range presets
  const pricePresets = priceRange
    ? [
        { label: "Under $10", min: 0, max: 10 },
        { label: "$10 - $25", min: 10, max: 25 },
        { label: "$25 - $50", min: 25, max: 50 },
        { label: "Over $50", min: 50, max: null },
      ]
    : [];

  return (
    <div className={`bg-white rounded-xl border border-gray-200 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <h3 className="font-heading font-bold text-[#070707]">Filters</h3>
        {hasActiveFilters && (
          <button
            onClick={onClearAll}
            className="text-sm text-[#CB0000] hover:underline"
          >
            Clear All
          </button>
        )}
      </div>

      {/* Categories */}
      {categories.length > 0 && (
        <div className="border-b border-gray-100">
          <button
            onClick={() => toggleSection("categories")}
            className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-gray-50"
          >
            <span className="font-medium text-[#070707]">Category</span>
            {expandedSections.categories ? (
              <ChevronUp className="w-4 h-4 text-gray-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-gray-400" />
            )}
          </button>
          {expandedSections.categories && (
            <div className="px-4 pb-3 space-y-2">
              <label className="flex items-center gap-2 cursor-pointer group">
                <input
                  type="radio"
                  name="category"
                  checked={!selectedCategory}
                  onChange={() => onCategoryChange("")}
                  className="w-4 h-4 text-[#CB0000] accent-[#CB0000]"
                />
                <span className="text-sm text-gray-700 group-hover:text-[#070707]">
                  All Categories
                </span>
              </label>
              {categories.map((cat) => (
                <label
                  key={cat.value}
                  className="flex items-center gap-2 cursor-pointer group"
                >
                  <input
                    type="radio"
                    name="category"
                    checked={selectedCategory === cat.value}
                    onChange={() => onCategoryChange(cat.value)}
                    className="w-4 h-4 text-[#CB0000] accent-[#CB0000]"
                  />
                  <span className="text-sm text-gray-700 group-hover:text-[#070707] flex-1">
                    {cat.label}
                  </span>
                  <span className="text-xs text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">
                    {cat.count}
                  </span>
                </label>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Formats */}
      {formats.length > 0 && (
        <div className="border-b border-gray-100">
          <button
            onClick={() => toggleSection("formats")}
            className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-gray-50"
          >
            <span className="font-medium text-[#070707]">Format</span>
            {expandedSections.formats ? (
              <ChevronUp className="w-4 h-4 text-gray-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-gray-400" />
            )}
          </button>
          {expandedSections.formats && (
            <div className="px-4 pb-3 space-y-2">
              <label className="flex items-center gap-2 cursor-pointer group">
                <input
                  type="radio"
                  name="format"
                  checked={!selectedFormat}
                  onChange={() => onFormatChange("")}
                  className="w-4 h-4 text-[#CB0000] accent-[#CB0000]"
                />
                <span className="text-sm text-gray-700 group-hover:text-[#070707]">
                  All Formats
                </span>
              </label>
              {formats.map((fmt) => (
                <label
                  key={fmt.value}
                  className="flex items-center gap-2 cursor-pointer group"
                >
                  <input
                    type="radio"
                    name="format"
                    checked={selectedFormat === fmt.value}
                    onChange={() => onFormatChange(fmt.value)}
                    className="w-4 h-4 text-[#CB0000] accent-[#CB0000]"
                  />
                  <span className="text-sm text-gray-700 group-hover:text-[#070707] flex-1">
                    {fmt.label}
                  </span>
                  <span className="text-xs text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">
                    {fmt.count}
                  </span>
                </label>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Price Range */}
      {pricePresets.length > 0 && (
        <div>
          <button
            onClick={() => toggleSection("price")}
            className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-gray-50"
          >
            <span className="font-medium text-[#070707]">Price</span>
            {expandedSections.price ? (
              <ChevronUp className="w-4 h-4 text-gray-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-gray-400" />
            )}
          </button>
          {expandedSections.price && (
            <div className="px-4 pb-3 space-y-2">
              <label className="flex items-center gap-2 cursor-pointer group">
                <input
                  type="radio"
                  name="price"
                  checked={!minPrice && !maxPrice}
                  onChange={() => onPriceChange(null, null)}
                  className="w-4 h-4 text-[#CB0000] accent-[#CB0000]"
                />
                <span className="text-sm text-gray-700 group-hover:text-[#070707]">
                  Any Price
                </span>
              </label>
              {pricePresets.map((preset, idx) => (
                <label
                  key={idx}
                  className="flex items-center gap-2 cursor-pointer group"
                >
                  <input
                    type="radio"
                    name="price"
                    checked={minPrice === preset.min && maxPrice === preset.max}
                    onChange={() => onPriceChange(preset.min, preset.max)}
                    className="w-4 h-4 text-[#CB0000] accent-[#CB0000]"
                  />
                  <span className="text-sm text-gray-700 group-hover:text-[#070707]">
                    {preset.label}
                  </span>
                </label>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
