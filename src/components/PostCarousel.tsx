"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Image as ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface PostCarouselProps {
  images: string[];
  alt?: string;
  className?: string;
  onImageClick?: (url: string) => void;
}

export function PostCarousel({ images, alt = "Post content", className, onImageClick }: PostCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0);

  if (!images || images.length === 0) return null;

  if (images.length === 1) {
    return (
      <div className={cn("rounded-lg overflow-hidden border border-border/50 bg-secondary/10 relative aspect-[4/5]", className)}>
        <img 
          src={images[0]} 
          alt={alt} 
          className="w-full h-full object-cover cursor-zoom-in"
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
    <div className={cn("relative rounded-lg overflow-hidden border border-border/50 bg-secondary/10 aspect-[4/5] group", className)}>
      <img
        src={images[currentIndex]}
        alt={`${alt} ${currentIndex + 1}`}
        className="w-full h-full object-cover transition-all duration-300 cursor-zoom-in"
        onClick={() => onImageClick?.(images[currentIndex])}
      />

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
      <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5 pointer-events-none">
        {images.map((_, idx) => (
          <div
            key={idx}
            className={cn(
              "h-1.5 rounded-full transition-all shadow-sm",
              idx === currentIndex ? "w-4 bg-white" : "w-1.5 bg-white/50"
            )}
          />
        ))}
      </div>
      
       {/* Counter Badge */}
       <div className="absolute top-3 right-3 bg-black/60 text-white text-[10px] font-bold px-2 py-1 rounded-full pointer-events-none">
            {currentIndex + 1} / {images.length}
       </div>
    </div>
  );
}
