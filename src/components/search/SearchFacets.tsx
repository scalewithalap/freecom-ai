"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "motion/react";
import {
  ChevronDown,
  ChevronUp,
  Star,
  Calendar,
  DollarSign,
  Tag,
  RotateCcw,
} from "lucide-react";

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

  // New props for advanced facets
  selectedRating?: number | null;
  selectedReleasePeriod?: string;

  onCategoryChange: (category: string) => void;
  onFormatChange: (format: string) => void;
  onPriceChange: (min: number | null, max: number | null) => void;
  onRatingChange?: (rating: number | null) => void;
  onReleasePeriodChange?: (period: string) => void;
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
  selectedRating = null,
  selectedReleasePeriod = "",
  onCategoryChange,
  onFormatChange,
  onPriceChange,
  onRatingChange,
  onReleasePeriodChange,
  onClearAll,
  className = "",
}: SearchFacetsProps) {
  const [expandedSections, setExpandedSections] = useState<
    Record<string, boolean>
  >({
    categories: true,
    formats: true,
    price: true,
    ratings: true,
    release: true,
  });

  // Local slider state for smooth UX
  const [sliderMin, setSliderMin] = useState(minPrice ?? priceRange?.min ?? 0);
  const [sliderMax, setSliderMax] = useState(
    maxPrice ?? priceRange?.max ?? 100
  );
  const [isDragging, setIsDragging] = useState(false);

  // Sync slider with props
  useEffect(() => {
    if (!isDragging) {
      setSliderMin(minPrice ?? priceRange?.min ?? 0);
      setSliderMax(maxPrice ?? priceRange?.max ?? 100);
    }
  }, [minPrice, maxPrice, priceRange, isDragging]);

  const toggleSection = (section: string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const hasActiveFilters =
    selectedCategory ||
    selectedFormat ||
    minPrice ||
    maxPrice ||
    selectedRating ||
    selectedReleasePeriod;

  // Debounced price change
  const debouncedPriceChange = useCallback(() => {
    const min = sliderMin === (priceRange?.min ?? 0) ? null : sliderMin;
    const max = sliderMax === (priceRange?.max ?? 100) ? null : sliderMax;
    onPriceChange(min, max);
  }, [sliderMin, sliderMax, priceRange, onPriceChange]);

  // Release period options
  const releasePeriods = [
    { value: "", label: "Any Time" },
    { value: "7d", label: "Last 7 Days" },
    { value: "30d", label: "Last 30 Days" },
    { value: "90d", label: "Last 3 Months" },
    { value: "1y", label: "Last Year" },
  ];

  // Rating options
  const ratingOptions = [5, 4, 3, 2, 1];

  const priceMin = priceRange?.min ?? 0;
  const priceMax = priceRange?.max ?? 100;

  return (
    <div
      className={`bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-200/60 shadow-lg overflow-hidden ${className}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-linear-to-r from-gray-50/50 to-white">
        <h3 className="font-heading font-bold text-[#070707] flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-linear-to-br from-[#CB0000]/10 to-[#6900FF]/10 flex items-center justify-center">
            <Tag className="w-4 h-4 text-[#CB0000]" />
          </div>
          Filters
        </h3>
        {hasActiveFilters && (
          <button
            onClick={onClearAll}
            className="flex items-center gap-1.5 text-sm text-[#CB0000] hover:text-[#6900FF] transition-colors font-medium"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset All
          </button>
        )}
      </div>

      {/* Price Range Slider */}
      {priceRange && (
        <div className="border-b border-gray-100">
          <button
            onClick={() => toggleSection("price")}
            className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-gray-50/50 transition-colors"
          >
            <span className="font-medium text-[#070707] flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-green-600" />
              Price Range
            </span>
            {expandedSections.price ? (
              <ChevronUp className="w-4 h-4 text-gray-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-gray-400" />
            )}
          </button>
          {expandedSections.price && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="px-5 pb-5"
            >
              {/* Dual Range Slider */}
              <div className="relative h-12 flex items-center">
                <div className="absolute w-full h-2 bg-gray-200 rounded-full" />
                <div
                  className="absolute h-2 bg-linear-to-r from-[#CB0000] to-[#6900FF] rounded-full"
                  style={{
                    left: `${((sliderMin - priceMin) / (priceMax - priceMin)) * 100}%`,
                    right: `${100 - ((sliderMax - priceMin) / (priceMax - priceMin)) * 100}%`,
                  }}
                />
                {/* Min Thumb */}
                <input
                  type="range"
                  min={priceMin}
                  max={priceMax}
                  value={sliderMin}
                  onChange={(e) => {
                    const val = Math.min(Number(e.target.value), sliderMax - 1);
                    setSliderMin(val);
                  }}
                  onMouseDown={() => setIsDragging(true)}
                  onMouseUp={() => {
                    setIsDragging(false);
                    debouncedPriceChange();
                  }}
                  onTouchStart={() => setIsDragging(true)}
                  onTouchEnd={() => {
                    setIsDragging(false);
                    debouncedPriceChange();
                  }}
                  className="absolute w-full h-2 appearance-none bg-transparent pointer-events-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-[#CB0000] [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:cursor-grab [&::-webkit-slider-thumb]:active:cursor-grabbing [&::-webkit-slider-thumb]:hover:scale-110 [&::-webkit-slider-thumb]:transition-transform"
                />
                {/* Max Thumb */}
                <input
                  type="range"
                  min={priceMin}
                  max={priceMax}
                  value={sliderMax}
                  onChange={(e) => {
                    const val = Math.max(Number(e.target.value), sliderMin + 1);
                    setSliderMax(val);
                  }}
                  onMouseDown={() => setIsDragging(true)}
                  onMouseUp={() => {
                    setIsDragging(false);
                    debouncedPriceChange();
                  }}
                  onTouchStart={() => setIsDragging(true)}
                  onTouchEnd={() => {
                    setIsDragging(false);
                    debouncedPriceChange();
                  }}
                  className="absolute w-full h-2 appearance-none bg-transparent pointer-events-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-[#6900FF] [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:cursor-grab [&::-webkit-slider-thumb]:active:cursor-grabbing [&::-webkit-slider-thumb]:hover:scale-110 [&::-webkit-slider-thumb]:transition-transform"
                />
              </div>
              {/* Price Labels */}
              <div className="flex items-center justify-between mt-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-gray-500">Min:</span>
                  <span className="text-sm font-bold text-[#CB0000] bg-red-50 px-2 py-0.5 rounded">
                    ${sliderMin}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-gray-500">Max:</span>
                  <span className="text-sm font-bold text-[#6900FF] bg-purple-50 px-2 py-0.5 rounded">
                    ${sliderMax}
                  </span>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      )}

      {/* Ratings Filter */}
      {onRatingChange && (
        <div className="border-b border-gray-100">
          <button
            onClick={() => toggleSection("ratings")}
            className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-gray-50/50 transition-colors"
          >
            <span className="font-medium text-[#070707] flex items-center gap-2">
              <Star className="w-4 h-4 text-yellow-500" />
              Customer Rating
            </span>
            {expandedSections.ratings ? (
              <ChevronUp className="w-4 h-4 text-gray-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-gray-400" />
            )}
          </button>
          {expandedSections.ratings && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              className="px-5 pb-4 space-y-2"
            >
              <button
                onClick={() => onRatingChange(null)}
                className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg transition-all ${
                  !selectedRating
                    ? "bg-linear-to-r from-[#CB0000]/10 to-[#6900FF]/10 border border-[#CB0000]/30"
                    : "hover:bg-gray-50 border border-transparent"
                }`}
              >
                <span className="text-sm text-gray-700">Any Rating</span>
              </button>
              {ratingOptions.map((rating) => (
                <button
                  key={rating}
                  onClick={() => onRatingChange(rating)}
                  className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg transition-all ${
                    selectedRating === rating
                      ? "bg-linear-to-r from-[#CB0000]/10 to-[#6900FF]/10 border border-[#CB0000]/30"
                      : "hover:bg-gray-50 border border-transparent"
                  }`}
                >
                  <div className="flex items-center gap-0.5">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${
                          i < rating
                            ? "text-yellow-400 fill-yellow-400"
                            : "text-gray-200"
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-sm text-gray-700">& Up</span>
                </button>
              ))}
            </motion.div>
          )}
        </div>
      )}

      {/* Release Date Filter */}
      {onReleasePeriodChange && (
        <div className="border-b border-gray-100">
          <button
            onClick={() => toggleSection("release")}
            className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-gray-50/50 transition-colors"
          >
            <span className="font-medium text-[#070707] flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-500" />
              Release Date
            </span>
            {expandedSections.release ? (
              <ChevronUp className="w-4 h-4 text-gray-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-gray-400" />
            )}
          </button>
          {expandedSections.release && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              className="px-5 pb-4 space-y-2"
            >
              {releasePeriods.map((period) => (
                <button
                  key={period.value}
                  onClick={() => onReleasePeriodChange(period.value)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-all ${
                    selectedReleasePeriod === period.value
                      ? "bg-linear-to-r from-[#CB0000]/10 to-[#6900FF]/10 border border-[#CB0000]/30 font-medium"
                      : "hover:bg-gray-50 text-gray-700 border border-transparent"
                  }`}
                >
                  {period.label}
                </button>
              ))}
            </motion.div>
          )}
        </div>
      )}

      {/* Categories as Tags */}
      {categories.length > 0 && (
        <div className="border-b border-gray-100">
          <button
            onClick={() => toggleSection("categories")}
            className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-gray-50/50 transition-colors"
          >
            <span className="font-medium text-[#070707]">Category</span>
            {expandedSections.categories ? (
              <ChevronUp className="w-4 h-4 text-gray-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-gray-400" />
            )}
          </button>
          {expandedSections.categories && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              className="px-5 pb-4"
            >
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => onCategoryChange("")}
                  className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                    !selectedCategory
                      ? "bg-linear-to-r from-[#CB0000] to-[#6900FF] text-white shadow-md"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  All
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.value}
                    onClick={() => onCategoryChange(cat.value)}
                    className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all flex items-center gap-1.5 ${
                      selectedCategory === cat.value
                        ? "bg-linear-to-r from-[#CB0000] to-[#6900FF] text-white shadow-md"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    {cat.label}
                    <span
                      className={`text-xs px-1.5 py-0.5 rounded-full ${
                        selectedCategory === cat.value
                          ? "bg-white/20 text-white"
                          : "bg-gray-200 text-gray-500"
                      }`}
                    >
                      {cat.count}
                    </span>
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </div>
      )}

      {/* Formats */}
      {formats.length > 0 && (
        <div>
          <button
            onClick={() => toggleSection("formats")}
            className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-gray-50/50 transition-colors"
          >
            <span className="font-medium text-[#070707]">Format</span>
            {expandedSections.formats ? (
              <ChevronUp className="w-4 h-4 text-gray-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-gray-400" />
            )}
          </button>
          {expandedSections.formats && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              className="px-5 pb-4 space-y-2"
            >
              <label className="flex items-center gap-3 cursor-pointer group p-2 rounded-lg hover:bg-gray-50 transition-colors">
                <div
                  className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${
                    !selectedFormat
                      ? "bg-[#CB0000] border-[#CB0000]"
                      : "border-gray-300 group-hover:border-gray-400"
                  }`}
                >
                  {!selectedFormat && (
                    <svg
                      className="w-3 h-3 text-white"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={3}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  )}
                </div>
                <span className="text-sm text-gray-700 group-hover:text-[#070707]">
                  All Formats
                </span>
              </label>
              {formats.map((fmt) => (
                <label
                  key={fmt.value}
                  className="flex items-center gap-3 cursor-pointer group p-2 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div
                    className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${
                      selectedFormat === fmt.value
                        ? "bg-[#CB0000] border-[#CB0000]"
                        : "border-gray-300 group-hover:border-gray-400"
                    }`}
                  >
                    {selectedFormat === fmt.value && (
                      <svg
                        className="w-3 h-3 text-white"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={3}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    )}
                  </div>
                  <input
                    type="radio"
                    name="format"
                    checked={selectedFormat === fmt.value}
                    onChange={() => onFormatChange(fmt.value)}
                    className="sr-only"
                  />
                  <span className="text-sm text-gray-700 group-hover:text-[#070707] flex-1">
                    {fmt.label}
                  </span>
                  <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
                    {fmt.count}
                  </span>
                </label>
              ))}
            </motion.div>
          )}
        </div>
      )}
    </div>
  );
}
