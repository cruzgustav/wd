import { useMemo, useState, useEffect, useCallback, memo } from "react";
import Grid from "lucide-react/dist/esm/icons/grid";
import Tag from "lucide-react/dist/esm/icons/tag";
import Star from "lucide-react/dist/esm/icons/star";
import Percent from "lucide-react/dist/esm/icons/percent";
import ChevronLeft from "lucide-react/dist/esm/icons/chevron-left";
import ChevronRight from "lucide-react/dist/esm/icons/chevron-right";

interface Collection {
  id: string;
  name: string;
  slug: string;
}

interface FilterTagsProps {
  activeTag: string;
  onTagChange: (id: string) => void;
  collections?: Collection[];
  showCategories?: boolean;
}

const MOBILE_PAGE_SIZE = 4;
const DESKTOP_PAGE_SIZE = 8;

const BASE_TAGS = [
  { id: "all", label: "Tudo", icon: Grid },
  { id: "premium", label: "Destaques", icon: Star },
  { id: "off", label: "Ofertas", icon: Percent },
];

export const FilterTags = memo(function FilterTags({ activeTag, onTagChange, collections = [], showCategories = true }: FilterTagsProps) {
  const [mobilePage, setMobilePage] = useState(0);
  const [desktopPage, setDesktopPage] = useState(0);

  const TAGS = useMemo(() => {
    const collectionTags = showCategories
      ? collections.filter(c => c.slug && c.name).map(c => ({ id: c.slug, label: c.name.length > 8 ? c.name.slice(0, 8) + "…" : c.name, icon: Tag }))
      : [];
    return [...BASE_TAGS, ...collectionTags];
  }, [collections, showCategories]);

  const mobilePages = useMemo(() => {
    const pages: typeof TAGS[] = [];
    for (let i = 0; i < TAGS.length; i += MOBILE_PAGE_SIZE) {
      pages.push(TAGS.slice(i, i + MOBILE_PAGE_SIZE));
    }
    return pages.length > 0 ? pages : [TAGS];
  }, [TAGS]);

  const desktopPages = useMemo(() => {
    const pages: typeof TAGS[] = [];
    for (let i = 0; i < TAGS.length; i += DESKTOP_PAGE_SIZE) {
      pages.push(TAGS.slice(i, i + DESKTOP_PAGE_SIZE));
    }
    return pages.length > 0 ? pages : [TAGS];
  }, [TAGS]);

  useEffect(() => {
    const idx = TAGS.findIndex(t => t.id === activeTag);
    if (idx >= 0) {
      const targetPage = Math.floor(idx / MOBILE_PAGE_SIZE);
      if (targetPage !== mobilePage) setMobilePage(targetPage);
    }
  }, [activeTag, TAGS]);

  useEffect(() => {
    const idx = TAGS.findIndex(t => t.id === activeTag);
    if (idx >= 0) {
      const targetPage = Math.floor(idx / DESKTOP_PAGE_SIZE);
      if (targetPage !== desktopPage) setDesktopPage(targetPage);
    }
  }, [activeTag, TAGS]);

  const mobilePrev = useCallback(() => setMobilePage(p => Math.max(0, p - 1)), []);
  const mobileNext = useCallback(() => setMobilePage(p => Math.min(mobilePages.length - 1, p + 1)), [mobilePages.length]);
  const desktopPrev = useCallback(() => setDesktopPage(p => Math.max(0, p - 1)), []);
  const desktopNext = useCallback(() => setDesktopPage(p => Math.min(desktopPages.length - 1, p + 1)), [desktopPages.length]);

  const hasMobilePages = mobilePages.length > 1;
  const hasDesktopPages = desktopPages.length > 1;

  return (
    <div className="sticky top-16 z-30 border-b border-zinc-100 bg-white">
      <div className="store-container">
        <div className="md:px-0">

          {/* ════════ MOBILE: Instagram-style icons ════════ */}
          <div className="flex items-center px-1 md:hidden">
            {/* Prev arrow */}
            <div className="shrink-0 w-5">
              {hasMobilePages && mobilePage > 0 && (
                <button onClick={mobilePrev} className="flex items-center justify-center w-5 h-5 text-zinc-300 active:text-zinc-500 transition-colors" aria-label="Anterior">
                  <ChevronLeft className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Icons row — evenly spaced */}
            <div className="flex flex-1 justify-around">
              {mobilePages[mobilePage]?.map(tag => {
                const Icon = tag.icon;
                const isActive = activeTag === tag.id;
                return (
                  <button key={tag.id} onClick={() => onTagChange(tag.id)}
                    className="flex flex-col items-center gap-1 py-2.5 px-1 transition-all">
                    {/* Icon circle */}
                    <div className={`flex items-center justify-center w-12 h-12 rounded-2xl transition-all ${isActive ? "bg-[var(--primary,#000)] shadow-sm" : "bg-zinc-100"}`}>
                      <Icon className={`h-[20px] w-[20px] transition-colors ${isActive ? "text-white" : "text-zinc-500"}`} />
                    </div>
                    {/* Label */}
                    <span className={`text-[9px] font-semibold leading-tight transition-colors ${isActive ? "text-zinc-900" : "text-zinc-400"}`}>
                      {tag.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Next arrow */}
            <div className="shrink-0 w-5">
              {hasMobilePages && mobilePage < mobilePages.length - 1 && (
                <button onClick={mobileNext} className="flex items-center justify-center w-5 h-5 text-zinc-300 active:text-zinc-500 transition-colors" aria-label="Próximo">
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* ── Mobile: page dots ── */}
          {hasMobilePages && (
            <div className="flex justify-center gap-1 pb-2 md:hidden">
              {mobilePages.map((_, i) => (
                <span key={i} className={`h-1 rounded-full transition-all duration-200 ${i === mobilePage ? "w-3 bg-zinc-400" : "w-1 bg-zinc-200"}`} />
              ))}
            </div>
          )}

          {/* ════════ DESKTOP: paginated pills ════════ */}
          <div className="hidden md:flex items-center gap-2 py-3 px-4">
            {hasDesktopPages && desktopPage > 0 && (
              <button onClick={desktopPrev} className="shrink-0 flex items-center justify-center w-7 h-7 rounded-full bg-zinc-100 text-zinc-400 hover:bg-zinc-200 hover:text-zinc-600 transition-colors" aria-label="Anterior">
                <ChevronLeft className="h-4 w-4" />
              </button>
            )}

            <div className="flex gap-2 flex-1 justify-center">
              {desktopPages[desktopPage]?.map(tag => {
                const Icon = tag.icon;
                const isActive = activeTag === tag.id;
                return (
                  <button key={tag.id} onClick={() => onTagChange(tag.id)}
                    className={`flex items-center gap-1.5 px-4 py-2 text-xs rounded-2xl font-semibold transition-all whitespace-nowrap ${isActive ? "bg-[var(--primary,#000)] text-white shadow-sm" : "bg-zinc-100 text-zinc-500 hover:bg-zinc-200"}`}>
                    <Icon className="h-3.5 w-3.5" />
                    {tag.label}
                  </button>
                );
              })}
            </div>

            {hasDesktopPages && desktopPage < desktopPages.length - 1 && (
              <button onClick={desktopNext} className="shrink-0 flex items-center justify-center w-7 h-7 rounded-full bg-zinc-100 text-zinc-400 hover:bg-zinc-200 hover:text-zinc-600 transition-colors" aria-label="Próximo">
                <ChevronRight className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* ── Desktop: page dots ── */}
          {hasDesktopPages && (
            <div className="hidden md:flex justify-center gap-1 pb-2">
              {desktopPages.map((_, i) => (
                <span key={i} className={`h-1 rounded-full transition-all duration-200 ${i === desktopPage ? "w-3 bg-zinc-400" : "w-1 bg-zinc-200"}`} />
              ))}
            </div>
          )}

        </div>
      </div>
    </div>
  );
});
