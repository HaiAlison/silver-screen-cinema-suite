import { useEffect, useRef, useState } from "react";
import { Film } from "lucide-react";

import { cn } from "@/lib/utils";

/** Poster image with a generated title card when the URL is missing or fails to load. */
export function MoviePoster({
  title,
  src,
  className,
}: {
  title: string;
  src: string | null | undefined;
  className?: string;
}) {
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  // The image may finish loading before hydration attaches onLoad.
  useEffect(() => {
    const img = imgRef.current;
    if (img?.complete && img.naturalWidth > 0) setLoaded(true);
  }, [src]);

  return (
    <div className={cn("relative aspect-[2/3] overflow-hidden rounded-md bg-muted", className)}>
      {/* Title card stays underneath until the real poster has loaded (slow, broken or missing URLs). */}
      <div
        className="absolute inset-0 flex flex-col justify-between p-4"
        style={{ background: posterGradient(title) }}
        role={loaded ? undefined : "img"}
        aria-label={loaded ? undefined : `Poster phim ${title}`}
        aria-hidden={loaded || undefined}
      >
        <Film className="size-6 text-white/70" />
        <p className="font-display text-2xl font-bold uppercase leading-tight text-white drop-shadow">
          {title}
        </p>
      </div>
      {src && (
        <img
          ref={imgRef}
          src={src}
          alt={loaded ? `Poster phim ${title}` : ""}
          className={cn(
            "absolute inset-0 size-full object-cover transition-opacity duration-300",
            loaded ? "opacity-100" : "opacity-0",
          )}
          loading="lazy"
          onLoad={() => setLoaded(true)}
          onError={() => setLoaded(false)}
        />
      )}
    </div>
  );
}

export function AgeRatingBadge({ rating, className }: { rating: string; className?: string }) {
  const normalized = rating.toUpperCase();
  const tone = normalized.includes("18")
    ? "bg-red-600"
    : normalized.includes("16")
      ? "bg-orange-500"
      : normalized.includes("13")
        ? "bg-amber-500"
        : "bg-emerald-600";
  return (
    <span
      className={cn(
        "inline-flex min-w-9 items-center justify-center rounded-sm px-1.5 py-0.5 text-xs font-bold text-white",
        tone,
        className,
      )}
    >
      {normalized}
    </span>
  );
}

function posterGradient(seed: string): string {
  let hash = 0;
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) % 360;
  return `linear-gradient(160deg, oklch(0.42 0.14 ${hash}) 0%, oklch(0.2 0.06 ${(hash + 40) % 360}) 100%)`;
}
