import * as React from "react";
import { useState, useMemo, useEffect, useCallback } from "react";
import { Header } from "./Header";
import { SearchBar } from "./SearchBar";
import { FilterTags } from "./FilterTags";
import { AnnouncementBar } from "./AnnouncementBar";
import { ProductStories } from "./ProductStories";
import { BannerCarousel } from "./BannerCarousel";
import { ProductModal } from "./ProductModal";
import { ProductCard } from "./ProductCard";
import { CategoryModal } from "./CategoryModal";
import { Footer } from "./Footer";
import { OffersSection } from "./OffersSection";
import { NewArrivalsSection } from "./NewArrivalsSection";
import { HomeSkeleton } from "./HomeSkeleton";
import { fetchStoreFullData, getStoreIdFromUrl } from "../lib/backend";
import type { FrontendCustomization, FrontendProduct } from "../lib/backend";

export default function HomeApp() {
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [storeData, setStoreData] = useState<FrontendCustomization | null>(null);
  const [products, setProducts] = useState<FrontendProduct[]>([]);
  const [error, setError] = useState<string | null>(null);

  const storeId = useMemo(() => getStoreIdFromUrl(), []);

  useEffect(() => { setMounted(true); }, []);

  // Single API call — fetches store + products in one request
  useEffect(() => {
    if (!storeId) {
      setError("Loja não encontrada. Acesse /{storeId} na URL.");
      setLoading(false);
      return;
    }
    let cancelled = false;
    fetchStoreFullData(storeId)
      .then(({ customization, products }) => {
        if (cancelled) return;
        setStoreData(customization);
        setProducts(products);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message || "Erro ao carregar dados da loja");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [storeId]);

  const [selectedProduct, setSelectedProduct] = useState<FrontendProduct | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [activeTag, setActiveTag] = useState("all");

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

  useEffect(() => {
    const fonts = [c.headingFont, c.bodyFont].filter(f => f && f !== "Inter");
    if (fonts.length === 0) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?family=${fonts.map(f => `family=${f}:wght@400;500;600;700;800;900`).join("&")}&display=swap`;
    document.head.appendChild(link);
    return () => { link.remove(); };
  }, [c.headingFont, c.bodyFont]);

  const featuredProducts = useMemo(() => products.filter(p => p.isFeatured), [products]);
  const storyProducts = useMemo(() => products.slice(0, 10), [products]);
  const offerProducts = useMemo(() => products.filter(p => p.comparePrice && p.comparePrice > p.price), [products]);
  const newProducts = useMemo(() => {
    const explicitNew = products.filter(p => p.isNew);
    return explicitNew.length > 0 ? explicitNew.slice(0, 6) : products.slice(0, 6);
  }, [products]);

  const filteredProducts = useMemo(() => {
    if (activeTag === "all") return products;
    if (activeTag === "premium") return featuredProducts;
    if (activeTag === "off") return offerProducts;
    return products.filter(p =>
      p.category === activeTag || p.categoryId === activeTag ||
      p.collections.some(col => col.slug === activeTag)
    );
  }, [products, activeTag, featuredProducts, offerProducts]);

  const handleProductClick = useCallback((p: FrontendProduct) => setSelectedProduct(p), []);
  const handleCategoryClick = useCallback((slug: string) => setSelectedCategory(slug), []);
  const handleCloseProduct = useCallback(() => setSelectedProduct(null), []);
  const handleCloseCategory = useCallback(() => setSelectedCategory(null), []);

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
        className="app-shell font-sans"
      >
        <AnnouncementBar freeShippingMin={c.freeShippingMin} />
        <Header
          storeName={c.storeName}
          ownerName={c.ownerName}
          logoUrl={c.logoUrl}
          accentColor={c.accentColor}
          products={products}
          onProductClick={handleProductClick}
        />

        <main className="flex-1 pb-8">
          {/* Mobile Search Bar */}
          <div className="md:hidden">
            <SearchBar products={products} onProductClick={handleProductClick} />
          </div>

          <div className="store-container">
            {c.showFeatured && storyProducts.length > 0 && (
              <ProductStories products={storyProducts} onProductClick={handleProductClick} />
            )}

            {c.showBanner && mounted && c.collections.length > 0 && (
              <BannerCarousel
                collections={c.collections}
                onCollectionClick={handleCategoryClick}
                bannerTitle={c.bannerTitle}
                bannerSubtitle={c.bannerSubtitle}
                bannerUrl={c.bannerUrl}
              />
            )}

            {offerProducts.length > 0 && (
              <OffersSection products={offerProducts} onProductClick={handleProductClick} accentColor={c.accentColor} />
            )}

            {c.showNewArrivals && newProducts.length > 0 && (
              <NewArrivalsSection products={newProducts} onProductClick={handleProductClick} />
            )}

            <section className="mt-6">
              <FilterTags
                activeTag={activeTag}
                onTagChange={setActiveTag}
                collections={c.collections}
                showCategories={c.showCategories}
              />
              <div className="md:px-0 px-2 mt-3">
                {filteredProducts.length === 0 ? (
                  <div className="text-center py-16">
                    <p className="text-zinc-400 font-medium">Nenhum produto encontrado.</p>
                  </div>
                ) : (
                  <div className={`product-card-grid grid ${
                    c.productCardStyle === "list" ? "grid-cols-1 gap-2" :
                    "grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 md:gap-4 md:gap-y-6"
                  }`}>
                    {filteredProducts.map(product => (
                      <ProductCard
                        key={product._id}
                        product={product}
                        onClick={handleProductClick}
                        cardStyle={c.productCardStyle}
                        showReviews={c.showReviews}
                        accentColor={c.accentColor}
                      />
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>
        </main>

        <Footer
          storeName={c.storeName}
          whatsapp={c.whatsapp} instagram={c.instagram}
          facebook={c.facebook} twitter={c.twitter} tiktok={c.tiktok}
          website={c.website}
          storeDescription={c.storeDescription}
          email={c.email}
          addressLine={c.addressLine}
        />
      </div>

      {selectedProduct && (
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
      )}
      {selectedCategory && (
        <CategoryModal
          category={selectedCategory}
          products={products}
          isOpen={true}
          onClose={handleCloseCategory}
          onProductClick={p => { handleCloseCategory(); setSelectedProduct(p); }}
        />
      )}
    </>
  );
}
