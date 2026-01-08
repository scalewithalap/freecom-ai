"use client";

import { useState, useRef, useCallback } from "react";
import Image from "next/image";
import { Play, ZoomIn } from "lucide-react";

interface ImageGalleryProps {
  images: string[];
  productName: string;
  videoUrl?: string;
}

export function ImageGallery({
  images,
  productName,
  videoUrl,
}: ImageGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [showVideo, setShowVideo] = useState(false);
  const [isZooming, setIsZooming] = useState(false);
  const [zoomPosition, setZoomPosition] = useState({ x: 0, y: 0 });
  const [lensPosition, setLensPosition] = useState({ x: 0, y: 0 });
  const mainImageRef = useRef<HTMLDivElement>(null);

  // Ensure we have at least one image
  const galleryImages = images.length > 0 ? images : ["/products/default.png"];
  const hasMultipleImages = galleryImages.length > 1;
  const hasVideo = !!videoUrl;

  // Lens and zoom settings
  const lensSize = 120; // Size of the lens square
  const zoomLevel = 2.5; // Magnification level

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!mainImageRef.current) return;

      const rect = mainImageRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      // Calculate lens position (centered on cursor)
      const lensX = Math.max(
        0,
        Math.min(x - lensSize / 2, rect.width - lensSize)
      );
      const lensY = Math.max(
        0,
        Math.min(y - lensSize / 2, rect.height - lensSize)
      );

      // Calculate zoom position as percentage
      const zoomX = (lensX / (rect.width - lensSize)) * 100;
      const zoomY = (lensY / (rect.height - lensSize)) * 100;

      setLensPosition({ x: lensX, y: lensY });
      setZoomPosition({ x: zoomX, y: zoomY });
    },
    [lensSize]
  );

  const handleMouseEnter = () => {
    if (!showVideo) {
      setIsZooming(true);
    }
  };

  const handleMouseLeave = () => {
    setIsZooming(false);
  };

  // Extract video ID from YouTube or Vimeo URL
  const getVideoEmbedUrl = (url: string): string | null => {
    // YouTube
    const youtubeMatch = url.match(
      /(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]+)/
    );
    if (youtubeMatch) {
      return `https://www.youtube.com/embed/${youtubeMatch[1]}`;
    }
    // Vimeo
    const vimeoMatch = url.match(/vimeo\.com\/(\d+)/);
    if (vimeoMatch) {
      return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
    }
    return null;
  };

  const embedUrl = videoUrl ? getVideoEmbedUrl(videoUrl) : null;

  // Count videos (just 1 if videoUrl exists)
  const videoCount = hasVideo ? 1 : 0;

  return (
    <div className="flex gap-4">
      {/* Vertical Thumbnail Strip - Left Side */}
      {(hasMultipleImages || hasVideo) && (
        <div className="flex flex-col gap-2 w-16 shrink-0">
          {galleryImages.map((image, index) => (
            <button
              key={index}
              onClick={() => {
                setSelectedIndex(index);
                setShowVideo(false);
              }}
              className={`relative w-16 h-16 rounded-lg overflow-hidden border-2 transition-all ${
                selectedIndex === index && !showVideo
                  ? "border-(--zh-headline) ring-1 ring-(--zh-headline)"
                  : "border-gray-200 hover:border-gray-400"
              }`}
            >
              <Image
                src={image}
                alt={`${productName} thumbnail ${index + 1}`}
                fill
                sizes="64px"
                className="object-cover"
              />
            </button>
          ))}

          {/* Video Thumbnail */}
          {hasVideo && (
            <button
              onClick={() => setShowVideo(true)}
              className={`relative w-16 h-16 rounded-lg overflow-hidden border-2 transition-all ${
                showVideo
                  ? "border-(--zh-headline) ring-1 ring-(--zh-headline)"
                  : "border-gray-200 hover:border-gray-400"
              }`}
            >
              <div className="absolute inset-0 bg-black flex items-center justify-center">
                <div className="w-8 h-8 bg-white/90 rounded-full flex items-center justify-center">
                  <Play
                    className="w-4 h-4 text-zh-primary ml-0.5"
                    fill="currentColor"
                  />
                </div>
              </div>
              <span className="absolute bottom-0.5 left-0 right-0 text-[9px] text-white font-semibold text-center bg-black/60 py-0.5">
                {videoCount} VIDEO{videoCount > 1 && "S"}
              </span>
            </button>
          )}

          {/* Show "+N" if many images */}
          {galleryImages.length > 5 && (
            <div className="w-16 h-16 rounded-lg border-2 border-gray-200 flex items-center justify-center text-gray-500 font-semibold text-sm">
              {galleryImages.length - 5}+
            </div>
          )}
        </div>
      )}

      {/* Main Image Container */}
      <div className="flex-1 relative">
        {showVideo && embedUrl ? (
          // Video Player
          <div className="relative aspect-square bg-black rounded-2xl overflow-hidden">
            <iframe
              src={embedUrl}
              className="absolute inset-0 w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : (
          // Image Display with Zoom
          <div className="relative">
            {/* Main Image */}
            <div
              ref={mainImageRef}
              className="relative aspect-square bg-white rounded-2xl overflow-hidden border border-gray-200 cursor-crosshair"
              onMouseEnter={handleMouseEnter}
              onMouseLeave={handleMouseLeave}
              onMouseMove={handleMouseMove}
            >
              <Image
                src={galleryImages[selectedIndex]}
                alt={`${productName} - Image ${selectedIndex + 1}`}
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-contain"
                priority={selectedIndex === 0}
              />

              {/* Zoom Lens Overlay */}
              {isZooming && (
                <div
                  className="absolute pointer-events-none border-2 border-purple-600 bg-purple-600/10"
                  style={{
                    width: lensSize,
                    height: lensSize,
                    left: lensPosition.x,
                    top: lensPosition.y,
                    backgroundImage: `
                      linear-gradient(to right, rgba(105, 0, 255, 0.3) 1px, transparent 1px),
                      linear-gradient(to bottom, rgba(105, 0, 255, 0.3) 1px, transparent 1px)
                    `,
                    backgroundSize: "20px 20px",
                  }}
                />
              )}
            </div>

            {/* Click to see full view text */}
            <p className="text-center text-sm text-purple-600 mt-3 cursor-pointer hover:underline flex items-center justify-center gap-1">
              <ZoomIn className="w-4 h-4" />
              Hover to zoom • Click for full view
            </p>

            {/* Zoomed Image Panel - Shows on Right */}
            {isZooming && (
              <div className="absolute left-full top-0 ml-4 w-[400px] h-[400px] bg-white rounded-2xl overflow-hidden border border-gray-200 shadow-2xl z-50 hidden lg:block">
                <div
                  className="relative w-full h-full"
                  style={{
                    backgroundImage: `url(${galleryImages[selectedIndex]})`,
                    backgroundSize: `${zoomLevel * 100}%`,
                    backgroundPosition: `${zoomPosition.x}% ${zoomPosition.y}%`,
                    backgroundRepeat: "no-repeat",
                  }}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
