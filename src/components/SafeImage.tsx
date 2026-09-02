"use client";

import Image from "next/image";
import { cn } from "@/lib/utils";

function canOptimize(src: string): boolean {
  try {
    const parsed = new URL(src);
    return parsed.protocol === "https:" && parsed.hostname === "res.cloudinary.com";
  } catch {
    return false;
  }
}

type SafeImageProps = {
  src: string;
  alt: string;
  sizes: string;
  fill?: boolean;
  width?: number;
  height?: number;
  className?: string;
  onClick?: () => void;
  draggable?: boolean;
  priority?: boolean;
};

export function SafeImage({
  src,
  alt,
  sizes,
  fill,
  width,
  height,
  className,
  onClick,
  draggable,
  priority,
}: SafeImageProps) {
  if (!src) return null;

  if (canOptimize(src)) {
    if (fill) {
      return (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          className={className}
          onClick={onClick}
          draggable={draggable}
          priority={priority}
        />
      );
    }
    return (
      <Image
        src={src}
        alt={alt}
        width={width ?? 40}
        height={height ?? 40}
        sizes={sizes}
        className={className}
        onClick={onClick}
        draggable={draggable}
        priority={priority}
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      className={cn(fill && "absolute inset-0 h-full w-full", className)}
      onClick={onClick}
      draggable={draggable}
    />
  );
}
