import { useState, useEffect, useCallback, memo } from "react";

interface Collection {
  id: string;
  name: string;
  slug: string;
  image: string | null;
  description?: string | null;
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

  const slides = [
    ...(bannerUrl ? [{ id: "custom-banner", name: bannerTitle || "", slug: "", image: bannerUrl, description: bannerSubtitle || null }] : []),
    ...collections.filter(c => c.image),
  ];

  const nextSlide = useCallback(() => {
    setCurrentIndex(prev => slides.length === 0 ? 0 : (prev + 1) % slides.length);
  }, [slides.length]);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(nextSlide, 5000);
    return () => clearInterval(timer);
  }, [nextSlide, slides.length]);

  if (slides.length === 0) return null;

  return (
    <section className="py-2 md:py-4">
      <div className="relative w-full overflow-hidden rounded-2xl">
        <div className="flex transition-transform duration-500 ease-out" style={{ transform: `translateX(-${currentIndex * 100}%)` }}>
          {slides.map((slide) => (
            <div key={slide.id} className="flex-shrink-0 w-full">
              <div className="relative h-40 md:h-64 lg:h-80 w-full overflow-hidden bg-zinc-100">
                <img src={slide.image || ""} alt={slide.name} className="h-full w-full object-cover" loading="lazy" decoding="async" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                <div className="absolute inset-0 flex flex-col justify-end p-4 md:p-8">
                  {slide.name && <h2 className="text-sm md:text-2xl lg:text-3xl font-bold text-white mb-1 md:mb-2 uppercase tracking-tight leading-tight">{slide.name}</h2>}
                  {slide.description && <p className="text-[9px] md:text-sm text-white/80 mb-2 md:mb-3 line-clamp-2 max-w-[85%] md:max-w-lg">{slide.description}</p>}
                  {slide.slug && (
                    <button onClick={(e) => { e.stopPropagation(); onCollectionClick(slide.slug); }}
                      className="w-fit bg-white/20 border border-white/30 text-white px-3 py-1 md:px-5 md:py-2 rounded-full text-[8px] md:text-xs font-bold uppercase tracking-widest hover:bg-white hover:text-black active:scale-95 transition-all">
                      Ver Coleção
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {slides.length > 1 && (
          <div className="absolute bottom-2 md:bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
            {slides.map((_, index) => (
              <button key={index} onClick={() => setCurrentIndex(index)}
                className={`h-1.5 rounded-full transition-all ${index === currentIndex ? "w-6 md:w-8 bg-white" : "w-1.5 bg-white/50"}`}
                aria-label={`Slide ${index + 1}`} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
});
