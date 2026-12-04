"use client";

import React, { useState } from "react";
import Image, { ImageProps } from "next/image";

interface ImageFallbackProps extends Omit<ImageProps, "onError"> {
  fallbackText?: string;
  fallbackSubText?: string;
}

export default function ImageFallback({
  src,
  alt,
  fallbackText = "K-FOOD",
  fallbackSubText = "K-BanChan Premium",
  className = "",
  ...props
}: ImageFallbackProps) {
  const [imgError, setImgError] = useState(false);
  const hasValidSrc = Boolean(src && (typeof src !== "string" || src.trim() !== ""));

  return (
    <>
      {hasValidSrc && !imgError ? (
        <Image
          src={src}
          alt={alt}
          className={className}
          onError={() => setImgError(true)}
          {...props}
        />
      ) : (
        <div className={`absolute inset-0 bg-gradient-to-br from-slate-800 via-slate-900 to-slate-800 flex flex-col items-center justify-center p-6 text-center border border-slate-700/50 ${className}`}>
          <span className="text-white/10 font-black select-none tracking-widest leading-none mb-2 text-4xl md:text-6xl lg:text-8xl">
            {fallbackText}
          </span>
          {fallbackSubText && (
            <span className="text-amber-300/60 font-bold text-xs md:text-sm tracking-wider uppercase bg-black/30 px-3 py-1 rounded-full border border-amber-300/10 backdrop-blur-sm mt-2 md:mt-4">
              {fallbackSubText}
            </span>
          )}
        </div>
      )}
    </>
  );
}
