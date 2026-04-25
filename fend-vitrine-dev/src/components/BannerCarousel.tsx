import { useState, useEffect, useCallback, memo, useRef } from "react";
import { optimizeImageUrl } from "../lib/utils";

interface Collection {
  id: string;
  name: string;
  slug: string;
  image: string | null;
  description?: string | null;
  title?: string | null;
  subtitle?: string | null;
  ctaText?: string | null;
}

interface BannerCarouselProps {
  collections: Collection[];
  onCollectionClick: (slug: string) => void;
  bannerTitle?: string | null;
  bannerSubtitle?: string | null;
  bannerUrl?: string | null;
}

export const BannerCarousel = memo(function BannerCarousel({ collections, onCollectionClick, bannerTitle, bannerSubtitle, bannerUrl }: BannerCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [firstLoaded, setFirstLoaded] = useState(false);
  const touchStartX = useRef(0);

  const slides = [
    ...(bannerUrl ? [{ id: "custom-banner", name: bannerTitle || "", slug: "", image: bannerUrl, description: bannerSubtitle || null }] : []),
    ...collections.filter(c => c.image),
  ];

  const nextSlide = useCallback(() => {
    setCurrentIndex(prev => slides.length === 0 ? 0 : (prev + 1) % slides.length);
  }, [slides.length]);

  const prevSlide = useCallback(() => {
    setCurrentIndex(prev => slides.length === 0 ? 0 : (prev - 1 + slides.length) % slides.length);
  }, [slides.length]);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(nextSlide, 5000);
    return () => clearInterval(timer);
  }, [nextSlide, slides.length]);

  // Touch swipe support for mobile
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  }, []);

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) {
      diff > 0 ? nextSlide() : prevSlide();
    }
  }, [nextSlide, prevSlide]);

  if (slides.length === 0) return null;

  return (
    <section className="px-4 md:px-0 py-2">
      <div className="store-container">
        <div
          className="relative w-full overflow-hidden rounded-2xl md:rounded-2xl"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <div className="flex transition-transform duration-500 ease-out" style={{ transform: `translateX(-${currentIndex * 100}%)` }}>
            {slides.map((slide, index) => (
              <div key={slide.id} className="flex-shrink-0 w-full">
                <div className="relative h-40 md:h-64 lg:h-80 w-full overflow-hidden bg-zinc-100 banner-img-container">
                  <img
                    src={optimizeImageUrl(slide.image || "", index === 0 ? 1280 : 640)}
                    alt={slide.name}
                    className="h-full w-full object-cover"
                    loading={index === 0 ? "eager" : "lazy"}
                    decoding={index === 0 ? "sync" : "async"}
                    fetchPriority={index === 0 ? "high" : "low"}
                    sizes="(max-width: 768px) 100vw, (max-width: 1280px) 90vw, 1280px"
                    width={1280}
                    height={320}
                    onLoad={index === 0 ? () => setFirstLoaded(true) : undefined}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                  <div className="absolute inset-0 flex flex-col justify-end p-4 md:p-8">
                    {((slide as any).title || slide.name) && <h2 className="text-sm md:text-2xl lg:text-3xl font-bold text-white mb-1 md:mb-2 uppercase tracking-tight leading-tight">{(slide as any).title || slide.name}</h2>}
                    {((slide as any).subtitle || slide.description) && <p className="text-[9px] md:text-sm text-white/80 mb-2 md:mb-3 line-clamp-1 md:line-clamp-2 max-w-[85%]">{(slide as any).subtitle || slide.description}</p>}
                    {slide.slug && (
                      <button onClick={(e) => { e.stopPropagation(); onCollectionClick(slide.slug); }}
                        className="w-fit bg-white/20 border border-white/30 text-white px-3 md:px-5 py-1 md:py-2 rounded-full text-[8px] md:text-xs font-bold uppercase tracking-widest hover:bg-white hover:text-black active:scale-95 transition-all">
                        {(slide as any).ctaText || "Ver Coleção"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {slides.length > 1 && (
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1 z-10">
              {slides.map((_, index) => (
                <button key={index} onClick={() => setCurrentIndex(index)}
                  className={`h-1 md:h-1.5 rounded-full transition-all ${index === currentIndex ? "w-4 md:w-6 bg-white" : "w-1 md:w-1.5 bg-white/50"}`}
                  aria-label={`Slide ${index + 1}`} />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
});
