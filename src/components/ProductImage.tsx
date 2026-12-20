"use client";

import Image from "next/image";
import { useState } from "react";

interface ProductImageProps {
  src: string;
  alt: string;
  priority?: boolean;
  sizes: string;
  className?: string;
}

export function ProductImage({
  src,
  alt,
  priority = false,
  sizes,
  className,
}: ProductImageProps) {
  const [falloImagen, setFalloImagen] = useState(false);

  // Normalizar URLs con extensiones duplicadas de VTEX (ej: .jpg.jpg -> .jpg)
  const srcNormalizada = src ? src.replace(/\.jpg\.jpg/gi, ".jpg") : "";

  if (!srcNormalizada || falloImagen) {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center bg-hundido px-4 text-center">
        <svg className="h-8 w-8 text-tenue" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <circle cx="9" cy="10" r="1.5" />
          <path d="m21 16-5-5-8 8" />
        </svg>
        <span className="mt-1.5 text-xs text-muted">Sin foto</span>
        <span className="sr-only">{alt}</span>
      </div>
    );
  }

  return (
    <Image
      src={srcNormalizada}
      alt={alt}
      fill
      priority={priority}
      sizes={sizes}
      unoptimized={true}
      referrerPolicy="no-referrer"
      className={className}
      onError={() => setFalloImagen(true)}
    />
  );
}
