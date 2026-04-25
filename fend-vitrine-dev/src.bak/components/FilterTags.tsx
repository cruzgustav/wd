import { useMemo } from "react";
import { Grid, Tag, Star, Percent } from "lucide-react";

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

export function FilterTags({ activeTag, onTagChange, collections = [], showCategories = true }: FilterTagsProps) {
  const BASE_TAGS = [
    { id: "all", label: "Tudo", icon: Grid },
    { id: "premium", label: "Destaques", icon: Star },
    { id: "off", label: "Ofertas", icon: Percent },
  ];

  const TAGS = useMemo(() => {
    const collectionTags = showCategories
      ? collections.filter(c => c.slug && c.name).map(c => ({ id: c.slug, label: c.name.length > 12 ? c.name.slice(0, 12) + "…" : c.name, icon: Tag }))
      : [];
    return [...BASE_TAGS, ...collectionTags];
  }, [collections, showCategories]);

  return (
    <div className="sticky top-16 md:top-20 z-30 border-b border-zinc-100 bg-white">
      <div className="store-container">
        <div className="md:px-0 px-4">
          {/* Mobile: horizontal scroll pills */}
          <div className="flex gap-1 overflow-x-auto py-1.5 scrollbar-hide md:hidden">
            {TAGS.map(tag => {
              const Icon = tag.icon;
              const isActive = activeTag === tag.id;
              return (
                <button key={tag.id} onClick={() => onTagChange(tag.id)}
                  className={`flex items-center gap-1 px-3 py-2 rounded-full text-[10px] font-semibold transition-all whitespace-nowrap ${isActive ? "bg-[var(--primary,#000)] text-white shadow-sm" : "bg-zinc-100 text-zinc-500 hover:bg-zinc-200"}`}>
                  <Icon className="h-3 w-3" />
                  {tag.label}
                </button>
              );
            })}
          </div>

          {/* Desktop: flex wrap pills */}
          <div className="hidden md:flex gap-2 py-2.5 flex-wrap">
            {TAGS.map(tag => {
              const Icon = tag.icon;
              const isActive = activeTag === tag.id;
              return (
                <button key={tag.id} onClick={() => onTagChange(tag.id)}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition-all whitespace-nowrap ${
                    isActive
                      ? "bg-[var(--primary,#000)] text-white shadow-sm"
                      : "bg-zinc-100 text-zinc-500 hover:bg-zinc-200 hover:text-zinc-700"
                  }`}>
                  <Icon className="h-3.5 w-3.5" />
                  {tag.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
