import * as React from "react";
import { useState, useMemo, useEffect, useCallback, useRef, lazy, Suspense } from "react";
import { Header } from "./Header";
import Search from "lucide-react/dist/esm/icons/search";
import { FilterTags } from "./FilterTags";
import { AnnouncementBar } from "./AnnouncementBar";
import { ProductStories } from "./ProductStories";
import { BannerCarousel } from "./BannerCarousel";
import { ProductCard } from "./ProductCard";
import { OffersSection } from "./OffersSection";
import { NewArrivalsSection } from "./NewArrivalsSection";
import { HomeSkeleton } from "./HomeSkeleton";
import { useHydrateStores } from "../store/useHydrateStores";
import { ProductCardSkeleton } from "./ProductCardSkeleton";
import { fetchStoreFullData, getStoreIdFromUrl } from "../lib/backend";
import type { FrontendCustomization, FrontendProduct, StoreFullData, PageSection, StoreCategory } from "../lib/backend";
import BlockRenderer from "./BlockRenderer";

// ─── Lazy-loaded modals (only needed on user interaction) ──
const ProductModal = lazy(() => import("./ProductModal").then(m => ({ default: m.ProductModal })));
const CategoryModal = lazy(() => import("./CategoryModal").then(m => ({ default: m.CategoryModal })));
const Footer = lazy(() => import("./Footer").then(m => ({ default: m.Footer })));
const SearchScreen = lazy(() => import("./SearchScreen").then(m => ({ default: m.SearchScreen })));

// ─── Smooth infinite scroll with prefetch ───────────────────
const BATCH_SIZE = 4;
const SKELETON_COUNT = 4;
const PREFETCH_THRESHOLD = 0.8;

function useSmoothInfiniteScroll(products: FrontendProduct[], pageSize: number = 8) {
  const [visibleCount, setVisibleCount] = useState(pageSize);
  const targetCountRef = useRef(pageSize);
  const [isRendering, setIsRendering] = useState(false);
  const hasMore = visibleCount < products.length;
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const [newBatchStart, setNewBatchStart] = useState(-1);
  const [showSkeletons, setShowSkeletons] = useState(false);
  const prefetchedRef = useRef(false);

  const visibleProducts = useMemo(() => products.slice(0, visibleCount), [products, visibleCount]);

  const renderBatches = useCallback((
    from: number,
    target: number,
    batchStartIndex: number,
  ) => {
    const next = Math.min(from + BATCH_SIZE, target);
    setVisibleCount(next);
    setNewBatchStart(batchStartIndex);

    if (next < target) {
      requestAnimationFrame(() => renderBatches(next, target, batchStartIndex));
    } else {
      setIsRendering(false);
      setShowSkeletons(false);
      prefetchedRef.current = false;
      setTimeout(() => setNewBatchStart(-1), 500);
    }
  }, []);

  const loadMore = useCallback(() => {
    if (isRendering || !hasMore) return;
    setIsRendering(true);
    setShowSkeletons(true);
    const currentCount = targetCountRef.current;
    const newTarget = Math.min(currentCount + pageSize, products.length);
    targetCountRef.current = newTarget;
    requestAnimationFrame(() => renderBatches(currentCount, newTarget, currentCount));
  }, [isRendering, hasMore, pageSize, products.length, renderBatches]);

  useEffect(() => {
    const initial = Math.min(pageSize, products.length);
    setVisibleCount(initial);
    targetCountRef.current = initial;
    setIsRendering(false);
    setShowSkeletons(false);
    setNewBatchStart(-1);
    prefetchedRef.current = false;
  }, [products, pageSize]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasMore && !isRendering) {
          loadMore();
        }
      },
      { rootMargin: "300px 0px", threshold: 0 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, isRendering, loadMore]);

  useEffect(() => {
    if (!hasMore || isRendering || prefetchedRef.current) return;

    const totalProducts = products.length;
    const currentVisible = visibleCount;
    const remaining = totalProducts - currentVisible;

    if (remaining > 0 && remaining <= totalProducts * (1 - PREFETCH_THRESHOLD)) {
      prefetchedRef.current = true;
      setTimeout(() => {
        if (!isRendering && hasMore) {
          loadMore();
        }
      }, 100);
    }
  }, [visibleCount, hasMore, isRendering, products.length, loadMore]);

  return {
    visibleProducts, hasMore, isRendering, showSkeletons,
    sentinelRef, total: products.length, visible: visibleProducts.length,
    newBatchStart,
  };
}

interface HomeAppProps {
  initialStoreData?: StoreFullData;
  storeId?: string;
  hasFullSSRData?: boolean;
}

export default function HomeApp({ initialStoreData, storeId: propStoreId, hasFullSSRData = true }: HomeAppProps) {
  useHydrateStores();
  // If we have SSR data, start loaded immediately — NO skeleton flash!
  const [loading, setLoading] = useState(!initialStoreData);
  const [storeData, setStoreData] = useState<FrontendCustomization | null>(
    initialStoreData?.customization ?? null
  );
  const [products, setProducts] = useState<FrontendProduct[]>(
    initialStoreData?.products ?? []
  );
  const [sections, setSections] = useState<PageSection[]>(
    initialStoreData?.sections ?? []
  );
  const [hasBlockLayout, setHasBlockLayout] = useState<boolean>(
    initialStoreData?.hasBlockLayout ?? false
  );
  const [categories, setCategories] = useState<StoreCategory[]>(
    initialStoreData?.categories ?? []
  );
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<FrontendProduct | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [activeTag, setActiveTag] = useState("all");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [brandFilter, setBrandFilter] = useState<string | null>(null);
  const [priceFilter, setPriceFilter] = useState<[number, number] | null>(null);

  const storeId = useMemo(() => propStoreId || getStoreIdFromUrl(), [propStoreId]);

  // Prefetch heavy lazy chunks after hydration so first click is instant
  useEffect(() => {
    import("./ProductModal");
    import("./CategoryModal");
    import("./StoryView");
    import("./SearchScreen");
  }, []);

  // Fetch full data after hydration — augment slim SSR data with descriptions & reviews
  // This runs in background and doesn't block rendering
  useEffect(() => {
    if (!storeId) return;
    if (hasFullSSRData && initialStoreData) return; // Already have full data — skip

    let cancelled = false;
    fetchStoreFullData(storeId)
      .then(({ customization, products: fullProducts, sections: newSections, hasBlockLayout: newHasBlockLayout, categories: newCategories }) => {
        if (cancelled) return;
        // Only update if we got data — slim SSR already rendered
        if (fullProducts.length > 0) {
          setProducts(fullProducts);
        }
        if (customization) {
          setStoreData(customization);
        }
        if (newSections && newSections.length > 0) {
          setSections(newSections);
          setHasBlockLayout(newHasBlockLayout);
        }
        if (newCategories && newCategories.length > 0) {
          setCategories(newCategories);
        }
      })
      .catch(() => {
        // Silently fail — slim SSR data is already showing
      });
    return () => { cancelled = true; };
  }, [storeId, hasFullSSRData, initialStoreData]);

  // Client-side data fetch — only if no SSR data at all (fallback)
  useEffect(() => {
    if (initialStoreData) return;

    if (!storeId) {
      setError("Loja não encontrada. Acesse /{storeId} na URL.");
      setLoading(false);
      return;
    }
    let cancelled = false;
    fetchStoreFullData(storeId)
      .then(({ customization, products, sections: newSections, hasBlockLayout: newHasBlockLayout, categories: newCategories }) => {
        if (cancelled) return;
        setStoreData(customization);
        setProducts(products);
        if (newSections) setSections(newSections);
        if (newHasBlockLayout !== undefined) setHasBlockLayout(newHasBlockLayout);
        if (newCategories) setCategories(newCategories);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message || "Erro ao carregar dados da loja");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [storeId, initialStoreData]);

  const c = useMemo(() => storeData || {
    primaryColor: "#000000", secondaryColor: "#666666", accentColor: "#FF6B6B",
    backgroundColor: "#FFFFFF", textColor: "#333333",
    headingFont: "Inter", bodyFont: "Inter",
    layoutStyle: "modern", productCardStyle: "card", productsPerPage: 12,
    showBanner: true, bannerTitle: null, bannerSubtitle: null,
    showFeatured: true, showNewArrivals: true, showCategories: true,
    showReviews: true, showSalesCount: false, customCss: null,
    storeName: "Vitrine", storeDescription: null, ownerName: null,
    ownerAvatarUrl: null, logoUrl: null, bannerUrl: null,
    phone: null, whatsapp: null, instagram: null, facebook: null,
    twitter: null, tiktok: null, website: null, email: null, addressLine: null,
    freeShippingMin: null, acceptPix: true, acceptCreditCard: true,
    acceptBoleto: true, guestCheckout: true, termsUrl: null,
    privacyUrl: null, refundPolicy: null, collections: [],
  }, [storeData]);

  const cssVars = useMemo(() => ({
    "--primary": c.primaryColor,
    "--secondary": c.secondaryColor,
    "--accent": c.accentColor,
    "--background": c.backgroundColor,
    "--text": c.textColor,
  } as React.CSSProperties), [c]);

  useEffect(() => {
    if (!c.customCss) return;
    let el = document.getElementById("custom-store-css");
    if (!el) {
      el = document.createElement("style");
      el.id = "custom-store-css";
      document.head.appendChild(el);
    }
    el.textContent = c.customCss;
    return () => { el?.remove(); };
  }, [c.customCss]);

  // Only load Google Fonts if they differ from default — fully non-blocking
  useEffect(() => {
    const fonts = [c.headingFont, c.bodyFont].filter(f => f && f !== "Inter");
    if (fonts.length === 0) return;
    const loadFonts = () => {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = `https://fonts.googleapis.com/css2?family=${fonts.map(f => `family=${f}:wght@400;500;600;700;800;900`).join("&")}&display=swap`;
      link.media = "print";
      link.onload = () => { link.media = "all"; };
      document.head.appendChild(link);
    };
    if ("requestIdleCallback" in window) {
      (window as any).requestIdleCallback(loadFonts, { timeout: 2000 });
    } else {
      setTimeout(loadFonts, 1500);
    }
  }, [c.headingFont, c.bodyFont]);

  const storyProducts = useMemo(() => products.filter(p => p.isFeatured && p.images?.length).slice(0, 6), [products]);
  const offerProducts = useMemo(() => products.filter(p => p.comparePrice && p.comparePrice > p.price).slice(0, 8), [products]);
  const newProducts = useMemo(() => {
    const explicitNew = products.filter(p => p.isNew);
    return explicitNew.length > 0 ? explicitNew.slice(0, 6) : products.slice(0, 6);
  }, [products]);

  const filteredProducts = useMemo(() => {
    let result = products;

    const q = searchQuery.trim().toLowerCase();
    if (q.length > 0) {
      const normalize = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
      const nq = normalize(q);
      result = result.filter(p => {
        const name = normalize(p.name || "");
        const brand = normalize(p.brand || "");
        const category = normalize(p.category || "");
        const tags = normalize((p.tags || []).join(" "));
        const desc = normalize(p.shortDescription || "");
        return name.includes(nq) || brand.includes(nq) || category.includes(nq) || tags.includes(nq) || desc.includes(nq);
      });
    }

    // Brand filter
    if (brandFilter) {
      result = result.filter(p => p.brand === brandFilter);
    }

    // Price range filter
    if (priceFilter) {
      result = result.filter(p => p.price >= priceFilter[0] && p.price <= priceFilter[1]);
    }

    if (activeTag === "all") return result;
    if (activeTag === "premium") return result.filter(p => p.isFeatured);
    if (activeTag === "off") return result.filter(p => p.comparePrice && p.comparePrice > p.price);
    return result.filter(p =>
      p.category === activeTag || p.categoryId === activeTag ||
      p.collections.some(col => col.slug === activeTag)
    );
  }, [products, activeTag, searchQuery, brandFilter, priceFilter]);

  const { visibleProducts, hasMore, isRendering, showSkeletons, sentinelRef, total, visible, newBatchStart } = useSmoothInfiniteScroll(
    filteredProducts,
    c.productsPerPage || 12
  );

  const handleProductClick = useCallback((p: FrontendProduct) => setSelectedProduct(p), []);
  const handleCategoryClick = useCallback((slug: string) => setSelectedCategory(slug), []);
  const handleCloseProduct = useCallback(() => setSelectedProduct(null), []);
  const handleCloseCategory = useCallback(() => setSelectedCategory(null), []);

  const handleSearchChange = useCallback((query: string) => {
    setSearchQuery(query);
    if (query.trim()) { setBrandFilter(null); setPriceFilter(null); }
  }, []);

  const handleApplyFilter = useCallback((type: "category" | "brand" | "price", value: string, extra?: number) => {
    if (type === "category") {
      setActiveTag(value);
      setBrandFilter(null);
      setPriceFilter(null);
      setSearchQuery("");
    } else if (type === "brand") {
      setBrandFilter(value);
      setActiveTag("all");
      setPriceFilter(null);
      setSearchQuery("");
    } else if (type === "price") {
      const max = extra ?? Infinity;
      setPriceFilter([Number(value), max]);
      setBrandFilter(null);
      setActiveTag("all");
      setSearchQuery("");
    }
  }, []);

  if (loading) return <HomeSkeleton />;

  if (error) {
    return (
      <div className="app-shell flex items-center justify-center bg-zinc-50">
        <div className="text-center p-8">
          <div className="h-16 w-16 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
            <span className="text-2xl">!</span>
          </div>
          <p className="text-red-500 font-semibold mb-2">Erro ao carregar a loja</p>
          <p className="text-zinc-500 text-sm mb-4">{error}</p>
          <button onClick={() => window.location.reload()} className="px-6 py-3 bg-black text-white rounded-2xl text-sm font-bold hover:bg-zinc-900 transition-colors active:scale-95">
            Tentar novamente
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div
        style={{
          ...cssVars,
          fontFamily: `'${c.bodyFont}', Inter, system-ui, sans-serif`,
        } as React.CSSProperties}
        className="app-shell font-sans flex flex-col"
      >
        {/* Use announcement-bar from page builder if available, otherwise default AnnouncementBar */}
        {hasBlockLayout && sections.length > 0 && sections.some(s => s.blockType === 'announcement-bar') ? null : (
          <AnnouncementBar freeShippingMin={c.freeShippingMin} />
        )}
        <Header
          storeName={c.storeName}
          ownerName={c.ownerName ?? undefined}
          logoUrl={c.logoUrl ?? undefined}
          accentColor={c.accentColor}
          products={products}
          onProductClick={handleProductClick}
          searchQuery={searchQuery}
          onSearchChange={handleSearchChange}
          onSearchOpen={() => setIsSearchOpen(true)}
          storeSlug={storeId ?? undefined}
          headerBlockProps={hasBlockLayout && sections.length > 0 ? (() => {
            const headerSection = sections.find(s => s.blockType === 'header' && s.isActive !== false);
            if (!headerSection) return undefined;
            const raw = (headerSection as any).resolvedProps || (headerSection as any).props;
            const parsed = typeof raw === 'string' ? JSON.parse(raw) : (raw || {});
            return parsed;
          })() : undefined}
        />

        {isSearchOpen ? (
          <Suspense fallback={<div className="flex-1 bg-white" />}>
            <SearchScreen
              products={products}
              collections={c.collections}
              onProductClick={handleProductClick}
              onApplyFilter={handleApplyFilter}
              onClose={() => setIsSearchOpen(false)}
            />
          </Suspense>
        ) : (
        <>
        <main className="flex-1 pb-6">
          {/* Mobile Search Trigger */}
          <div className="md:hidden px-4 py-2">
            <button onClick={() => setIsSearchOpen(true)}
              className="w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 bg-zinc-100 text-zinc-400 text-sm font-medium">
              <Search className="h-4 w-4 shrink-0" />
              <span>Buscar produtos, marcas...</span>
            </button>
          </div>

          {/* Block-based layout from Page Builder */}
          {hasBlockLayout && sections.length > 0 && searchQuery.trim().length === 0 ? (
            <BlockRenderer
              sections={sections}
              products={products}
              categories={categories}
              customization={c}
              onProductClick={handleProductClick}
              onCategoryClick={handleCategoryClick}
            />
          ) : (
          <div className="store-container">
            {/* Only show sections when NOT searching */}
            {searchQuery.trim().length === 0 && (
              <>
                {c.showFeatured && storyProducts.length > 0 && (
                  <ProductStories products={storyProducts} onProductClick={handleProductClick} />
                )}

                {/* Always render BannerCarousel — no SSR fallback swap = no CLS.
                    During SSR it renders the first slide with the same URL as the <link rel=preload>,
                    so the browser reuses the preloaded image for instant LCP.
                    After hydration, carousel behavior (autoplay, dots) starts seamlessly. */}
                {c.showBanner && (c.bannerUrl || c.collections.length > 0) && (
                  <BannerCarousel
                    collections={c.collections}
                    onCollectionClick={handleCategoryClick}
                    bannerTitle={c.bannerTitle ?? undefined}
                    bannerSubtitle={c.bannerSubtitle ?? undefined}
                    bannerUrl={c.bannerUrl}
                  />
                )}

                {offerProducts.length > 0 && (
                  <div className="offscreen-section">
                    <OffersSection products={offerProducts} onProductClick={handleProductClick} accentColor={c.accentColor} />
                  </div>
                )}

                {c.showNewArrivals && newProducts.length > 0 && (
                  <div className="offscreen-section">
                    <NewArrivalsSection products={newProducts} onProductClick={handleProductClick} />
                  </div>
                )}
              </>
            )}

            {/* Active filter indicators */}
            {(brandFilter || priceFilter) && searchQuery.trim().length === 0 && (
              <div className="flex items-center gap-2 mt-4 mb-2 px-2">
                {brandFilter && (
                  <button onClick={() => setBrandFilter(null)}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-zinc-900 text-white text-xs font-semibold">
                    {brandFilter} ✕
                  </button>
                )}
                {priceFilter && (
                  <button onClick={() => setPriceFilter(null)}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-zinc-900 text-white text-xs font-semibold">
                    {priceFilter[1] === Infinity ? `Acima de R$ ${priceFilter[0]}` : `R$ ${priceFilter[0]} — R$ ${priceFilter[1]}`} ✕
                  </button>
                )}
                <button onClick={() => { setBrandFilter(null); setPriceFilter(null); }}
                  className="text-xs text-zinc-400 font-medium underline underline-offset-2">
                  Limpar filtros
                </button>
              </div>
            )}

            {/* Search results header */}
            {searchQuery.trim().length > 0 && (
              <div className="mt-4 mb-2 md:mt-6 md:mb-3">
                <h2 className="text-lg md:text-xl font-bold text-zinc-900">
                  Resultados para "<span className="text-zinc-500">{searchQuery}</span>"
                </h2>
                <p className="text-xs md:text-sm text-zinc-400 mt-0.5">{filteredProducts.length} {filteredProducts.length === 1 ? "produto encontrado" : "produtos encontrados"}</p>
              </div>
            )}

            <section className="mt-6">
              {searchQuery.trim().length === 0 && (
                <FilterTags
                  activeTag={activeTag}
                  onTagChange={setActiveTag}
                  collections={c.collections}
                  showCategories={c.showCategories}
                />
              )}
              <div className="md:px-0 px-2 mt-3">
                {filteredProducts.length === 0 ? (
                  <div className="text-center py-16">
                    <p className="text-zinc-400 font-medium">Nenhum produto encontrado.</p>
                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery("")}
                        className="mt-3 text-sm font-semibold text-zinc-600 underline underline-offset-2 hover:text-zinc-900"
                      >
                        Limpar busca
                      </button>
                    )}
                  </div>
                ) : (
                  <>
                    <div className={`product-card-grid grid ${
                      c.productCardStyle === "list" ? "grid-cols-1 gap-2" :
                      "grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 md:gap-3 md:gap-y-5"
                    }`}>
                      {visibleProducts.map((product, index) => (
                        <div
                          key={product._id}
                          className={newBatchStart >= 0 && index >= newBatchStart ? "product-card-reveal" : ""}
                          style={newBatchStart >= 0 && index >= newBatchStart ? {
                            animationDelay: `${(index - newBatchStart) * 40}ms`,
                          } : undefined}
                        >
                          <ProductCard
                            product={product}
                            onClick={handleProductClick}
                            cardStyle={c.productCardStyle}
                            showReviews={c.showReviews}
                            accentColor={c.accentColor}
                            isAboveFold={index < 2}
                          />
                        </div>
                      ))}
                      {showSkeletons && (
                        <ProductCardSkeleton count={SKELETON_COUNT} />
                      )}
                    </div>

                    {hasMore && (
                      <div ref={sentinelRef} className="h-1 w-full" aria-hidden="true" />
                    )}
                    {!hasMore && visible > 0 && (
                      <div className="flex items-center justify-center py-6">
                        <span className="text-[11px] text-zinc-300 font-medium">{total} {total === 1 ? 'produto' : 'produtos'}</span>
                      </div>
                    )}
                  </>
                )}
              </div>
            </section>
          </div>
          )}
        </main>

        <Suspense fallback={<footer className="bg-zinc-950 h-32" />}>
          <Footer
            storeName={c.storeName}
            logoUrl={c.logoUrl ?? undefined}
            whatsapp={c.whatsapp} instagram={c.instagram}
            facebook={c.facebook} twitter={c.twitter} tiktok={c.tiktok}
            website={c.website}
            storeDescription={c.storeDescription}
            email={c.email}
            addressLine={c.addressLine}
          />
        </Suspense>
        </>
        )}
      </div>

      {/* Lazy-loaded modals — only mount when needed */}
      {selectedProduct && (
        <Suspense fallback={<div className="product-modal-backdrop"><div className="product-modal-content flex items-center justify-center"><div className="w-8 h-8 border-3 border-zinc-200 border-t-zinc-600 rounded-full animate-spin" /></div></div>}>
          <ProductModal
            product={selectedProduct}
            isOpen={true}
            onClose={handleCloseProduct}
            showReviews={c.showReviews}
            accentColor={c.accentColor}
            freeShippingMin={c.freeShippingMin}
            acceptPix={c.acceptPix}
            acceptCreditCard={c.acceptCreditCard}
            acceptBoleto={c.acceptBoleto}
          />
        </Suspense>
      )}

      {selectedCategory && (
        <Suspense fallback={<div className="product-modal-backdrop"><div className="product-modal-content flex items-center justify-center"><div className="w-8 h-8 border-3 border-zinc-200 border-t-zinc-600 rounded-full animate-spin" /></div></div>}>
          <CategoryModal
            category={selectedCategory}
            products={products}
            isOpen={true}
            onClose={handleCloseCategory}
            onProductClick={p => { handleCloseCategory(); setSelectedProduct(p); }}
          />
        </Suspense>
      )}
    </>
  );
}
