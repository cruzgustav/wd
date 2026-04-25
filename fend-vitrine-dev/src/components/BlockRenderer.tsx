import React, { useState, useEffect, useMemo } from "react";
import { ProductCard } from "./ProductCard";
import { formatCurrency, optimizeImageUrl } from "../lib/utils";
import type { FrontendProduct } from "../lib/backend";

// ─── Lucide icon imports ─────────────────────────────
import X from "lucide-react/dist/esm/icons/x";
import ChevronDown from "lucide-react/dist/esm/icons/chevron-down";
import Star from "lucide-react/dist/esm/icons/star";
import Quote from "lucide-react/dist/esm/icons/quote";
import ExternalLink from "lucide-react/dist/esm/icons/external-link";
import ArrowRight from "lucide-react/dist/esm/icons/arrow-right";
import Instagram from "lucide-react/dist/esm/icons/instagram";
import Play from "lucide-react/dist/esm/icons/play";
import ImageIcon from "lucide-react/dist/esm/icons/image";
import ShoppingBag from "lucide-react/dist/esm/icons/shopping-bag";
import Tag from "lucide-react/dist/esm/icons/tag";
import MessageSquare from "lucide-react/dist/esm/icons/message-square";
import Mail from "lucide-react/dist/esm/icons/mail";
import Clock from "lucide-react/dist/esm/icons/clock";
import MapPin from "lucide-react/dist/esm/icons/map-pin";
import Phone from "lucide-react/dist/esm/icons/phone";
import Check from "lucide-react/dist/esm/icons/check";
import Timer from "lucide-react/dist/esm/icons/timer";
import Users from "lucide-react/dist/esm/icons/users";
import CreditCard from "lucide-react/dist/esm/icons/credit-card";
import Heart from "lucide-react/dist/esm/icons/heart";
import Zap from "lucide-react/dist/esm/icons/zap";
import Globe from "lucide-react/dist/esm/icons/globe";

// ========================================
// TYPES
// ========================================

interface PageSection {
  id: string;
  blockType: string;
  variation: string | null;
  position: number;
  page: string;
  pageSlug: string | null;
  parentId: string | null;
  width: string; // 'full', 'half', 'third', 'quarter'
  mobileHidden: boolean;
  resolvedProps: Record<string, any>;
  blockMeta?: {
    name: string;
    category: string;
    icon: string;
  };
}

interface BlockRendererProps {
  sections: PageSection[];
  products: FrontendProduct[];
  categories: any[];
  customization: any;
  onProductClick: (product: any) => void;
  onCategoryClick: (slug: string) => void;
}

// ========================================
// HELPER: Parse video URL to embed URL
// ========================================

function getVideoEmbedUrl(url: string): string | null {
  if (!url) return null;
  // YouTube
  const ytMatch = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([\w-]+)/);
  if (ytMatch) return `https://www.youtube.com/embed/${ytMatch[1]}`;
  // Vimeo
  const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeoMatch) return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
  return null;
}

// ========================================
// 1. ANNOUNCEMENT BAR
// ========================================

function AnnouncementBarBlock({ props, customization }: { props: Record<string, any>; customization: any }) {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;

  const text = props.text || "Anúncio";
  const bgColor = props.bgColor || customization?.primaryColor || "#000000";
  const textColor = props.textColor || "#ffffff";
  const link = props.link;
  const dismissible = props.dismissible ?? false;
  const scroll = props.scroll ?? false;

  const content = scroll ? (
    <div className="overflow-hidden whitespace-nowrap">
      <div
        className="inline-block animate-marquee"
        style={{ animation: "marquee 15s linear infinite" }}
      >
        {[...Array(4)].map((_, i) => (
          <span key={i} className="mx-8 text-[10px] md:text-xs font-bold uppercase tracking-widest">
            {text}
          </span>
        ))}
      </div>
      <style>{`
        @keyframes marquee {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
      `}</style>
    </div>
  ) : (
    <span className="text-[10px] md:text-xs font-bold uppercase tracking-widest">{text}</span>
  );

  const inner = link ? (
    <a href={link} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center w-full h-full gap-2">
      {content}
    </a>
  ) : (
    <div className="flex items-center justify-center w-full h-full">{content}</div>
  );

  return (
    <div
      className="relative flex items-center justify-center h-10 md:h-11"
      style={{ backgroundColor: bgColor, color: textColor }}
    >
      {inner}
      {dismissible && (
        <button
          onClick={() => setDismissed(true)}
          className="absolute right-3 top-1/2 -translate-y-1/2 p-1 opacity-70 hover:opacity-100 transition-opacity"
          aria-label="Fechar anúncio"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

// ========================================
// 2. HEADER → null (handled elsewhere)
// ========================================

// Skipped — existing Header component handles this

// ========================================
// 3. HERO BANNER
// ========================================

function HeroBannerBlock({ props, customization }: { props: Record<string, any>; customization: any }) {
  const {
    image,
    title = "",
    subtitle = "",
    ctaText = "",
    ctaLink = "",
    ctaStyle = "primary",
    height = 400,
    textAlign = "center",
    overlay = true,
    overlayOpacity = 0.4,
    badge = "",
    splitLayout = false,
    splitReverse = false,
  } = props;

  const accentColor = customization?.accentColor || "#FF6B6B";

  const alignClass =
    textAlign === "left" ? "items-start text-left" :
    textAlign === "right" ? "items-end text-right" :
    "items-center text-center";

  const ctaButtonClass =
    ctaStyle === "outline"
      ? "border-2 border-white text-white bg-transparent hover:bg-white/10"
      : ctaStyle === "white"
      ? "bg-white text-zinc-900 hover:bg-zinc-100"
      : "text-white hover:opacity-90";

  const ctaButtonStyle =
    ctaStyle === "primary" ? { backgroundColor: accentColor } : {};

  if (splitLayout) {
    return (
      <section className="w-full">
        <div className={`store-container flex flex-col md:flex-row ${splitReverse ? "md:flex-row-reverse" : ""} items-stretch min-h-[300px] md:min-h-[400px]`}>
          {/* Image side */}
          <div className="w-full md:w-1/2 relative overflow-hidden">
            {image ? (
              <img
                src={optimizeImageUrl(image, 800)}
                alt={title || "Banner"}
                className="h-full w-full object-cover min-h-[250px] md:min-h-[400px]"
                loading="eager"
              />
            ) : (
              <div className="h-full min-h-[250px] md:min-h-[400px] bg-zinc-200 flex items-center justify-center">
                <ImageIcon className="h-12 w-12 text-zinc-400" />
              </div>
            )}
          </div>
          {/* Text side */}
          <div className="w-full md:w-1/2 flex flex-col justify-center p-8 md:p-12 lg:p-16 bg-white">
            <div className={`flex flex-col gap-4 ${alignClass}`}>
              {badge && (
                <span
                  className="inline-block px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider text-white"
                  style={{ backgroundColor: accentColor }}
                >
                  {badge}
                </span>
              )}
              {title && <h2 className="text-2xl md:text-4xl lg:text-5xl font-black text-zinc-900 leading-tight">{title}</h2>}
              {subtitle && <p className="text-sm md:text-base text-zinc-500 leading-relaxed max-w-md">{subtitle}</p>}
              {ctaText && (
                <a
                  href={ctaLink || "#"}
                  className={`inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-bold transition-all mt-2 ${ctaButtonClass}`}
                  style={ctaButtonStyle}
                >
                  {ctaText}
                  <ArrowRight className="h-4 w-4" />
                </a>
              )}
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      className="relative w-full flex items-center justify-center overflow-hidden"
      style={{ minHeight: `${Math.max(200, height)}px` }}
    >
      {/* Background image */}
      {image && (
        <img
          src={optimizeImageUrl(image, 1600)}
          alt={title || "Banner"}
          className="absolute inset-0 h-full w-full object-cover"
          loading="eager"
        />
      )}
      {/* Overlay */}
      {overlay && (
        <div
          className="absolute inset-0 bg-black"
          style={{ opacity: overlayOpacity }}
        />
      )}
      {/* Content */}
      <div className={`relative z-10 store-container flex flex-col gap-4 py-12 md:py-16 px-6 ${alignClass}`}>
        {badge && (
          <span
            className="inline-block px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider text-white self-start"
            style={{ backgroundColor: accentColor }}
          >
            {badge}
          </span>
        )}
        {title && (
          <h2 className="text-3xl md:text-5xl lg:text-6xl font-black text-white leading-tight max-w-2xl drop-shadow-lg">
            {title}
          </h2>
        )}
        {subtitle && (
          <p className="text-sm md:text-lg text-white/80 leading-relaxed max-w-lg drop-shadow-md">
            {subtitle}
          </p>
        )}
        {ctaText && (
          <a
            href={ctaLink || "#"}
            className={`inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-bold transition-all mt-2 self-start ${ctaButtonClass}`}
            style={ctaButtonStyle}
          >
            {ctaText}
            <ArrowRight className="h-4 w-4" />
          </a>
        )}
      </div>
    </section>
  );
}

// ========================================
// 4. BANNER STRIP
// ========================================

function BannerStripBlock({ props, customization }: { props: Record<string, any>; customization: any }) {
  const {
    image,
    title = "",
    subtitle = "",
    ctaText = "",
    ctaLink = "",
    height = 200,
    bgColor,
    overlay = true,
    overlayOpacity = 0.3,
  } = props;

  const accentColor = customization?.accentColor || "#FF6B6B";

  return (
    <section
      className="relative w-full flex items-center justify-center overflow-hidden"
      style={{
        minHeight: `${Math.max(120, height)}px`,
        backgroundColor: bgColor || undefined,
      }}
    >
      {image && (
        <img
          src={optimizeImageUrl(image, 1400)}
          alt={title || "Banner"}
          className="absolute inset-0 h-full w-full object-cover"
          loading="lazy"
        />
      )}
      {overlay && image && (
        <div className="absolute inset-0 bg-black" style={{ opacity: overlayOpacity }} />
      )}
      <div className="relative z-10 store-container flex flex-col md:flex-row items-center justify-between gap-4 py-8 px-6 w-full">
        <div className="flex flex-col items-center md:items-start text-center md:text-left gap-1">
          {title && <h3 className="text-xl md:text-2xl font-bold text-white drop-shadow-md">{title}</h3>}
          {subtitle && <p className="text-sm text-white/80 max-w-md">{subtitle}</p>}
        </div>
        {ctaText && (
          <a
            href={ctaLink || "#"}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold bg-white text-zinc-900 hover:bg-zinc-100 transition-colors shrink-0"
          >
            {ctaText}
            <ArrowRight className="h-4 w-4" />
          </a>
        )}
      </div>
    </section>
  );
}

// ========================================
// 5. PRODUCTS GRID
// ========================================

function ProductsGridBlock({
  props,
  products,
  customization,
  onProductClick,
}: {
  props: Record<string, any>;
  products: FrontendProduct[];
  customization: any;
  onProductClick: (product: any) => void;
}) {
  const {
    title = "",
    subtitle = "",
    source = "all",
    columns = 4,
    rows = 2,
    showPrice = true,
    showComparePrice = true,
    showBadge = true,
    showQuickAdd = true,
    sortBy = "position",
    sortOrder = "asc",
    categoryId,
    collectionId,
  } = props;

  const accentColor = customization?.accentColor || "#FF6B6B";

  const filteredProducts = useMemo(() => {
    let result = [...products];

    // Filter by source
    if (source === "featured") {
      result = result.filter((p) => p.isFeatured);
    } else if (source === "new") {
      result = result.filter((p) => p.isNew);
    } else if (source === "category" && categoryId) {
      result = result.filter((p) => p.categoryId === categoryId);
    } else if (source === "collection" && collectionId) {
      result = result.filter((p) =>
        p.collections?.some((c: any) => c.id === collectionId || c.slug === collectionId)
      );
    }

    // Sort
    if (sortBy === "price") {
      result.sort((a, b) => sortOrder === "asc" ? a.price - b.price : b.price - a.price);
    } else if (sortBy === "name") {
      result.sort((a, b) => sortOrder === "asc" ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name));
    } else if (sortBy === "newest") {
      result.sort((a, b) => {
        const da = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const db = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return sortOrder === "asc" ? da - db : db - da;
      });
    }

    // Limit
    const limit = (rows || 2) * (columns || 4);
    return result.slice(0, limit);
  }, [products, source, categoryId, collectionId, sortBy, sortOrder, rows, columns]);

  const cols = Math.min(Math.max(columns, 2), 6);

  const gridColsClass = {
    2: "grid-cols-2",
    3: "grid-cols-2 sm:grid-cols-3",
    4: "grid-cols-2 sm:grid-cols-3 md:grid-cols-4",
    5: "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5",
    6: "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6",
  }[cols] || "grid-cols-2 sm:grid-cols-3 md:grid-cols-4";

  if (filteredProducts.length === 0) return null;

  return (
    <section className="py-8 md:py-12">
      <div className="store-container">
        {(title || subtitle) && (
          <div className="text-center mb-6 md:mb-8">
            {title && <h2 className="text-xl md:text-2xl font-black text-zinc-900">{title}</h2>}
            {subtitle && <p className="text-sm text-zinc-500 mt-1.5 max-w-md mx-auto">{subtitle}</p>}
          </div>
        )}
        <div className={`grid ${gridColsClass} gap-2 md:gap-3 md:gap-y-5`}>
          {filteredProducts.map((product) => (
            <ProductCard
              key={product._id}
              product={product}
              onClick={onProductClick}
              cardStyle={customization?.productCardStyle || "card"}
              showReviews={customization?.showReviews ?? true}
              accentColor={accentColor}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

// ========================================
// 6. PRODUCT SHOWCASE
// ========================================

function ProductShowcaseBlock({
  props,
  products,
  customization,
  onProductClick,
}: {
  props: Record<string, any>;
  products: FrontendProduct[];
  customization: any;
  onProductClick: (product: any) => void;
}) {
  const { productId } = props;
  const product = products.find((p) => p._id === productId);
  if (!product) return null;

  const accentColor = customization?.accentColor || "#FF6B6B";
  const hasDiscount = !!(product.comparePrice && product.comparePrice > product.price);
  const mainImage = product.images?.[0] || "";

  return (
    <section className="py-8 md:py-12">
      <div className="store-container">
        <div
          className="flex flex-col md:flex-row items-center gap-6 md:gap-10 p-6 md:p-8 bg-white rounded-2xl border border-zinc-100 shadow-sm cursor-pointer"
          onClick={() => onProductClick(product)}
          role="button"
          tabIndex={0}
        >
          <div className="w-full md:w-1/2 aspect-square overflow-hidden rounded-xl bg-zinc-100 shrink-0">
            {mainImage ? (
              <img
                src={optimizeImageUrl(mainImage, 600)}
                alt={product.name}
                className="h-full w-full object-cover"
                loading="lazy"
              />
            ) : (
              <div className="h-full w-full flex items-center justify-center">
                <ShoppingBag className="h-12 w-12 text-zinc-300" />
              </div>
            )}
          </div>
          <div className="flex flex-col gap-3 text-center md:text-left">
            {product.isNew && (
              <span
                className="inline-block self-center md:self-start px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider text-white"
                style={{ backgroundColor: accentColor }}
              >
                Novo
              </span>
            )}
            <h2 className="text-2xl md:text-3xl font-black text-zinc-900">{product.name}</h2>
            {product.shortDescription && (
              <p className="text-sm text-zinc-500 leading-relaxed">{product.shortDescription}</p>
            )}
            <div className="flex items-baseline gap-2 justify-center md:justify-start">
              <span className={`text-2xl font-black ${hasDiscount ? "text-emerald-600" : "text-zinc-900"}`}>
                {formatCurrency(product.price)}
              </span>
              {hasDiscount && (
                <span className="text-sm text-zinc-400 line-through">
                  {formatCurrency(product.comparePrice!)}
                </span>
              )}
            </div>
            <button
              className="mt-2 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full text-sm font-bold text-white transition-all hover:opacity-90 self-center md:self-start"
              style={{ backgroundColor: accentColor }}
              onClick={(e) => { e.stopPropagation(); onProductClick(product); }}
            >
              Ver Produto
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

// ========================================
// 7. CATEGORIES GRID
// ========================================

function CategoriesGridBlock({
  props,
  categories,
  customization,
  onCategoryClick,
}: {
  props: Record<string, any>;
  categories: any[];
  customization: any;
  onCategoryClick: (slug: string) => void;
}) {
  const {
    title = "Categorias",
    subtitle = "",
    columns = 4,
    style = "card",
  } = props;

  const accentColor = customization?.accentColor || "#FF6B6B";
  const cols = Math.min(Math.max(columns, 2), 6);

  if (!categories || categories.length === 0) return null;

  const gridColsClass = {
    2: "grid-cols-2",
    3: "grid-cols-2 sm:grid-cols-3",
    4: "grid-cols-2 sm:grid-cols-3 md:grid-cols-4",
    5: "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5",
    6: "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6",
  }[cols] || "grid-cols-2 sm:grid-cols-3 md:grid-cols-4";

  const renderCategory = (cat: any) => {
    const name = cat.name || cat.title || "";
    const slug = cat.slug || cat.id || "";
    const image = cat.image || cat.imageUrl || cat.icon || "";
    const color = cat.color || accentColor;

    if (style === "circle") {
      return (
        <button
          key={cat.id || slug}
          onClick={() => onCategoryClick(slug)}
          className="flex flex-col items-center gap-2 group"
        >
          <div
            className="w-20 h-20 md:w-24 md:h-24 rounded-full overflow-hidden border-2 border-zinc-100 group-hover:border-zinc-300 transition-colors bg-zinc-50"
            style={image ? {} : { backgroundColor: `${color}15` }}
          >
            {image ? (
              <img
                src={optimizeImageUrl(image, 120)}
                alt={name}
                className="h-full w-full object-cover"
                loading="lazy"
              />
            ) : (
              <div className="h-full w-full flex items-center justify-center">
                <Tag className="h-6 w-6" style={{ color: color }} />
              </div>
            )}
          </div>
          <span className="text-xs md:text-sm font-semibold text-zinc-700 group-hover:text-zinc-900 transition-colors line-clamp-1">
            {name}
          </span>
        </button>
      );
    }

    if (style === "minimal") {
      return (
        <button
          key={cat.id || slug}
          onClick={() => onCategoryClick(slug)}
          className="flex items-center gap-2 p-3 rounded-xl hover:bg-zinc-50 transition-colors group"
        >
          <div
            className="w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: color }}
          />
          <span className="text-sm font-medium text-zinc-700 group-hover:text-zinc-900 transition-colors">
            {name}
          </span>
        </button>
      );
    }

    if (style === "banner") {
      return (
        <button
          key={cat.id || slug}
          onClick={() => onCategoryClick(slug)}
          className="relative overflow-hidden rounded-xl aspect-[4/3] group"
        >
          {image ? (
            <img
              src={optimizeImageUrl(image, 400)}
              alt={name}
              className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
              loading="lazy"
            />
          ) : (
            <div
              className="h-full w-full flex items-center justify-center"
              style={{ backgroundColor: `${color}20` }}
            >
              <Tag className="h-8 w-8" style={{ color }} />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
          <span className="absolute bottom-3 left-3 text-white text-sm font-bold drop-shadow-md">
            {name}
          </span>
        </button>
      );
    }

    // Default: card style
    return (
      <button
        key={cat.id || slug}
        onClick={() => onCategoryClick(slug)}
        className="flex flex-col items-center gap-3 p-4 bg-white rounded-xl border border-zinc-100 hover:border-zinc-200 hover:shadow-md transition-all group"
      >
        <div className="w-full aspect-square rounded-lg overflow-hidden bg-zinc-50">
          {image ? (
            <img
              src={optimizeImageUrl(image, 300)}
              alt={name}
              className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
              loading="lazy"
            />
          ) : (
            <div
              className="h-full w-full flex items-center justify-center"
              style={{ backgroundColor: `${color}15` }}
            >
              <Tag className="h-8 w-8" style={{ color }} />
            </div>
          )}
        </div>
        <span className="text-sm font-semibold text-zinc-700 group-hover:text-zinc-900 transition-colors line-clamp-1">
          {name}
        </span>
      </button>
    );
  };

  return (
    <section className="py-8 md:py-12">
      <div className="store-container">
        {(title || subtitle) && (
          <div className="text-center mb-6 md:mb-8">
            {title && <h2 className="text-xl md:text-2xl font-black text-zinc-900">{title}</h2>}
            {subtitle && <p className="text-sm text-zinc-500 mt-1.5 max-w-md mx-auto">{subtitle}</p>}
          </div>
        )}
        <div className={`grid ${gridColsClass} gap-3 md:gap-4`}>
          {categories.map(renderCategory)}
        </div>
      </div>
    </section>
  );
}

// ========================================
// 8. TESTIMONIALS
// ========================================

function TestimonialsBlock({ props, customization }: { props: Record<string, any>; customization: any }) {
  const {
    title = "Depoimentos",
    subtitle = "",
    items = [],
    columns = 3,
    showAvatar = true,
    showRole = true,
    showRating = true,
  } = props;

  const accentColor = customization?.accentColor || "#FF6B6B";
  const cols = Math.min(Math.max(columns, 2), 4);

  if (!items || items.length === 0) return null;

  const gridColsClass = {
    2: "grid-cols-1 sm:grid-cols-2",
    3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
    4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
  }[cols] || "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";

  return (
    <section className="py-8 md:py-12 bg-zinc-50">
      <div className="store-container">
        {(title || subtitle) && (
          <div className="text-center mb-6 md:mb-8">
            {title && <h2 className="text-xl md:text-2xl font-black text-zinc-900">{title}</h2>}
            {subtitle && <p className="text-sm text-zinc-500 mt-1.5 max-w-md mx-auto">{subtitle}</p>}
          </div>
        )}
        <div className={`grid ${gridColsClass} gap-4 md:gap-6`}>
          {items.map((item: any, idx: number) => (
            <div
              key={idx}
              className="bg-white rounded-xl p-5 md:p-6 border border-zinc-100 shadow-sm flex flex-col gap-3"
            >
              <Quote className="h-5 w-5 opacity-20" style={{ color: accentColor }} />
              <p className="text-sm text-zinc-600 leading-relaxed flex-1">
                &ldquo;{item.text || item.content || ""}&rdquo;
              </p>
              {showRating && item.rating && (
                <div className="flex items-center gap-0.5">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`h-3.5 w-3.5 ${
                        i < item.rating ? "fill-amber-400 text-amber-400" : "text-zinc-200"
                      }`}
                    />
                  ))}
                </div>
              )}
              <div className="flex items-center gap-3 pt-2 border-t border-zinc-50">
                {showAvatar && item.avatar && (
                  <img
                    src={optimizeImageUrl(item.avatar, 48)}
                    alt={item.name || ""}
                    className="h-9 w-9 rounded-full object-cover shrink-0"
                    loading="lazy"
                  />
                )}
                {showAvatar && !item.avatar && (
                  <div
                    className="h-9 w-9 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
                    style={{ backgroundColor: accentColor }}
                  >
                    {(item.name || "?")[0]?.toUpperCase()}
                  </div>
                )}
                <div>
                  <p className="text-sm font-semibold text-zinc-900">{item.name || ""}</p>
                  {showRole && item.role && (
                    <p className="text-[11px] text-zinc-400">{item.role}</p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ========================================
// 9. REVIEWS
// ========================================

function ReviewsBlock({ props, customization }: { props: Record<string, any>; customization: any }) {
  const { title = "Avaliações" } = props;
  const accentColor = customization?.accentColor || "#FF6B6B";

  return (
    <section className="py-8 md:py-12">
      <div className="store-container">
        <div className="text-center mb-6">
          <h2 className="text-xl md:text-2xl font-black text-zinc-900">{title}</h2>
        </div>
        <div className="flex flex-col items-center gap-4 py-12 bg-zinc-50 rounded-xl">
          <MessageSquare className="h-10 w-10 text-zinc-300" />
          <p className="text-sm text-zinc-500 font-medium">Avaliações dos clientes</p>
          <p className="text-xs text-zinc-400">Em breve</p>
        </div>
      </div>
    </section>
  );
}

// ========================================
// 10. SOCIAL PROOF → invisible placeholder
// ========================================

function SocialProofBlock() {
  // Social proof popup — rendered as invisible placeholder
  return null;
}

// ========================================
// 11. RICH TEXT
// ========================================

function RichTextBlock({ props, customization }: { props: Record<string, any>; customization: any }) {
  const { content = "", textAlign = "left", maxWidth, padding } = props;

  return (
    <section className="py-6 md:py-8">
      <div
        className="store-container prose prose-zinc max-w-none"
        style={{
          textAlign: textAlign as any,
          maxWidth: maxWidth || undefined,
          padding: padding || undefined,
        }}
      >
        {content && (
          <div dangerouslySetInnerHTML={{ __html: content }} />
        )}
      </div>
    </section>
  );
}

// ========================================
// 12. IMAGE GALLERY
// ========================================

function ImageGalleryBlock({ props, customization }: { props: Record<string, any>; customization: any }) {
  const {
    images = [],
    columns = 3,
  } = props;

  const cols = Math.min(Math.max(columns, 2), 6);

  if (!images || images.length === 0) return null;

  const gridColsClass = {
    2: "grid-cols-2",
    3: "grid-cols-2 sm:grid-cols-3",
    4: "grid-cols-2 sm:grid-cols-3 md:grid-cols-4",
    5: "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5",
    6: "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6",
  }[cols] || "grid-cols-2 sm:grid-cols-3";

  return (
    <section className="py-8 md:py-12">
      <div className="store-container">
        <div className={`grid ${gridColsClass} gap-2 md:gap-3`}>
          {images.map((img: any, idx: number) => {
            const url = typeof img === "string" ? img : img.url || "";
            const alt = typeof img === "string" ? "" : img.alt || "";
            const caption = typeof img === "string" ? "" : img.caption || "";

            return (
              <div key={idx} className="group relative overflow-hidden rounded-xl bg-zinc-100 aspect-square">
                {url ? (
                  <img
                    src={optimizeImageUrl(url, 400)}
                    alt={alt}
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                ) : (
                  <div className="h-full w-full flex items-center justify-center">
                    <ImageIcon className="h-8 w-8 text-zinc-300" />
                  </div>
                )}
                {caption && (
                  <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/50 to-transparent p-3">
                    <span className="text-white text-xs font-medium">{caption}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// ========================================
// 13. VIDEO EMBED
// ========================================

function VideoEmbedBlock({ props, customization }: { props: Record<string, any>; customization: any }) {
  const {
    url = "",
    aspectRatio = "16/9",
    title = "Vídeo",
  } = props;

  const embedUrl = getVideoEmbedUrl(url);

  if (!embedUrl) {
    return (
      <section className="py-8 md:py-12">
        <div className="store-container">
          <div
            className="bg-zinc-100 rounded-xl flex items-center justify-center"
            style={{ aspectRatio }}
          >
            <div className="flex flex-col items-center gap-2 text-zinc-400">
              <Play className="h-10 w-10" />
              <span className="text-sm font-medium">Vídeo indisponível</span>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-8 md:py-12">
      <div className="store-container">
        <div
          className="relative w-full overflow-hidden rounded-xl bg-black"
          style={{ aspectRatio }}
        >
          <iframe
            src={embedUrl}
            title={title}
            className="absolute inset-0 h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            loading="lazy"
          />
        </div>
      </div>
    </section>
  );
}

// ========================================
// 14. FAQ
// ========================================

function FaqBlock({ props, customization }: { props: Record<string, any>; customization: any }) {
  const {
    title = "Perguntas Frequentes",
    subtitle = "",
    items = [],
  } = props;

  const accentColor = customization?.accentColor || "#FF6B6B";
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  if (!items || items.length === 0) return null;

  return (
    <section className="py-8 md:py-12">
      <div className="store-container">
        {(title || subtitle) && (
          <div className="text-center mb-6 md:mb-8">
            {title && <h2 className="text-xl md:text-2xl font-black text-zinc-900">{title}</h2>}
            {subtitle && <p className="text-sm text-zinc-500 mt-1.5 max-w-md mx-auto">{subtitle}</p>}
          </div>
        )}
        <div className="max-w-2xl mx-auto space-y-2">
          {items.map((item: any, idx: number) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={idx}
                className="bg-white rounded-xl border border-zinc-100 overflow-hidden"
              >
                <button
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between gap-3 p-4 md:p-5 text-left"
                >
                  <span className="text-sm md:text-base font-semibold text-zinc-900">{item.question || item.title || ""}</span>
                  <ChevronDown
                    className={`h-4 w-4 text-zinc-400 shrink-0 transition-transform duration-200 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                <div
                  className={`overflow-hidden transition-all duration-200 ${
                    isOpen ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
                  }`}
                >
                  <div className="px-4 pb-4 md:px-5 md:pb-5 text-sm text-zinc-600 leading-relaxed">
                    {item.answer || item.content || ""}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// ========================================
// 15. CTA
// ========================================

function CtaBlock({ props, customization }: { props: Record<string, any>; customization: any }) {
  const {
    title = "",
    subtitle = "",
    ctaText = "",
    ctaLink = "",
    style: ctaStyle = "centered",
    bgColor,
    textColor,
    bgImage,
  } = props;

  const accentColor = customization?.accentColor || "#FF6B6B";
  const bgColorValue = bgColor || accentColor;
  const textColorValue = textColor || "#ffffff";

  if (ctaStyle === "split") {
    return (
      <section className="py-8 md:py-12">
        <div className="store-container">
          <div className="flex flex-col md:flex-row items-center gap-6 md:gap-10 rounded-2xl overflow-hidden">
            <div className="w-full md:w-1/2 flex flex-col gap-4 p-6 md:p-10 items-center md:items-start text-center md:text-left">
              {title && <h2 className="text-2xl md:text-3xl font-black text-zinc-900">{title}</h2>}
              {subtitle && <p className="text-sm text-zinc-500 leading-relaxed max-w-md">{subtitle}</p>}
              {ctaText && (
                <a
                  href={ctaLink || "#"}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-bold text-white transition-all hover:opacity-90"
                  style={{ backgroundColor: accentColor }}
                >
                  {ctaText}
                  <ArrowRight className="h-4 w-4" />
                </a>
              )}
            </div>
            <div className="w-full md:w-1/2 aspect-video md:aspect-auto md:h-full relative overflow-hidden">
              {bgImage ? (
                <img
                  src={optimizeImageUrl(bgImage, 800)}
                  alt={title || "CTA"}
                  className="h-full w-full object-cover min-h-[200px]"
                  loading="lazy"
                />
              ) : (
                <div
                  className="h-full min-h-[200px] flex items-center justify-center"
                  style={{ backgroundColor: bgColorValue }}
                >
                  <ShoppingBag className="h-12 w-12" style={{ color: textColorValue, opacity: 0.3 }} />
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (ctaStyle === "banner") {
    return (
      <section className="relative overflow-hidden py-12 md:py-16">
        {bgImage && (
          <img
            src={optimizeImageUrl(bgImage, 1400)}
            alt={title || "CTA"}
            className="absolute inset-0 h-full w-full object-cover"
            loading="lazy"
          />
        )}
        <div className="absolute inset-0" style={{ backgroundColor: bgColorValue, opacity: bgImage ? 0.8 : 1 }} />
        <div className="relative z-10 store-container flex flex-col items-center text-center gap-4">
          {title && <h2 className="text-2xl md:text-4xl font-black" style={{ color: textColorValue }}>{title}</h2>}
          {subtitle && <p className="text-sm md:text-base max-w-md" style={{ color: textColorValue, opacity: 0.85 }}>{subtitle}</p>}
          {ctaText && (
            <a
              href={ctaLink || "#"}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-bold bg-white text-zinc-900 hover:bg-zinc-100 transition-colors mt-2"
            >
              {ctaText}
              <ArrowRight className="h-4 w-4" />
            </a>
          )}
        </div>
      </section>
    );
  }

  if (ctaStyle === "minimal") {
    return (
      <section className="py-6 md:py-8">
        <div className="store-container flex flex-col sm:flex-row items-center justify-between gap-4 p-6 rounded-xl bg-zinc-50">
          <div className="text-center sm:text-left">
            {title && <h3 className="text-lg font-bold text-zinc-900">{title}</h3>}
            {subtitle && <p className="text-sm text-zinc-500 mt-0.5">{subtitle}</p>}
          </div>
          {ctaText && (
            <a
              href={ctaLink || "#"}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold text-white transition-all hover:opacity-90 shrink-0"
              style={{ backgroundColor: accentColor }}
            >
              {ctaText}
              <ArrowRight className="h-4 w-4" />
            </a>
          )}
        </div>
      </section>
    );
  }

  // Default: centered
  return (
    <section
      className="py-10 md:py-14"
      style={{ backgroundColor: bgColorValue, color: textColorValue }}
    >
      <div className="store-container flex flex-col items-center text-center gap-4">
        {title && <h2 className="text-2xl md:text-4xl font-black">{title}</h2>}
        {subtitle && <p className="text-sm md:text-base max-w-md opacity-85">{subtitle}</p>}
        {ctaText && (
          <a
            href={ctaLink || "#"}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-bold bg-white text-zinc-900 hover:bg-zinc-100 transition-colors mt-2"
          >
            {ctaText}
            <ArrowRight className="h-4 w-4" />
          </a>
        )}
      </div>
    </section>
  );
}

// ========================================
// 16. SPACER
// ========================================

function SpacerBlock({ props }: { props: Record<string, any> }) {
  const { height = 40, showDivider = false } = props;

  return (
    <div style={{ height: `${Math.max(8, height)}px` }} className="relative">
      {showDivider && (
        <div className="absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 w-full max-w-xl px-8">
          <hr className="border-zinc-200" />
        </div>
      )}
    </div>
  );
}

// ========================================
// 17. COLUMNS
// ========================================

function ColumnsBlock({ props, customization }: { props: Record<string, any>; customization: any }) {
  const {
    title = "",
    subtitle = "",
    columns = 2,
    gap = 4,
    items = [],
  } = props;

  const accentColor = customization?.accentColor || "#FF6B6B";
  const cols = Math.min(Math.max(columns, 1), 4);

  const gridColsClass = {
    1: "grid-cols-1",
    2: "grid-cols-1 md:grid-cols-2",
    3: "grid-cols-1 md:grid-cols-2 lg:grid-cols-3",
    4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
  }[cols] || "grid-cols-1 md:grid-cols-2";

  const gapClass = {
    2: "gap-2",
    3: "gap-3",
    4: "gap-4",
    6: "gap-6",
    8: "gap-8",
  }[gap] || "gap-4";

  const hasItems = items && items.length > 0;

  return (
    <section className="py-6 md:py-8">
      <div className="store-container">
        {(title || subtitle) && (
          <div className="text-center mb-6 md:mb-8">
            {title && <h2 className="text-xl md:text-2xl font-black text-zinc-900">{title}</h2>}
            {subtitle && <p className="text-sm text-zinc-500 mt-1.5 max-w-md mx-auto">{subtitle}</p>}
          </div>
        )}
        <div className={`grid ${gridColsClass} ${gapClass}`}>
          {hasItems ? (
            items.map((item: any, idx: number) => (
              <div key={idx} className="min-h-[60px]">
                {item.content ? (
                  <div
                    className="prose prose-zinc max-w-none"
                    dangerouslySetInnerHTML={{ __html: item.content }}
                  />
                ) : (
                  <div className="p-4 rounded-xl bg-zinc-50 border border-dashed border-zinc-200 flex items-center justify-center min-h-[60px]">
                    <span className="text-xs text-zinc-400">Coluna {idx + 1}</span>
                  </div>
                )}
              </div>
            ))
          ) : (
            Array.from({ length: cols }).map((_, idx) => (
              <div key={idx} className="min-h-[60px] p-4 rounded-xl bg-zinc-50 border border-dashed border-zinc-200 flex items-center justify-center">
                <span className="text-xs text-zinc-400">Coluna {idx + 1}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}

// ========================================
// 18. TABS
// ========================================

function TabsBlock({ props, customization }: { props: Record<string, any>; customization: any }) {
  const {
    title = "",
    subtitle = "",
    tabs = [],
    style: tabsStyle = "underline",
  } = props;

  const accentColor = customization?.accentColor || "#FF6B6B";
  const [activeTab, setActiveTab] = useState(0);

  if (!tabs || tabs.length === 0) return null;

  const renderTabButton = (tab: any, idx: number) => {
    const label = tab.label || tab.title || `Aba ${idx + 1}`;
    const isActive = activeTab === idx;

    if (tabsStyle === "pill") {
      return (
        <button
          key={idx}
          onClick={() => setActiveTab(idx)}
          className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-all ${
            isActive
              ? "text-white shadow-sm"
              : "text-zinc-500 hover:text-zinc-700 bg-zinc-100 hover:bg-zinc-200"
          }`}
          style={isActive ? { backgroundColor: accentColor } : undefined}
        >
          {label}
        </button>
      );
    }

    if (tabsStyle === "card") {
      return (
        <button
          key={idx}
          onClick={() => setActiveTab(idx)}
          className={`px-5 py-2.5 rounded-lg text-sm font-semibold whitespace-nowrap transition-all border ${
            isActive
              ? "bg-white border-zinc-200 text-zinc-900 shadow-sm"
              : "bg-transparent border-transparent text-zinc-400 hover:text-zinc-600 hover:bg-zinc-50"
          }`}
        >
          {label}
        </button>
      );
    }

    // Default: underline
    return (
      <button
        key={idx}
        onClick={() => setActiveTab(idx)}
        className={`px-4 py-2.5 text-sm font-semibold whitespace-nowrap transition-colors relative ${
          isActive ? "text-zinc-900" : "text-zinc-400 hover:text-zinc-600"
        }`}
      >
        {label}
        {isActive && (
          <div
            className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full"
            style={{ backgroundColor: accentColor }}
          />
        )}
      </button>
    );
  };

  return (
    <section className="py-8 md:py-12">
      <div className="store-container">
        {(title || subtitle) && (
          <div className="text-center mb-6 md:mb-8">
            {title && <h2 className="text-xl md:text-2xl font-black text-zinc-900">{title}</h2>}
            {subtitle && <p className="text-sm text-zinc-500 mt-1.5 max-w-md mx-auto">{subtitle}</p>}
          </div>
        )}
        {/* Tab navigation */}
        <div className={`flex items-center gap-1 overflow-x-auto scrollbar-hide mb-6 ${
          tabsStyle === "underline" ? "border-b border-zinc-200" : ""
        }`}>
          {tabs.map(renderTabButton)}
        </div>
        {/* Tab content */}
        <div className="min-h-[120px]">
          {tabs[activeTab]?.content && (
            <div
              className="prose prose-zinc max-w-none"
              dangerouslySetInnerHTML={{ __html: tabs[activeTab].content }}
            />
          )}
        </div>
      </div>
    </section>
  );
}

// ========================================
// 19. FOOTER → null (handled elsewhere)
// ========================================

// Skipped — existing Footer component handles this

// ========================================
// 20. CUSTOM HTML
// ========================================

function CustomHtmlBlock({ props }: { props: Record<string, any> }) {
  const { html = "", css = "", js = "" } = props;

  useEffect(() => {
    if (!js) return;
    const script = document.createElement("script");
    script.textContent = js;
    document.body.appendChild(script);
    return () => {
      script.remove();
    };
  }, [js]);

  return (
    <section>
      {css && <style>{css}</style>}
      {html && <div dangerouslySetInnerHTML={{ __html: html }} />}
    </section>
  );
}

// ========================================
// 21. INSTAGRAM FEED
// ========================================

function InstagramFeedBlock({ props, customization }: { props: Record<string, any>; customization: any }) {
  const {
    title = "Siga-nos no Instagram",
    subtitle = "",
    username = customization?.instagram || "",
    posts = [],
    columns = 3,
  } = props;

  const accentColor = customization?.accentColor || "#FF6B6B";
  const cols = Math.min(Math.max(columns, 2), 6);

  const gridColsClass = {
    2: "grid-cols-2",
    3: "grid-cols-3",
    4: "grid-cols-2 sm:grid-cols-4",
    5: "grid-cols-3 sm:grid-cols-5",
    6: "grid-cols-3 sm:grid-cols-6",
  }[cols] || "grid-cols-3";

  const hasPosts = posts && posts.length > 0;

  return (
    <section className="py-8 md:py-12">
      <div className="store-container">
        <div className="flex flex-col items-center text-center gap-4">
          <Instagram className="h-8 w-8" style={{ color: accentColor }} />
          {title && <h2 className="text-xl md:text-2xl font-black text-zinc-900">{title}</h2>}
          {subtitle && <p className="text-sm text-zinc-500 max-w-md">{subtitle}</p>}
          {username && (
            <a
              href={`https://instagram.com/${username.replace("@", "")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm font-semibold hover:opacity-80 transition-opacity"
              style={{ color: accentColor }}
            >
              @{username.replace("@", "")}
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
          {/* Posts grid */}
          <div className={`grid ${gridColsClass} gap-1.5 md:gap-2 w-full max-w-lg mt-2`}>
            {hasPosts ? (
              posts.map((post: any, idx: number) => {
                const image = post.image || post.imageUrl || post.thumbnail || "";
                const link = post.link || post.url || "";
                const likes = post.likes || 0;
                const Wrapper = link ? "a" : "div";
                const wrapperProps = link ? { href: link, target: "_blank", rel: "noopener noreferrer" } : {};
                return (
                  <Wrapper key={idx} {...(wrapperProps as any)} className="group relative overflow-hidden rounded-lg bg-zinc-100 aspect-square">
                    {image ? (
                      <img
                        src={optimizeImageUrl(image, 300)}
                        alt={`Post ${idx + 1}`}
                        className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                        loading="lazy"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center">
                        <ImageIcon className="h-5 w-5 text-zinc-300" />
                      </div>
                    )}
                    {likes > 0 && (
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors duration-300 flex items-center justify-center opacity-0 group-hover:opacity-100">
                        <span className="flex items-center gap-1 text-white text-xs font-bold">
                          <Heart className="h-3.5 w-3.5 fill-white" />
                          {likes}
                        </span>
                      </div>
                    )}
                  </Wrapper>
                );
              })
            ) : (
              [...Array(6)].map((_, i) => (
                <div
                  key={i}
                  className="aspect-square rounded-lg bg-zinc-100 flex items-center justify-center"
                >
                  <ImageIcon className="h-5 w-5 text-zinc-300" />
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

// ========================================
// 22. NEWSLETTER
// ========================================

function NewsletterBlock({ props, customization }: { props: Record<string, any>; customization: any }) {
  const {
    title = "Receba nossas novidades",
    subtitle = "",
    placeholder = "Seu melhor email",
    buttonText = "Inscrever-se",
    style: newsStyle = "centered",
    bgColor,
    textColor,
    bgImage,
    showIcon = true,
    showDisclaimer = true,
    disclaimer = "Prometemos não enviar spam.",
  } = props;

  const accentColor = customization?.accentColor || "#FF6B6B";
  const bgColorValue = bgColor || undefined;
  const textColorValue = textColor || undefined;

  const inputClass = "flex-1 px-4 py-3 rounded-full text-sm border border-zinc-200 focus:outline-none focus:border-zinc-400 bg-white text-zinc-900 placeholder-zinc-400";
  const btnClass = "px-6 py-3 rounded-full text-sm font-bold text-white transition-all hover:opacity-90 shrink-0";

  if (newsStyle === "card") {
    return (
      <section className="py-8 md:py-12">
        <div className="store-container">
          <div className="max-w-md mx-auto bg-white rounded-2xl border border-zinc-100 shadow-lg p-6 md:p-8 flex flex-col items-center text-center gap-4">
            {showIcon && (
              <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ backgroundColor: `${accentColor}15` }}>
                <Mail className="h-5 w-5" style={{ color: accentColor }} />
              </div>
            )}
            {title && <h2 className="text-xl md:text-2xl font-black text-zinc-900">{title}</h2>}
            {subtitle && <p className="text-sm text-zinc-500 max-w-sm">{subtitle}</p>}
            <div className="flex gap-2 w-full mt-1">
              <input type="email" placeholder={placeholder} className={inputClass} />
              <button className={btnClass} style={{ backgroundColor: accentColor }}>{buttonText}</button>
            </div>
            {showDisclaimer && disclaimer && <p className="text-xs text-zinc-400">{disclaimer}</p>}
          </div>
        </div>
      </section>
    );
  }

  if (newsStyle === "split") {
    return (
      <section className="py-8 md:py-12">
        <div className="store-container">
          <div className="flex flex-col md:flex-row items-center gap-6 md:gap-10 p-6 md:p-10 rounded-2xl bg-zinc-50">
            <div className="flex-1 text-center md:text-left">
              {showIcon && <Mail className="h-8 w-8 mb-3 mx-auto md:mx-0" style={{ color: accentColor }} />}
              {title && <h2 className="text-xl md:text-2xl font-black text-zinc-900">{title}</h2>}
              {subtitle && <p className="text-sm text-zinc-500 mt-1.5 max-w-md">{subtitle}</p>}
            </div>
            <div className="w-full md:w-auto flex gap-2 max-w-md">
              <input type="email" placeholder={placeholder} className={inputClass} />
              <button className={btnClass} style={{ backgroundColor: accentColor }}>{buttonText}</button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (newsStyle === "banner") {
    return (
      <section className="relative overflow-hidden py-12 md:py-16" style={{ backgroundColor: bgColorValue, color: textColorValue }}>
        {bgImage && <img src={optimizeImageUrl(bgImage, 1400)} alt="" className="absolute inset-0 h-full w-full object-cover" loading="lazy" />}
        {bgImage && <div className="absolute inset-0 bg-black/50" />}
        <div className="relative z-10 store-container flex flex-col items-center text-center gap-4">
          {showIcon && <Mail className="h-8 w-8" style={{ color: accentColor }} />}
          {title && <h2 className="text-2xl md:text-3xl font-black">{title}</h2>}
          {subtitle && <p className="text-sm max-w-md opacity-80">{subtitle}</p>}
          <div className="flex gap-2 w-full max-w-md mt-2">
            <input type="email" placeholder={placeholder} className="flex-1 px-4 py-3 rounded-full text-sm border-0 focus:outline-none bg-white/90 text-zinc-900 placeholder-zinc-400" />
            <button className="px-6 py-3 rounded-full text-sm font-bold bg-white text-zinc-900 hover:bg-zinc-100 transition-colors shrink-0">{buttonText}</button>
          </div>
          {showDisclaimer && disclaimer && <p className="text-xs opacity-60 mt-1">{disclaimer}</p>}
        </div>
      </section>
    );
  }

  if (newsStyle === "inline") {
    return (
      <section className="py-6 md:py-8">
        <div className="store-container">
          <div className="flex flex-col sm:flex-row items-center gap-3 p-4 rounded-xl bg-zinc-50">
            {title && <span className="text-sm font-bold text-zinc-900 shrink-0">{title}</span>}
            <div className="flex gap-2 flex-1 w-full">
              <input type="email" placeholder={placeholder} className="flex-1 px-4 py-2.5 rounded-full text-sm border border-zinc-200 focus:outline-none bg-white text-zinc-900 placeholder-zinc-400" />
              <button className={btnClass} style={{ backgroundColor: accentColor }}>{buttonText}</button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (newsStyle === "compact") {
    return (
      <section className="py-6 md:py-8">
        <div className="store-container flex flex-col items-center text-center gap-3">
          {title && <h3 className="text-lg font-bold text-zinc-900">{title}</h3>}
          <div className="flex gap-2 w-full max-w-sm">
            <input type="email" placeholder={placeholder} className="flex-1 px-4 py-2.5 rounded-full text-sm border border-zinc-200 focus:outline-none bg-white text-zinc-900 placeholder-zinc-400" />
            <button className={btnClass} style={{ backgroundColor: accentColor }}>{buttonText}</button>
          </div>
          {showDisclaimer && disclaimer && <p className="text-xs text-zinc-400">{disclaimer}</p>}
        </div>
      </section>
    );
  }

  // Default: centered
  return (
    <section className="py-10 md:py-14 bg-zinc-50">
      <div className="store-container flex flex-col items-center text-center gap-4">
        {showIcon && <Mail className="h-8 w-8" style={{ color: accentColor }} />}
        {title && <h2 className="text-xl md:text-2xl font-black text-zinc-900">{title}</h2>}
        {subtitle && <p className="text-sm text-zinc-500 max-w-md">{subtitle}</p>}
        <div className="flex gap-2 w-full max-w-md mt-2">
          <input type="email" placeholder={placeholder} className={inputClass} />
          <button className={btnClass} style={{ backgroundColor: accentColor }}>{buttonText}</button>
        </div>
        {showDisclaimer && disclaimer && <p className="text-xs text-zinc-400">{disclaimer}</p>}
      </div>
    </section>
  );
}

// ========================================
// 23. COUNTDOWN
// ========================================

function CountdownBlock({ props, customization }: { props: Record<string, any>; customization: any }) {
  const {
    targetDate = "",
    title = "",
    subtitle = "",
    style: countdownStyle = "standard",
    showDays = true,
    showHours = true,
    showMinutes = true,
    showSeconds = true,
    showLabels = true,
    expiredMessage = "Promoção encerrada!",
    bgColor,
    textColor,
  } = props;

  const accentColor = customization?.accentColor || "#FF6B6B";
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const target = targetDate ? new Date(targetDate).getTime() : 0;
  const diff = Math.max(0, target - now);
  const isExpired = diff <= 0;

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((diff % (1000 * 60)) / 1000);

  const unitStyle = countdownStyle === "cards"
    ? "bg-white rounded-xl border border-zinc-100 shadow-sm p-3 md:p-4 min-w-[60px] md:min-w-[72px]"
    : countdownStyle === "circular"
    ? "relative flex flex-col items-center"
    : "flex flex-col items-center";

  const numberClass = countdownStyle === "minimal"
    ? "text-2xl md:text-4xl font-black tabular-nums"
    : "text-3xl md:text-5xl font-black tabular-nums";

  const renderUnit = (value: number, label: string, show: boolean) => {
    if (!show) return null;
    return (
      <div className={unitStyle}>
        <span className={numberClass} style={{ color: textColor || (countdownStyle !== "cards" ? "#ffffff" : undefined) }}>
          {String(value).padStart(2, "0")}
        </span>
        {showLabels && <span className="text-[10px] md:text-xs font-medium mt-1 opacity-60 uppercase tracking-wider">{label}</span>}
      </div>
    );
  };

  if (isExpired) {
    return (
      <section className="py-8 md:py-12" style={{ backgroundColor: bgColor || accentColor }}>
        <div className="store-container flex flex-col items-center text-center gap-3">
          <Clock className="h-8 w-8 text-white/50" />
          <p className="text-lg md:text-xl font-bold text-white">{expiredMessage}</p>
        </div>
      </section>
    );
  }

  return (
    <section className="py-10 md:py-14" style={{ backgroundColor: bgColor || accentColor, color: textColor || "#ffffff" }}>
      <div className="store-container flex flex-col items-center text-center gap-4">
        {title && <h2 className="text-xl md:text-2xl font-black">{title}</h2>}
        {subtitle && <p className="text-sm opacity-80 max-w-md">{subtitle}</p>}
        <div className="flex items-center gap-3 md:gap-4 mt-2">
          {renderUnit(days, "Dias", showDays)}
          {showDays && showHours && <span className="text-2xl font-bold opacity-40">:</span>}
          {renderUnit(hours, "Horas", showHours)}
          {showHours && showMinutes && <span className="text-2xl font-bold opacity-40">:</span>}
          {renderUnit(minutes, "Min", showMinutes)}
          {showMinutes && showSeconds && <span className="text-2xl font-bold opacity-40">:</span>}
          {renderUnit(seconds, "Seg", showSeconds)}
        </div>
      </div>
    </section>
  );
}

// ========================================
// 24. BRANDS CAROUSEL
// ========================================

function BrandsCarouselBlock({ props, customization }: { props: Record<string, any>; customization: any }) {
  const {
    title = "",
    subtitle = "",
    logos = [],
    columns = 6,
    style: brandsStyle = "grid",
    grayscale = true,
  } = props;

  const accentColor = customization?.accentColor || "#FF6B6B";
  const cols = Math.min(Math.max(columns, 2), 8);

  if (!logos || logos.length === 0) return null;

  const gridColsClass = {
    2: "grid-cols-2",
    3: "grid-cols-3",
    4: "grid-cols-2 sm:grid-cols-4",
    5: "grid-cols-3 sm:grid-cols-5",
    6: "grid-cols-3 sm:grid-cols-4 md:grid-cols-6",
    8: "grid-cols-4 sm:grid-cols-6 md:grid-cols-8",
  }[cols] || "grid-cols-3 sm:grid-cols-4 md:grid-cols-6";

  const resolveLogo = (logo: any) => {
    if (typeof logo === "string") {
      return { url: logo, name: "", link: "" };
    }
    return {
      url: logo.url || logo.image || "",
      name: logo.name || "",
      link: logo.url || logo.link || "",
    };
  };

  const renderLogoItem = (logo: any, idx: number, isAnimated: boolean = false) => {
    const { url, name, link } = resolveLogo(logo);
    const inner = url ? (
      <img src={optimizeImageUrl(url, 120)} alt={name} className={`h-full w-auto object-contain max-w-[120px] ${grayscale ? "grayscale opacity-50 hover:grayscale-0 hover:opacity-100" : ""} transition-all duration-300`} loading="lazy" />
    ) : (
      <span className="text-sm font-bold text-zinc-300">{name || "Brand"}</span>
    );
    const wrapperClass = isAnimated
      ? "flex-shrink-0 mx-6 md:mx-10 flex items-center justify-center h-12 md:h-16"
      : "flex items-center justify-center h-12 md:h-16";

    if (link && !isAnimated) {
      return (
        <a key={idx} href={link} target="_blank" rel="noopener noreferrer" className={wrapperClass}>
          {inner}
        </a>
      );
    }
    return (
      <div key={idx} className={wrapperClass}>
        {inner}
      </div>
    );
  };

  if (brandsStyle === "ticker" || brandsStyle === "carousel") {
    return (
      <section className="py-8 md:py-12 overflow-hidden">
        <div className="store-container mb-6">
          {(title || subtitle) && (
            <div className="text-center">
              {title && <h2 className="text-xl md:text-2xl font-black text-zinc-900">{title}</h2>}
              {subtitle && <p className="text-sm text-zinc-500 mt-1.5 max-w-md mx-auto">{subtitle}</p>}
            </div>
          )}
        </div>
        <div className="relative overflow-hidden">
          <div className="flex animate-marquee" style={{ animation: "marquee 20s linear infinite" }}>
            {[...logos, ...logos].map((logo: any, idx: number) => renderLogoItem(logo, idx, true))}
          </div>
          <style>{`@keyframes marquee { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }`}</style>
        </div>
      </section>
    );
  }

  // Default: grid
  return (
    <section className="py-8 md:py-12">
      <div className="store-container">
        {(title || subtitle) && (
          <div className="text-center mb-6 md:mb-8">
            {title && <h2 className="text-xl md:text-2xl font-black text-zinc-900">{title}</h2>}
            {subtitle && <p className="text-sm text-zinc-500 mt-1.5 max-w-md mx-auto">{subtitle}</p>}
          </div>
        )}
        <div className={`grid ${gridColsClass} gap-4 md:gap-6`}>
          {logos.map((logo: any, idx: number) => renderLogoItem(logo, idx, false))}
        </div>
      </div>
    </section>
  );
}

// ========================================
// 25. MAP
// ========================================

function MapBlock({ props, customization }: { props: Record<string, any>; customization: any }) {
  const {
    title = "Nossa Localização",
    address = "",
    phone = "",
    email = "",
    hours = "",
    embedUrl = "",
    layout: mapLayout = "full",
    showMap = true,
    showContact = true,
    mapHeight = "400px",
  } = props;

  const accentColor = customization?.accentColor || "#FF6B6B";

  return (
    <section className="py-8 md:py-12">
      <div className="store-container">
        {title && <h2 className="text-xl md:text-2xl font-black text-zinc-900 text-center mb-6 md:mb-8">{title}</h2>}
        <div className={`flex flex-col ${mapLayout === "split" ? "md:flex-row" : ""} gap-6`}>
          {showMap && embedUrl && (
            <div className={`${mapLayout === "split" ? "w-full md:w-1/2" : "w-full"}`}>
              <iframe
                src={embedUrl}
                className="w-full rounded-xl border-0"
                style={{ height: mapHeight }}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="Mapa"
              />
            </div>
          )}
          {showContact && (
            <div className={`${mapLayout === "split" ? "w-full md:w-1/2" : "w-full max-w-md mx-auto"} flex flex-col gap-4`}>
              {address && (
                <div className="flex items-start gap-3">
                  <MapPin className="h-5 w-5 shrink-0 mt-0.5" style={{ color: accentColor }} />
                  <p className="text-sm text-zinc-600">{address}</p>
                </div>
              )}
              {phone && (
                <div className="flex items-center gap-3">
                  <Phone className="h-5 w-5 shrink-0" style={{ color: accentColor }} />
                  <p className="text-sm text-zinc-600">{phone}</p>
                </div>
              )}
              {email && (
                <div className="flex items-center gap-3">
                  <Mail className="h-5 w-5 shrink-0" style={{ color: accentColor }} />
                  <p className="text-sm text-zinc-600">{email}</p>
                </div>
              )}
              {hours && (
                <div className="flex items-center gap-3">
                  <Clock className="h-5 w-5 shrink-0" style={{ color: accentColor }} />
                  <p className="text-sm text-zinc-600">{hours}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

// ========================================
// 26. PRICING
// ========================================

function PricingBlock({ props, customization }: { props: Record<string, any>; customization: any }) {
  const {
    title = "",
    subtitle = "",
    plans = [],
    columns = 3,
    style: pricingStyle = "cards",
    showHighlight = true,
    highlightLabel = "Mais Popular",
  } = props;

  const accentColor = customization?.accentColor || "#FF6B6B";
  const cols = Math.min(Math.max(columns, 2), 4);

  if (!plans || plans.length === 0) return null;

  const gridColsClass = {
    2: "grid-cols-1 sm:grid-cols-2",
    3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
    4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
  }[cols] || "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";

  return (
    <section className="py-8 md:py-12">
      <div className="store-container">
        {(title || subtitle) && (
          <div className="text-center mb-6 md:mb-8">
            {title && <h2 className="text-xl md:text-2xl font-black text-zinc-900">{title}</h2>}
            {subtitle && <p className="text-sm text-zinc-500 mt-1.5 max-w-md mx-auto">{subtitle}</p>}
          </div>
        )}
        <div className={`grid ${gridColsClass} gap-4 md:gap-6`}>
          {plans.map((plan: any, idx: number) => {
            const isHighlighted = showHighlight && plan.highlighted;
            return (
              <div
                key={idx}
                className={`relative flex flex-col rounded-2xl p-6 md:p-8 ${
                  isHighlighted
                    ? "bg-zinc-900 text-white border-2 scale-[1.02] shadow-xl"
                    : "bg-white border border-zinc-100 shadow-sm"
                }`}
              >
                {isHighlighted && highlightLabel && (
                  <span
                    className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider text-white"
                    style={{ backgroundColor: accentColor }}
                  >
                    {highlightLabel}
                  </span>
                )}
                <h3 className={`text-lg font-bold ${isHighlighted ? "text-white" : "text-zinc-900"}`}>{plan.name || `Plano ${idx + 1}`}</h3>
                {plan.description && <p className={`text-sm mt-1 ${isHighlighted ? "text-zinc-400" : "text-zinc-500"}`}>{plan.description}</p>}
                <div className="mt-4 flex items-baseline gap-1">
                  {plan.price !== undefined && (
                    <>
                      <span className={`text-3xl md:text-4xl font-black ${isHighlighted ? "text-white" : "text-zinc-900"}`}>{plan.currency || "R$"}{plan.price}</span>
                      {plan.period && <span className={`text-sm ${isHighlighted ? "text-zinc-400" : "text-zinc-500"}`}>/{plan.period}</span>}
                    </>
                  )}
                </div>
                {plan.features && plan.features.length > 0 && (
                  <ul className="mt-6 space-y-2.5 flex-1">
                    {plan.features.map((feature: any, fIdx: number) => (
                      <li key={fIdx} className="flex items-start gap-2.5">
                        <Check className={`h-4 w-4 shrink-0 mt-0.5 ${isHighlighted ? "text-emerald-400" : ""}`} style={!isHighlighted ? { color: accentColor } : undefined} />
                        <span className={`text-sm ${isHighlighted ? "text-zinc-300" : "text-zinc-600"}`}>{typeof feature === "string" ? feature : feature.text || feature.name || ""}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {plan.ctaText && (
                  <a
                    href={plan.ctaLink || "#"}
                    className={`mt-6 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full text-sm font-bold transition-all ${
                      isHighlighted
                        ? "bg-white text-zinc-900 hover:bg-zinc-100"
                        : "text-white hover:opacity-90"
                    }`}
                    style={!isHighlighted ? { backgroundColor: accentColor } : undefined}
                  >
                    {plan.ctaText}
                    <ArrowRight className="h-4 w-4" />
                  </a>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// ========================================
// MAIN BLOCK RENDERER
// ========================================

export default function BlockRenderer({
  sections,
  products,
  categories,
  customization,
  onProductClick,
  onCategoryClick,
}: BlockRendererProps) {
  const renderBlock = (section: PageSection) => {
    const { blockType, resolvedProps, mobileHidden, width } = section;

    const widthClass =
      width === "half"
        ? "max-w-1/2 mx-auto"
        : width === "third"
        ? "max-w-1/3 mx-auto"
        : width === "quarter"
        ? "max-w-1/4 mx-auto"
        : "";

    const mobileClass = mobileHidden ? "hidden md:block" : "";

    let content: React.ReactNode = null;

    switch (blockType) {
      case "announcement-bar":
        content = <AnnouncementBarBlock props={resolvedProps} customization={customization} />;
        break;

      case "header":
        // Handled by existing Header component
        return null;

      case "hero-banner":
        content = <HeroBannerBlock props={resolvedProps} customization={customization} />;
        break;

      case "banner-strip":
        content = <BannerStripBlock props={resolvedProps} customization={customization} />;
        break;

      case "products-grid":
        content = (
          <ProductsGridBlock
            props={resolvedProps}
            products={products}
            customization={customization}
            onProductClick={onProductClick}
          />
        );
        break;

      case "product-showcase":
        content = (
          <ProductShowcaseBlock
            props={resolvedProps}
            products={products}
            customization={customization}
            onProductClick={onProductClick}
          />
        );
        break;

      case "categories-grid":
        content = (
          <CategoriesGridBlock
            props={resolvedProps}
            categories={categories}
            customization={customization}
            onCategoryClick={onCategoryClick}
          />
        );
        break;

      case "testimonials":
        content = <TestimonialsBlock props={resolvedProps} customization={customization} />;
        break;

      case "reviews":
        content = <ReviewsBlock props={resolvedProps} customization={customization} />;
        break;

      case "social-proof":
        content = <SocialProofBlock />;
        break;

      case "rich-text":
        content = <RichTextBlock props={resolvedProps} customization={customization} />;
        break;

      case "image-gallery":
        content = <ImageGalleryBlock props={resolvedProps} customization={customization} />;
        break;

      case "video-embed":
        content = <VideoEmbedBlock props={resolvedProps} customization={customization} />;
        break;

      case "faq":
        content = <FaqBlock props={resolvedProps} customization={customization} />;
        break;

      case "cta":
        content = <CtaBlock props={resolvedProps} customization={customization} />;
        break;

      case "spacer":
        content = <SpacerBlock props={resolvedProps} />;
        break;

      case "columns":
        content = <ColumnsBlock props={resolvedProps} customization={customization} />;
        break;

      case "tabs":
        content = <TabsBlock props={resolvedProps} customization={customization} />;
        break;

      case "footer":
        // Handled by existing Footer component
        return null;

      case "custom-html":
        content = <CustomHtmlBlock props={resolvedProps} />;
        break;

      case "instagram-feed":
        content = <InstagramFeedBlock props={resolvedProps} customization={customization} />;
        break;

      case "newsletter":
        content = <NewsletterBlock props={resolvedProps} customization={customization} />;
        break;

      case "countdown":
        content = <CountdownBlock props={resolvedProps} customization={customization} />;
        break;

      case "brands-carousel":
        content = <BrandsCarouselBlock props={resolvedProps} customization={customization} />;
        break;

      case "map":
        content = <MapBlock props={resolvedProps} customization={customization} />;
        break;

      case "pricing":
        content = <PricingBlock props={resolvedProps} customization={customization} />;
        break;

      default:
        // Unknown block type — render nothing
        return null;
    }

    if (content === null) return null;

    return (
      <section
        key={section.id}
        data-block={blockType}
        className={`${widthClass} ${mobileClass}`.trim() || undefined}
      >
        {content}
      </section>
    );
  };

  // Sort sections by position, then render each block
  const sorted = useMemo(
    () => [...sections].sort((a, b) => a.position - b.position),
    [sections]
  );

  return <>{sorted.map(renderBlock)}</>;
}
