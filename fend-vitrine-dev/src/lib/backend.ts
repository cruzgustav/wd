// Server-side uses localhost (fast, no tunnel roundtrip)
// Client-side uses the public tunnel URL (browser needs external access)
const _SSR_BASE = "http://localhost:3000";
const _CLIENT_BASE =
  (import.meta as any).env?.VITE_API_URL ?? "http://localhost:3000";

export const API_BASE_URL =
  typeof window === "undefined" ? _SSR_BASE : _CLIENT_BASE;

/**
 * Resolve relative URLs (like /products/img.webp, /uploads/img.webp)
 * to absolute URLs using the backend API base.
 * Already-absolute URLs pass through unchanged — EXCEPT if they point to
 * the SSR base (http://localhost:3000), in which case we strip and re-resolve
 * with the current API base so they work from any domain.
 */
export function resolveUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith("data:")) return url;
  // If the URL starts with the SSR/local API base, strip it and re-resolve
  // This handles old data stored as http://localhost:3000/uploads/...
  if (url.startsWith(_SSR_BASE + "/")) {
    const relativePath = url.slice(_SSR_BASE.length); // e.g. /uploads/abc.webp
    return `${API_BASE_URL}${relativePath}`;
  }
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  // Relative path — prefix with backend base
  return `${API_BASE_URL}${url}`;
}

// ========================================
// TYPES
// ========================================

type ApiCollection = {
  id: string;
  name: string;
  slug: string;
  image: string | null;
  description?: string | null;
  title?: string | null;
  subtitle?: string | null;
  ctaText?: string | null;
  isActive: boolean;
  products?: ApiProduct[];
};

type ApiProductVariant = {
  id: string;
  name: string;
  type?: string; // COLOR, SIZE, TEXT
  sku?: string | null;
  price?: number | null;
  quantity: number;
  options: string; // JSON-encoded — can be string[] or VariantOption[]
  sortOrder?: number;
};

type VariantOption = {
  name: string;
  hex?: string;        // Color hex for COLOR type
  image?: string;      // Image URL for this specific option
  priceAdjust?: number; // Price adjustment relative to base price
};

type ApiProductReview = {
  id: string;
  rating: number;
  title?: string | null;
  comment?: string | null;
  isVerified: boolean;
  helpfulCount: number;
  createdAt: string;
};

type ApiProductImage = {
  url: string;
  alt?: string | null;
  isPrimary?: boolean | null;
  sortOrder?: number | null;
  mediaType?: string | null;
};

type ApiProduct = {
  id: string;
  name: string;
  description: string | null;
  shortDescription?: string | null;
  price: number;
  comparePrice?: number | null;
  sku?: string | null;
  brand?: string | null;
  model?: string | null;
  tags?: string | null;
  quantity: number;
  lowStockThreshold: number;
  weight?: number | null;
  isFeatured: boolean;
  isNew?: boolean | null;
  isDigital?: boolean | null;
  status?: string;
  seoTitle?: string | null;
  seoDescription?: string | null;
  createdAt?: string;
  category?: { id: string; name: string; slug?: string; color?: string; icon?: string } | null;
  collections?: ApiCollection[];
  images?: ApiProductImage[] | null;
  variants?: ApiProductVariant[];
  reviews?: ApiProductReview[];
};

type ApiStoreCustomization = {
  themeId?: string | null;
  // ─── Colors ───
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  textColor: string;
  surfaceColor?: string;
  borderColor?: string;
  successColor?: string;
  warningColor?: string;
  errorColor?: string;
  // ─── Typography ───
  headingFont: string;
  bodyFont: string;
  baseFontSize?: string;
  headingWeight?: string;
  // ─── Layout & Spacing ───
  layoutStyle: string;
  productCardStyle: string;
  productsPerPage: number;
  borderRadius?: string;
  spacing?: string;
  containerWidth?: string;
  // ─── Banner ───
  showBanner: boolean;
  bannerTitle?: string | null;
  bannerSubtitle?: string | null;
  bannerHeight?: string;
  bannerOverlay?: boolean;
  // ─── Sections ───
  showFeatured: boolean;
  showNewArrivals: boolean;
  showCategories: boolean;
  showReviews: boolean;
  showSalesCount: boolean;
  // ─── Header & Footer ───
  headerStyle?: string;
  headerSticky?: boolean;
  footerStyle?: string;
  showSocialLinks?: boolean;
  // ─── Product Card ───
  showProductBadge?: boolean;
  showQuickAdd?: boolean;
  showPriceOnHover?: boolean;
  imageAspectRatio?: string;
  // ─── Custom Code ───
  customCss?: string | null;
  customJs?: string | null;
  headHtml?: string | null;
};

type ApiStoreSettings = {
  freeShippingMin?: number | null;
  defaultShipping: number;
  taxEnabled: boolean;
  taxRate: number;
  taxIncluded: boolean;
  guestCheckout: boolean;
  minOrderAmount?: number | null;
  acceptCreditCard: boolean;
  acceptPix: boolean;
  acceptBoleto: boolean;
  termsUrl?: string | null;
  privacyUrl?: string | null;
  refundPolicy?: string | null;
};

type ApiStore = {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  logo: string | null;
  banner: string | null;
  email?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  instagram?: string | null;
  facebook?: string | null;
  twitter?: string | null;
  tiktok?: string | null;
  website?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  zipCode?: string | null;
  country?: string | null;
  currency: string;
  isActive: boolean;
  customization?: ApiStoreCustomization | null;
  categories?: any[];
  products?: ApiProduct[];
  collections?: ApiCollection[];
};

// ========================================
// FRONTEND TYPES
// ========================================

export type FrontendCustomization = {
  themeId: string | null;
  // ─── Colors ───
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  textColor: string;
  surfaceColor: string;
  borderColor: string;
  successColor: string;
  warningColor: string;
  errorColor: string;
  // ─── Typography ───
  headingFont: string;
  bodyFont: string;
  baseFontSize: string;
  headingWeight: string;
  // ─── Layout & Spacing ───
  layoutStyle: string;
  productCardStyle: string;
  productsPerPage: number;
  borderRadius: string;
  spacing: string;
  containerWidth: string;
  // ─── Banner ───
  showBanner: boolean;
  bannerTitle: string | null;
  bannerSubtitle: string | null;
  bannerHeight: string;
  bannerOverlay: boolean;
  // ─── Sections ───
  showFeatured: boolean;
  showNewArrivals: boolean;
  showCategories: boolean;
  showReviews: boolean;
  showSalesCount: boolean;
  // ─── Header & Footer ───
  headerStyle: string;
  headerSticky: boolean;
  footerStyle: string;
  showSocialLinks: boolean;
  // ─── Product Card ───
  showProductBadge: boolean;
  showQuickAdd: boolean;
  showPriceOnHover: boolean;
  imageAspectRatio: string;
  // ─── Custom Code ───
  customCss: string | null;
  headHtml: string | null;
  // ─── Store Info (denormalized) ───
  storeName: string;
  storeDescription: string | null;
  ownerName: string | null;
  ownerAvatarUrl: string | null;
  logoUrl: string | null;
  bannerUrl: string | null;
  phone: string | null;
  whatsapp: string | null;
  instagram: string | null;
  facebook: string | null;
  twitter: string | null;
  tiktok: string | null;
  website: string | null;
  email: string | null;
  addressLine: string | null;
  freeShippingMin: number | null;
  acceptPix: boolean;
  acceptCreditCard: boolean;
  acceptBoleto: boolean;
  guestCheckout: boolean;
  termsUrl: string | null;
  privacyUrl: string | null;
  refundPolicy: string | null;
  collections: ApiCollection[];
};

export type FrontendProductVariant = {
  id: string;
  name: string;
  type: string; // COLOR, SIZE, TEXT
  price: number | null;
  quantity: number;
  options: VariantOption[];
  sortOrder: number;
};

export type FrontendProductReview = {
  id: string;
  rating: number;
  title: string | null;
  comment: string | null;
  isVerified: boolean;
  helpfulCount: number;
  date: string;
};

export type FrontendProduct = {
  _id: string;
  name: string;
  description: string;
  shortDescription: string | null;
  price: number;
  comparePrice: number | null;
  sku: string | null;
  brand: string | null;
  model: string | null;
  tags: string[];
  images: string[];
  isFeatured: boolean;
  isNew: boolean | null;
  isDigital: boolean;
  quantity: number;
  lowStockThreshold: number;
  variants: FrontendProductVariant[];
  reviews: FrontendProductReview[];
  averageRating: number;
  reviewCount: number;
  createdAt: string | null;
  category: string | null;
  categoryId: string | null;
  categoryColor: string | null;
  collections: any[];
};

// ========================================
// STORE ID FROM URL
// ========================================

export function getStoreIdFromUrl(): string | null {
  if (typeof window === "undefined") return null;
  const segments = window.location.pathname.split("/").filter(Boolean);
  const storeId = segments[0] || null;
  if (storeId && /^[a-zA-Z0-9_-]+$/.test(storeId)) {
    return storeId;
  }
  return null;
}

export function getStoreBasePath(): string {
  const storeId = getStoreIdFromUrl();
  return storeId ? `/${storeId}` : "";
}

export function getCurrentPage(): string {
  if (typeof window === "undefined") return "home";
  const segments = window.location.pathname.split("/").filter(Boolean);
  if (segments.length <= 1) return "home";
  return segments[1] || "home";
}

// ========================================
// SERVER-SIDE API CACHE — used by SSR fetch
// In-memory cache with TTL, shared across requests
// ========================================

const ssrCache = new Map<string, { data: any; timestamp: number }>();
const SSR_CACHE_TTL = 3 * 60 * 1000; // 3 minutes — fresh enough for storefront

// ========================================
// CLIENT-SIDE API CACHE
// Uses sessionStorage for persistence across
// navigation and Map for within-session speed
// ========================================

const memoryCache = new Map<string, { data: any; timestamp: number }>();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

function getSessionCache(key: string): any | null {
  try {
    const raw = sessionStorage.getItem(`vitrine:${key}`);
    if (!raw) return null;
    const { data, timestamp } = JSON.parse(raw);
    if (Date.now() - timestamp < CACHE_TTL) return data;
    sessionStorage.removeItem(`vitrine:${key}`);
    return null;
  } catch {
    return null;
  }
}

function setSessionCache(key: string, data: any): void {
  try {
    sessionStorage.setItem(`vitrine:${key}`, JSON.stringify({ data, timestamp: Date.now() }));
  } catch {
    // sessionStorage full — ignore
  }
}

async function apiFetch(path: string): Promise<any> {
  const url = `${API_BASE_URL}${path}`;

  // Check memory cache first (fastest)
  const memCached = memoryCache.get(url);
  if (memCached && Date.now() - memCached.timestamp < CACHE_TTL) {
    return memCached.data;
  }

  // Check session cache (persists across navigations)
  const sessionCached = getSessionCache(url);
  if (sessionCached) {
    memoryCache.set(url, { data: sessionCached, timestamp: Date.now() });
    return sessionCached;
  }

  const res = await fetch(url);
  if (!res.ok) {
    memoryCache.delete(url);
    throw new Error(`Erro ao buscar ${path}: ${res.statusText}`);
  }
  const data = await res.json();
  memoryCache.set(url, { data, timestamp: Date.now() });
  setSessionCache(url, data);
  return data;
}

// ========================================
// MAP PRODUCTS (API → Frontend)
// ========================================

function mapProducts(products: ApiProduct[]): FrontendProduct[] {
  return products.map((p) => {
    const reviews = p.reviews?.filter((r) => r.isVerified) ?? [];
    const avgRating = reviews.length > 0 ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
    let tags: string[] = [];
    try { tags = p.tags ? JSON.parse(p.tags) : []; } catch { tags = []; }
    const variants = (p.variants ?? []).map((v) => ({
      id: v.id,
      name: v.name,
      price: v.price ?? null,
      quantity: v.quantity,
      options: (() => { try { return JSON.parse(v.options); } catch { return [v.options]; } })(),
    }));

    return {
      _id: p.id,
      name: p.name,
      description: p.description ?? "",
      shortDescription: p.shortDescription ?? null,
      price: p.price,
      comparePrice: p.comparePrice ?? null,
      sku: p.sku ?? null,
      brand: p.brand ?? null,
      model: p.model ?? null,
      tags,
      images: (p.images ?? []).map((img) => {
        const url = typeof img === "string" ? img : img.url;
        return resolveUrl(url) || url;
      }),
      isFeatured: p.isFeatured,
      isNew: p.isNew ?? false,
      isDigital: p.isDigital ?? false,
      quantity: p.quantity,
      lowStockThreshold: p.lowStockThreshold ?? 5,
      variants,
      reviews: reviews.map((r) => ({
        id: r.id,
        rating: r.rating,
        title: r.title ?? null,
        comment: r.comment ?? null,
        isVerified: r.isVerified,
        helpfulCount: r.helpfulCount,
        date: r.createdAt,
      })),
      averageRating: Math.round(avgRating * 10) / 10,
      reviewCount: reviews.length,
      createdAt: p.createdAt ?? null,
      category: p.category?.name ?? null,
      categoryId: p.category?.id ?? null,
      categoryColor: p.category?.color ?? null,
      collections: p.collections ?? [],
    };
  });
}

// ========================================
// MAP STORE (API → Frontend) — shared by SSR + client
// ========================================

const DEFAULT_CUSTOMIZATION: ApiStoreCustomization = {
  themeId: null,
  primaryColor: "#000000",
  secondaryColor: "#666666",
  accentColor: "#FF6B6B",
  backgroundColor: "#FFFFFF",
  textColor: "#333333",
  surfaceColor: "#F9FAFB",
  borderColor: "#E5E7EB",
  successColor: "#10B981",
  warningColor: "#F59E0B",
  errorColor: "#EF4444",
  headingFont: "Inter",
  bodyFont: "Inter",
  baseFontSize: "16px",
  headingWeight: "700",
  layoutStyle: "modern",
  productCardStyle: "card",
  productsPerPage: 12,
  borderRadius: "12px",
  spacing: "normal",
  containerWidth: "1280px",
  showBanner: true,
  bannerTitle: null,
  bannerSubtitle: null,
  bannerHeight: "auto",
  bannerOverlay: true,
  showFeatured: true,
  showNewArrivals: true,
  showCategories: true,
  showReviews: true,
  showSalesCount: false,
  headerStyle: "standard",
  headerSticky: true,
  footerStyle: "standard",
  showSocialLinks: true,
  showProductBadge: true,
  showQuickAdd: true,
  showPriceOnHover: false,
  imageAspectRatio: "1/1",
  customCss: null,
  customJs: null,
  headHtml: null,
};

const DEFAULT_SETTINGS: ApiStoreSettings = {
  freeShippingMin: null,
  defaultShipping: 0,
  taxEnabled: false,
  taxRate: 0,
  taxIncluded: true,
  guestCheckout: true,
  minOrderAmount: null,
  acceptCreditCard: true,
  acceptPix: true,
  acceptBoleto: true,
  termsUrl: null,
  privacyUrl: null,
  refundPolicy: null,
};

// ─── Page Section type (for block-based layout) ────────────────────
export type PageSection = {
  id: string;
  blockType: string;
  variation: string | null;
  position: number;
  page: string;
  pageSlug: string | null;
  parentId: string | null;
  width: string;
  mobileHidden: boolean;
  resolvedProps: Record<string, any>;
  blockMeta?: {
    name: string;
    category: string;
    icon: string;
  };
};

export type StoreCategory = {
  id: string;
  name: string;
  slug: string;
  color?: string | null;
  icon?: string | null;
  image?: string | null;
  description?: string | null;
  isActive: boolean;
  sortOrder?: number;
};

export type StoreFullData = {
  customization: FrontendCustomization;
  products: FrontendProduct[];
  sections: PageSection[];
  hasBlockLayout: boolean;
  categories: StoreCategory[];
};

function mapStoreData(data: any): StoreFullData {
  const store: ApiStore = data.store;
  const cust = store.customization || DEFAULT_CUSTOMIZATION;
  const settings = (store as any).settings || DEFAULT_SETTINGS;

  const customization: FrontendCustomization = {
    primaryColor: cust.primaryColor,
    secondaryColor: cust.secondaryColor,
    accentColor: cust.accentColor,
    backgroundColor: cust.backgroundColor,
    textColor: cust.textColor,
    headingFont: cust.headingFont,
    bodyFont: cust.bodyFont,
    layoutStyle: cust.layoutStyle,
    productCardStyle: cust.productCardStyle,
    productsPerPage: cust.productsPerPage,
    showBanner: cust.showBanner,
    bannerTitle: cust.bannerTitle ?? null,
    bannerSubtitle: cust.bannerSubtitle ?? null,
    showFeatured: cust.showFeatured,
    showNewArrivals: cust.showNewArrivals,
    showCategories: cust.showCategories,
    showReviews: cust.showReviews,
    showSalesCount: cust.showSalesCount,
    customCss: cust.customCss ?? null,
    storeName: store.name,
    storeDescription: store.description ?? null,
    ownerName: (store as any).user?.name ?? null,
    ownerAvatarUrl: (store as any).user?.avatar ?? null,
    logoUrl: resolveUrl(store.logo) ?? null,
    bannerUrl: resolveUrl(store.banner) ?? null,
    phone: store.phone ?? null,
    whatsapp: store.whatsapp ?? null,
    instagram: store.instagram ?? null,
    facebook: store.facebook ?? null,
    twitter: store.twitter ?? null,
    tiktok: store.tiktok ?? null,
    website: store.website ?? null,
    email: store.email ?? null,
    addressLine:
      store.address && store.city
        ? `${store.address}, ${store.city}${store.state ? ` - ${store.state}` : ""}`
        : store.address ?? null,
    freeShippingMin: settings.freeShippingMin ?? null,
    acceptPix: settings.acceptPix,
    acceptCreditCard: settings.acceptCreditCard,
    acceptBoleto: settings.acceptBoleto,
    guestCheckout: settings.guestCheckout,
    termsUrl: settings.termsUrl ?? null,
    privacyUrl: settings.privacyUrl ?? null,
    refundPolicy: settings.refundPolicy ?? null,
    collections: (store.collections ?? []).map((c: any) => ({
      ...c,
      image: resolveUrl(c.image) ?? null,
    })),
  };

  const products = mapProducts(store.products ?? []);

  // Map page sections (from block-based page builder)
  const rawSections = (store as any).sections || [];
  const sections: PageSection[] = Array.isArray(rawSections)
    ? rawSections.map((s: any) => ({
        id: s.id,
        blockType: s.blockType,
        variation: s.variation ?? null,
        position: s.position ?? 0,
        page: s.page ?? 'home',
        pageSlug: s.pageSlug ?? null,
        parentId: s.parentId ?? null,
        width: s.width ?? 'full',
        mobileHidden: s.mobileHidden ?? false,
        resolvedProps: s.resolvedProps || {},
        blockMeta: s.blockMeta || undefined,
      }))
    : [];

  const hasBlockLayout = (store as any).hasBlockLayout === true || sections.length > 0;

  // Map categories
  const rawCategories = store.categories || (store as any).categories || [];
  const categories: StoreCategory[] = Array.isArray(rawCategories)
    ? rawCategories.map((c: any) => ({
        id: c.id,
        name: c.name,
        slug: c.slug || c.id,
        color: c.color ?? null,
        icon: c.icon ?? null,
        image: c.image ?? c.imageUrl ?? null,
        description: c.description ?? null,
        isActive: c.isActive ?? true,
        sortOrder: c.sortOrder ?? 0,
      }))
    : [];

  return { customization, products, sections, hasBlockLayout, categories };
}

// ========================================
// CLIENT-SIDE FETCH — uses cache
// ========================================

export async function fetchStoreFullData(storeId: string): Promise<StoreFullData> {
  if (!storeId) throw new Error("Store ID não encontrado na URL");
  const data = await apiFetch(`/api/stores/${storeId}`);
  return mapStoreData(data);
}

// ========================================
// SERVER-SIDE FETCH — works in Astro frontmatter
// No cache needed — Astro handles its own caching
// ========================================

export async function fetchStoreFullDataSSR(storeId: string): Promise<StoreFullData> {
  if (!storeId) throw new Error("Store ID não fornecido");

  // Check server-side cache first — avoids hitting the API on every page load
  const cacheKey = `ssr:${storeId}`;
  const cached = ssrCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < SSR_CACHE_TTL) {
    return cached.data;
  }

  const url = `${API_BASE_URL}/api/stores/${storeId}`;
  const res = await fetch(url, {
    headers: { "Accept": "application/json" },
    // @ts-ignore — AbortSignal.timeout not in all TS versions
    signal: AbortSignal?.timeout?.(10000),
  });
  if (!res.ok) {
    // Return stale cache if available, even if expired
    if (cached) return cached.data;
    throw new Error(`Erro ao buscar loja: ${res.statusText}`);
  }
  const data = await res.json();
  const result = mapStoreData(data);

  // Cache the result
  ssrCache.set(cacheKey, { data: result, timestamp: Date.now() });

  // Cleanup old entries periodically (keep cache from growing unbounded)
  if (ssrCache.size > 50) {
    const now = Date.now();
    for (const [key, value] of ssrCache) {
      if (now - value.timestamp > SSR_CACHE_TTL * 2) {
        ssrCache.delete(key);
      }
    }
  }

  return result;
}

// Keep backwards compat
export async function fetchStoreData(storeId: string): Promise<FrontendCustomization> {
  const { customization } = await fetchStoreFullData(storeId);
  return customization;
}

export { mapProducts };
