/**
 * Image cache warmer — pre-fetches and caches critical images on server startup.
 * This eliminates the cold-start latency for the LCP image and key product images.
 */

const API_BASE = "http://localhost:4321";

interface WarmupConfig {
  url: string;
  width: number;
  quality: number;
}

export async function warmImageCache(storeId: string, bannerUrl?: string | null, collectionImages: { url: string }[] = []): Promise<void> {
  const warmupList: WarmupConfig[] = [];
  
  // Banner image — LCP, most critical
  if (bannerUrl) {
    warmupList.push({ url: bannerUrl, width: 1280, quality: 75 });
    warmupList.push({ url: bannerUrl, width: 640, quality: 75 });
  }
  
  // Collection images — used in banner carousel
  for (const col of collectionImages.slice(0, 3)) {
    if (col.url) {
      warmupList.push({ url: col.url, width: 640, quality: 75 });
    }
  }
  
  // Warm up in parallel with a small delay between requests
  const results = await Promise.allSettled(
    warmupList.map(async (item, i) => {
      // Small stagger to avoid overwhelming the upstream
      await new Promise(r => setTimeout(r, i * 100));
      try {
        const proxyUrl = `${API_BASE}/api/img?src=${encodeURIComponent(item.url)}&w=${item.width}&q=${item.quality}`;
        const res = await fetch(proxyUrl, {
          signal: AbortSignal?.timeout?.(10000),
        });
        return { url: item.url, status: res.status, ok: res.ok };
      } catch (err: any) {
        return { url: item.url, status: 0, ok: false, error: err.message };
      }
    })
  );
  
  const succeeded = results.filter(r => r.status === 'fulfilled' && r.value.ok).length;
  const total = results.length;
  console.log(`[ImageWarmer] Warmed ${succeeded}/${total} images`);
}
