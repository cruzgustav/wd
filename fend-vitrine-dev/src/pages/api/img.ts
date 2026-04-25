import type { APIRoute } from "astro";
import sharp from "sharp";

// In-memory cache for optimized images — avoids re-processing on every request
const imageCache = new Map<string, { data: Buffer; contentType: string; timestamp: number }>();
const CACHE_TTL = 30 * 60 * 1000; // 30 minutes
const MAX_CACHE_ENTRIES = 200;

function cleanupCache() {
  if (imageCache.size <= MAX_CACHE_ENTRIES) return;
  const now = Date.now();
  for (const [key, entry] of imageCache) {
    if (now - entry.timestamp > CACHE_TTL) imageCache.delete(key);
  }
  if (imageCache.size > MAX_CACHE_ENTRIES) {
    const sorted = [...imageCache.entries()].sort((a, b) => a[1].timestamp - b[1].timestamp);
    const toRemove = sorted.slice(0, imageCache.size - MAX_CACHE_ENTRIES);
    toRemove.forEach(([key]) => imageCache.delete(key));
  }
}

export const GET: APIRoute = async ({ url }) => {
  const src = url.searchParams.get("src");
  const w = parseInt(url.searchParams.get("w") || "0", 10);
  const q = parseInt(url.searchParams.get("q") || "75", 10);

  if (!src) {
    return new Response("Missing src parameter", { status: 400 });
  }

  // Security: only allow image URLs from known hosts
  const allowedHosts = [
    "uploadimagem.com",
    "picsum.photos",
    "images.unsplash.com",
    "i.imgur.com",
    "bkendvitrine.gustavonv.workers.dev",
    "localhost",           // Local backend (SSR)
    "trycloudflare.com",   // Cloudflare tunnel (client-side)
  ];

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(src);
  } catch {
    return new Response("Invalid src URL", { status: 400 });
  }

  if (!allowedHosts.some(h => parsedUrl.hostname.endsWith(h))) {
    return new Response("Host not allowed", { status: 403 });
  }

  // Check cache
  const cacheKey = `${src}|${w}|${q}`;
  const cached = imageCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return new Response(cached.data, {
      headers: {
        "Content-Type": cached.contentType,
        "Cache-Control": "public, max-age=86400, s-maxage=604800, immutable",
        "X-Cache": "HIT",
      },
    });
  }

  try {
    // Fetch the original image with retry for rate-limited hosts
    let imgRes: Response | null = null;
    const maxRetries = 2;
    
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        imgRes = await fetch(src, {
          headers: { 
            "User-Agent": "Mozilla/5.0 (compatible; VitrineImageProxy/1.0)",
            "Accept": "image/*,*/*",
          },
          // @ts-ignore
          signal: AbortSignal?.timeout?.(15000),
        });
        
        if (imgRes.ok) break; // Success!
        
        // Rate limited — wait and retry
        if (imgRes.status === 429 && attempt < maxRetries) {
          await new Promise(r => setTimeout(r, 500 * (attempt + 1)));
          continue;
        }
        
        // Other error — don't retry
        break;
      } catch (fetchErr: any) {
        if (attempt === maxRetries) throw fetchErr;
        await new Promise(r => setTimeout(r, 300 * (attempt + 1)));
      }
    }

    if (!imgRes || !imgRes.ok) {
      // If we have stale cache, serve it
      if (cached) {
        return new Response(cached.data, {
          headers: {
            "Content-Type": cached.contentType,
            "Cache-Control": "public, max-age=300",
            "X-Cache": "STALE",
          },
        });
      }
      return new Response(`Upstream error: ${imgRes?.status || "timeout"}`, { status: 502 });
    }

    const buffer = Buffer.from(await imgRes.arrayBuffer());

    // Process with sharp
    let pipeline = sharp(buffer, { failOn: "none" });

    // Get metadata for smart resizing
    const metadata = await pipeline.metadata();
    const origWidth = metadata.width || 0;

    // Resize if width specified or if original is very large
    const targetWidth = w > 0 ? Math.min(w, origWidth) : (origWidth > 1280 ? 1280 : undefined);
    if (targetWidth) {
      pipeline = pipeline.resize(targetWidth, undefined, {
        fit: "inside",
        withoutEnlargement: true,
      });
    }

    // Convert to WebP for best compression
    let outputBuffer: Buffer;
    let contentType = "image/webp";

    // For small images, try AVIF
    const shouldTryAvif = (origWidth || 0) <= 800 && buffer.length < 500000;
    if (shouldTryAvif) {
      try {
        outputBuffer = await pipeline.avif({ quality: Math.min(q, 65), effort: 4 }).toBuffer();
        contentType = "image/avif";
      } catch {
        outputBuffer = await pipeline.webp({ quality: q, effort: 4 }).toBuffer();
        contentType = "image/webp";
      }
    } else {
      outputBuffer = await pipeline.webp({ quality: q, effort: 4 }).toBuffer();
      contentType = "image/webp";
    }

    // Cache the result
    imageCache.set(cacheKey, { data: outputBuffer, contentType, timestamp: Date.now() });
    cleanupCache();

    return new Response(outputBuffer, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400, s-maxage=604800, immutable",
        "Vary": "Accept",
        "X-Original-Size": buffer.length.toString(),
        "X-Optimized-Size": outputBuffer.length.toString(),
        "X-Compression-Ratio": ((outputBuffer.length / buffer.length) * 100).toFixed(1) + "%",
        "X-Cache": "MISS",
      },
    });
  } catch (err: any) {
    console.error("Image proxy error:", err.message);
    // Serve stale cache if available
    if (cached) {
      return new Response(cached.data, {
        headers: {
          "Content-Type": cached.contentType,
          "Cache-Control": "public, max-age=300",
          "X-Cache": "STALE-ERROR",
        },
      });
    }
    return new Response(`Image processing error: ${err.message}`, { status: 500 });
  }
};
