// Cache the formatter instance — avoids creating a new Intl.NumberFormat on every call
const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function formatCurrency(value: number): string {
  return currencyFormatter.format(value);
}

/**
 * Optimize image URL by routing through our server-side image proxy.
 * Converts PNG/JPEG to WebP/AVIF and resizes to the requested width.
 * This dramatically reduces payload — a 2.9MB PNG becomes ~50KB WebP.
 * 
 * Falls back to CDN-native resize for supported providers (picsum, unsplash).
 */
export function optimizeImageUrl(url: string, width: number, height?: number): string {
  if (!url) return url;

  // picsum.photos supports ?w= and ?h= for server-side resize natively
  if (url.includes("picsum.photos")) {
    const separator = url.includes("?") ? "&" : "?";
    const params = `${separator}w=${width}&grayscale=no`;
    return height ? `${url}${params}&h=${height}` : `${url}${params}`;
  }

  // Unsplash supports ?w= parameter for server-side resize natively
  if (url.includes("images.unsplash.com")) {
    const baseUrl = url.split("?")[0];
    const params = `w=${width}&q=75&auto=format`;
    return height ? `${baseUrl}?${params}&h=${height}&fit=crop` : `${baseUrl}?${params}`;
  }

  // Cloudflare Images — add width param
  if (url.includes("cdn.") || url.includes("cloudflare")) {
    const separator = url.includes("?") ? "&" : "?";
    return `${url}${separator}width=${width}`;
  }

  // For all other URLs (uploadimagem.com, imgur, etc.) — route through our proxy
  // The /api/img endpoint is at root level (not under /storeId/)
  const proxyUrl = `/api/img?src=${encodeURIComponent(url)}&w=${width}&q=75`;
  return proxyUrl;
}

/**
 * Generate srcset for responsive images — reduces bandwidth by serving
 * the right size for each viewport. Only for CDN-supported URLs.
 */
export function getSrcSet(url: string, sizes: number[]): string | undefined {
  if (!url) return undefined;
  if (!url.includes("picsum.photos") && !url.includes("images.unsplash.com")) return undefined;
  return sizes.map(s => `${optimizeImageUrl(url, s)} ${s}w`).join(", ");
}
