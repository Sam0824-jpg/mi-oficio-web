"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Image as ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SafeImage } from "@/components/SafeImage";

interface PostCarouselProps {
  images: string[];
  alt?: string;
  className?: string;
  onImageClick?: (url: string) => void;
}

export function PostCarousel({ images, alt = "Post content", className, onImageClick }: PostCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);

  // Minimum swipe distance (in px)
  const minSwipeDistance = 50;

  const onTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null); // Reset
    setTouchStart(e.targetTouches[0].clientX);
  };

  const onTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const onTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;

    if (isLeftSwipe) {
      // Next
      setCurrentIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
    }
    if (isRightSwipe) {
      // Prev
      setCurrentIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
    }
  };

  if (!images || images.length === 0) return null;

  if (images.length === 1) {
    return (
      <div className={cn("rounded-lg overflow-hidden border border-border/50 bg-secondary/10 relative aspect-[4/5]", className)}>
        <SafeImage
          src={images[0]}
          alt={alt}
          fill
          sizes="(max-width: 768px) 100vw, 42rem"
          className="object-cover cursor-zoom-in"
          onClick={() => onImageClick?.(images[0])}
        />
      </div>
    );
  }

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  return (
    <div 
        className={cn("relative rounded-lg overflow-hidden border border-border/50 bg-secondary/10 aspect-[4/5] group touch-pan-y", className)}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
    >
      {/* Slider Container */}
      <div 
        className="flex w-full h-full transition-transform duration-300 ease-out"
        style={{ transform: `translateX(-${currentIndex * 100}%)` }}
      >
        {images.map((src, index) => (
          <div key={index} className="w-full h-full flex-shrink-0 relative">
             <SafeImage
                src={src}
                alt={`${alt} ${index + 1}`}
                fill
                sizes="(max-width: 768px) 100vw, 42rem"
                className="object-cover cursor-zoom-in select-none"
                onClick={() => onImageClick?.(src)}
                draggable={false}
              />
          </div>
        ))}
      </div>

      {/* Navigation Buttons */}
      <div className="absolute inset-0 flex items-center justify-between p-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
        <Button
          variant="secondary"
          size="icon"
          className="h-8 w-8 rounded-full bg-black/50 text-white hover:bg-black/70 border-none pointer-events-auto"
          onClick={handlePrev}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Button
          variant="secondary"
          size="icon"
          className="h-8 w-8 rounded-full bg-black/50 text-white hover:bg-black/70 border-none pointer-events-auto"
          onClick={handleNext}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Dots Indicator */}
      <div className="absolute bottom-4 left-0 right-0 flex justify-center pointer-events-none z-20">
         <div className="flex gap-2 bg-black/40 backdrop-blur-md px-3 py-1.5 rounded-full shadow-sm">
            {images.map((_, idx) => (
            <div
                key={idx}
                className={cn(
                "h-2 rounded-full transition-all duration-300 shadow-sm",
                idx === currentIndex 
                    ? "w-6 bg-white shadow-md scale-100" 
                    : "w-2 bg-white/50 hover:bg-white/80"
                )}
            />
            ))}
         </div>
      </div>
    </div>
  );
}
