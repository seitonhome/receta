"use client";

import { useEffect, useRef, useState } from "react";
import { recipeImage } from "@/lib/recipes/image";

type Props = {
  slug: string;
  colors: [string, string, string];
  /** Real alt text for the photo. */
  alt: string;
  /** Rendered width hint for the browser to pick 600 or 1200 px. */
  sizes?: string;
  /** Only for the image that is the page's LCP: loads eagerly with high priority. */
  priority?: boolean;
  className?: string;
};

/**
 * Recipe photo as responsive WebP (public/recipes/{slug}-{600|1200}.webp,
 * built by `npm run images:optimize`), lazy by default. If a photo is
 * missing it falls back to the abstract gradient plate instead of a broken
 * image.
 */
export function RecipePlate({
  slug,
  colors,
  alt,
  sizes = "(min-width: 768px) 440px, calc(100vw - 40px)",
  priority = false,
  className,
}: Props) {
  const [photoFailed, setPhotoFailed] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const [p1, p2, p3] = colors;
  const { src, srcSet } = recipeImage(slug);

  // An error that fires before hydration never reaches onError: check once.
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth === 0) setPhotoFailed(true);
  }, []);

  return (
    <figure className={className}>
      <div
        className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-line"
        style={{
          background: `
            radial-gradient(120% 120% at 28% 18%, ${p1}, transparent 60%),
            radial-gradient(100% 100% at 78% 72%, ${p2}, transparent 55%),
            radial-gradient(90% 90% at 50% 50%, ${p3}, transparent 72%),
            var(--cream-2)`,
        }}
      >
        {!photoFailed && (
          // eslint-disable-next-line @next/next/no-img-element -- pre-built WebP sizes with srcset; avoids the image optimizer (and its cost) entirely
          <img
            ref={imgRef}
            src={src}
            srcSet={srcSet}
            sizes={sizes}
            width={1200}
            height={900}
            alt={alt}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover"
            onError={() => setPhotoFailed(true)}
          />
        )}
        {photoFailed && <div className="absolute inset-[9%] rounded-full border border-white/30 mix-blend-overlay" />}
      </div>
    </figure>
  );
}
