export const API_BASE_URL =
  (import.meta as any).env?.VITE_API_URL ?? "https://bkendvitrine.gustavonv.workers.dev";

// ========================================
// TYPES
// ========================================

type ApiCollection = {
  id: string;
  name: string;
  slug: string;
  image: string | null;
  description?: string | null;
  isActive: boolean;
  products?: ApiProduct[];
};

type ApiProductVariant = {
  id: string;
  name: string;
  sku?: string | null;
  price?: number | null;
  quantity: number;
  options: string; // JSON-encoded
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
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  textColor: string;
  headingFont: string;
  bodyFont: string;
  layoutStyle: string;
  productCardStyle: string;
  productsPerPage: number;
  showBanner: boolean;
  bannerTitle?: string | null;
  bannerSubtitle?: string | null;
  showFeatured: boolean;
  showNewArrivals: boolean;
  showCategories: boolean;
  showReviews: boolean;
  showSalesCount: boolean;
  customCss?: string | null;
  customJs?: string | null;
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
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  textColor: string;
  headingFont: string;
  bodyFont: string;
  layoutStyle: string;
  productCardStyle: string;
  productsPerPage: number;
  showBanner: boolean;
  bannerTitle: string | null;
  bannerSubtitle: string | null;
  showFeatured: boolean;
  showNewArrivals: boolean;
  showCategories: boolean;
  showReviews: boolean;
  showSalesCount: boolean;
  customCss: string | null;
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
  price: number | null;
  quantity: number;
  options: string[];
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
// SINGLE API CACHE — one fetch, shared data
// ========================================

const cache = new Map<string, { data: any; timestamp: number }>();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

async function apiFetch(path: string): Promise<any> {
  const url = `${API_BASE_URL}${path}`;
  const cached = cache.get(url);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }
  const res = await fetch(url);
  if (!res.ok) {
    cache.delete(url);
    throw new Error(`Erro ao buscar ${path}: ${res.statusText}`);
  }
  const data = await res.json();
  cache.set(url, { data, timestamp: Date.now() });
  return data;
}

// ========================================
// MAP PRODUCTS (API → Frontend)
// ========================================

function mapProducts(products: ApiProduct[]): FrontendProduct[] {
  return products.map((p) => {
    const reviews = p.reviews?.filter((r) => r.isVerified || true) ?? [];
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
      images: (p.images ?? []).map((img) => typeof img === "string" ? img : img.url),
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
// SINGLE FETCH — returns both customization + products
// ========================================

const DEFAULT_CUSTOMIZATION: ApiStoreCustomization = {
  primaryColor: "#000000",
  secondaryColor: "#666666",
  accentColor: "#FF6B6B",
  backgroundColor: "#FFFFFF",
  textColor: "#333333",
  headingFont: "Inter",
  bodyFont: "Inter",
  layoutStyle: "modern",
  productCardStyle: "card",
  productsPerPage: 12,
  showBanner: true,
  bannerTitle: null,
  bannerSubtitle: null,
  showFeatured: true,
  showNewArrivals: true,
  showCategories: true,
  showReviews: true,
  showSalesCount: false,
  customCss: null,
  customJs: null,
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

export type StoreFullData = {
  customization: FrontendCustomization;
  products: FrontendProduct[];
};

export async function fetchStoreFullData(storeId: string): Promise<StoreFullData> {
  if (!storeId) throw new Error("Store ID não encontrado na URL");

  const data = await apiFetch(`/api/stores/${storeId}`);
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
    logoUrl: store.logo ?? null,
    bannerUrl: store.banner ?? null,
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
    collections: store.collections ?? [],
  };

  const products = mapProducts(store.products ?? []);

  return { customization, products };
}

// Keep backwards compat — these now use the same cache
export async function fetchStoreData(storeId: string): Promise<FrontendCustomization> {
  const { customization } = await fetchStoreFullData(storeId);
  return customization;
}

export { mapProducts };
