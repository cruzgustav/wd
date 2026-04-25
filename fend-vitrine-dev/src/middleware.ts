import type { MiddlewareHandler } from "astro";

export const onRequest: MiddlewareHandler = async (context, next) => {
  const response = await next();

  // Only add cache headers for successful GET responses
  if (context.request.method !== "GET" || response.status >= 400) {
    return response;
  }

  const url = new URL(context.request.url);
  const pathname = url.pathname;

  // Clone response so we can modify headers
  const newResponse = new Response(response.body, response);

  // Static font files — cache 1 year
  if (pathname.startsWith("/fonts/")) {
    newResponse.headers.set("Cache-Control", "public, max-age=31536000, immutable");
    return newResponse;
  }

  // Vite/Astro build assets with content hashes — cache 1 year immutable
  // Matches patterns like /_astro/Home-abc123.js, /_astro/app-def456.css
  if (pathname.startsWith("/_astro/")) {
    if (pathname.match(/\.[a-f0-9]{8,}\.(js|css|woff2?|ttf|ico|png|jpg|jpeg|webp|avif|svg|wasm)$/)) {
      newResponse.headers.set("Cache-Control", "public, max-age=31536000, immutable");
      return newResponse;
    }
    // Other _astro files without hash — moderate cache
    newResponse.headers.set("Cache-Control", "public, max-age=3600, stale-while-revalidate=86400");
    return newResponse;
  }

  // Other static assets with extensions — cache 1 year
  if (pathname.match(/\.(js|css|woff2?|ttf|otf|ico|png|jpg|jpeg|webp|avif|svg|wasm)$/)) {
    newResponse.headers.set("Cache-Control", "public, max-age=31536000, immutable");
    return newResponse;
  }

  // API responses — short cache with revalidation
  if (pathname.startsWith("/api/")) {
    newResponse.headers.set("Cache-Control", "public, max-age=60, s-maxage=300, stale-while-revalidate=600");
    return newResponse;
  }

  // HTML pages — no cache by default, but allow CDN to serve stale for 5 min
  newResponse.headers.set("Cache-Control", "public, max-age=0, s-maxage=60, stale-while-revalidate=300");

  // Security headers
  newResponse.headers.set("X-Content-Type-Options", "nosniff");
  newResponse.headers.set("X-Frame-Options", "DENY");

  return newResponse;
};
