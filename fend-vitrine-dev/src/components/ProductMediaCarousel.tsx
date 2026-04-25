import { useState, useCallback } from "react";

interface ProductMediaCarouselProps {
  media: string[];
  className?: string;
}

const isVideoUrl = (url: string) =>
  /\.(mp4|webm|ogg)$/i.test(url) || url.includes("video");

export function ProductMediaCarousel({ media, className }: ProductMediaCarouselProps) {
  const [index, setIndex] = useState(0);
  const [imgErrors, setImgErrors] = useState<Set<number>>(new Set());

  if (!media || media.length === 0) return null;

  const goPrev = () => setIndex((prev) => (prev - 1 + media.length) % media.length);
  const goNext = () => setIndex((prev) => (prev + 1) % media.length);

  const handleImgError = useCallback((i: number) => {
    setImgErrors((prev) => new Set(prev).add(i));
  }, []);

  return (
    <div className={`relative h-full w-full ${className ?? ""}`}>
      <div className="relative h-full w-full overflow-hidden bg-zinc-100">
        {media.map((url, i) => {
          const active = i === index;
          const isVideo = isVideoUrl(url);
          const hasError = imgErrors.has(i);

          return (
            <div
              key={url + i}
              className={`absolute inset-0 h-full w-full transition-opacity duration-300 ease-in-out ${
                active ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"
              }`}
            >
              {isVideo ? (
                <video src={url} className="h-full w-full object-cover" controls={active} playsInline preload={i === 0 ? "metadata" : "none"} />
              ) : hasError ? (
                <div className="h-full w-full flex items-center justify-center bg-zinc-100">
                  <span className="text-4xl opacity-30">📦</span>
                </div>
              ) : (
                <img
                  src={url}
                  alt={`Produto ${i + 1}`}
                  className="h-full w-full object-cover"
                  loading={i === 0 ? "eager" : undefined}
                  decoding="async"
                  onError={() => handleImgError(i)}
                />
              )}
            </div>
          );
        })}
      </div>

      {media.length > 1 && (
        <>
          <button type="button" onClick={goPrev} aria-label="Foto anterior" className="absolute inset-y-0 left-0 z-20 w-1/3 cursor-pointer bg-gradient-to-r from-black/5 to-transparent outline-none" />
          <button type="button" onClick={goNext} aria-label="Próxima foto" className="absolute inset-y-0 right-0 z-20 w-1/3 cursor-pointer bg-gradient-to-l from-black/5 to-transparent outline-none" />

          <div className="pointer-events-none absolute bottom-3 left-0 right-0 z-20 flex items-center justify-center gap-1.5">
            {media.map((_, i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full bg-white transition-all duration-300 shadow-sm ${
                  i === index ? "w-4 opacity-100" : "w-1.5 opacity-60"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
