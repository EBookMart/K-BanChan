"use client";

import React, { useState } from "react";
import ImageFallback from "@/components/ImageFallback";

interface BanchanDetailImageProps {
  src: string;
  alt: string;
  objectPositionMobile?: string;
  objectPositionDesktop?: string;
}

export default function BanchanDetailImage({
  src,
  alt,
  objectPositionMobile,
  objectPositionDesktop
}: BanchanDetailImageProps) {
  return (
    <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden shadow-2xl shadow-slate-950/50 border border-slate-800">
      <ImageFallback
        src={src}
        alt={alt}
        fill
        priority
        sizes="(max-width: 768px) 100vw, 50vw"
        className="object-cover responsive-object-fit"
        style={{
          "--object-position-mobile": objectPositionMobile || "center",
          "--object-position-desktop": objectPositionDesktop || "center",
        } as React.CSSProperties}
      />
    </div>
  );
}
