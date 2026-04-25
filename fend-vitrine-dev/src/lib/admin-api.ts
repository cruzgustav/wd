/**
 * Admin API client — authenticated requests to the backend.
 * Stores JWT in localStorage and attaches it as Bearer token.
 */

const API_BASE =
  typeof window === "undefined"
    ? "http://localhost:3000"
    : (import.meta as any).env?.VITE_API_URL ?? "http://localhost:3000";

// ── Token helpers ────────────────────────────────────────────────────────
export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("vitrine_admin_token");
}

export function setToken(token: string): void {
  localStorage.setItem("vitrine_admin_token", token);
}

export function clearToken(): void {
  localStorage.removeItem("vitrine_admin_token");
  localStorage.removeItem("vitrine_admin_user");
}

export function getUser(): any | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem("vitrine_admin_user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setUser(user: any): void {
  localStorage.setItem("vitrine_admin_user", JSON.stringify(user));
}

// ── Authenticated fetch ──────────────────────────────────────────────────
async function adminFetch(
  path: string,
  options: RequestInit = {}
): Promise<Response> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> || {}),
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  // Auto-logout on 401
  if (res.status === 401) {
    clearToken();
    if (typeof window !== "undefined") {
      window.location.href = "/admin/login";
    }
    throw new Error("Sessão expirada. Faça login novamente.");
  }

  return res;
}

async function adminJson(path: string, options: RequestInit = {}): Promise<any> {
  const res = await adminFetch(path, options);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Erro ${res.status}: ${res.statusText}`);
  }
  return res.json();
}

// ── File Upload ────────────────────────────────────────────────────────
export async function uploadFile(file: File, type: 'image' | 'video' = 'image'): Promise<{ url: string; path: string; key: string; contentType: string }> {
  const token = getToken();
  const formData = new FormData();
  formData.append('file', file);
  formData.append('type', type);

  const res = await fetch(`${API_BASE}/api/upload`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Erro no upload: ${res.status}`);
  }

  return res.json();
}

// ── Auth ─────────────────────────────────────────────────────────────────
export async function login(email: string, password: string) {
  const data = await adminJson("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  setToken(data.token);
  setUser(data.user);
  return data;
}

export async function register(name: string, email: string, password: string) {
  const data = await adminJson("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ name, email, password }),
  });
  setToken(data.token);
  setUser(data.user);
  return data;
}

export async function fetchProfile() {
  return adminJson("/api/auth/me");
}

// ── Store ────────────────────────────────────────────────────────────────
export async function fetchMyStore() {
  return adminJson("/api/stores");
}

export async function updateStore(data: Record<string, any>) {
  return adminJson("/api/stores", {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function fetchStoreById(id: string) {
  return adminJson(`/api/stores/${id}`);
}

// ── Block Definitions ────────────────────────────────────────────────────
export async function fetchBlockDefinitions(category?: string) {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  const qs = params.toString();
  return adminJson(`/api/block-definitions${qs ? `?${qs}` : ""}`);
}

// ── Helper: parse JSON props field from API ────────────────────────────────
function parseProps(value: any): Record<string, any> {
  if (!value) return {};
  if (typeof value === "string") {
    try { return JSON.parse(value); } catch { return {}; }
  }
  return value;
}

function normalizeSection(section: any): any {
  if (!section) return section;
  return {
    ...section,
    props: parseProps(section.props),
  };
}

function unwrapSectionResponse(data: any): any {
  // API returns { message, section } for create/update
  const raw = data?.section ?? data;
  return normalizeSection(raw);
}

// ── Page Sections ────────────────────────────────────────────────────────
export async function fetchPageSections(page = "home", resolve = true) {
  const data = await adminJson(`/api/page-sections?page=${page}&resolve=${resolve}`);
  if (data?.sections) {
    data.sections = data.sections.map(normalizeSection);
  }
  return data;
}

export async function createPageSection(data: Record<string, any>) {
  const response = await adminJson("/api/page-sections", {
    method: "POST",
    body: JSON.stringify(data),
  });
  return unwrapSectionResponse(response);
}

export async function updatePageSection(
  id: string,
  data: Record<string, any>
) {
  const response = await adminJson(`/api/page-sections?id=${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
  return unwrapSectionResponse(response);
}

export async function deletePageSection(id: string) {
  return adminJson(`/api/page-sections?id=${id}`, {
    method: "DELETE",
  });
}

export async function reorderPageSections(
  items: Array<{ id: string; position: number }>
) {
  return adminJson("/api/page-sections", {
    method: "PUT",
    body: JSON.stringify({ reorder: items }),
  });
}

// ── Page Templates ───────────────────────────────────────────────────────
export async function fetchPageTemplates(category?: string) {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  const qs = params.toString();
  return adminJson(`/api/page-templates${qs ? `?${qs}` : ""}`);
}

export async function applyPageTemplate(
  slug: string,
  page = "home",
  replaceExisting = true
) {
  return adminJson("/api/page-templates", {
    method: "POST",
    body: JSON.stringify({ applyTemplate: slug, page, replaceExisting }),
  });
}

// ── Customization ────────────────────────────────────────────────────────
export async function fetchCustomization() {
  return adminJson("/api/customization");
}

export async function updateCustomization(data: Record<string, any>) {
  return adminJson("/api/customization", {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

// ── Categories ───────────────────────────────────────────────────────────
export async function fetchCategories() {
  return adminJson("/api/categories");
}

export async function createCategory(data: Record<string, any>) {
  return adminJson("/api/categories", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateCategory(id: string, data: Record<string, any>) {
  return adminJson(`/api/categories/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteCategory(id: string) {
  return adminJson(`/api/categories/${id}`, { method: "DELETE" });
}

// ── Products ─────────────────────────────────────────────────────────────
export async function fetchProducts(params?: {
  status?: string;
  categoryId?: string;
  search?: string;
  page?: number;
  limit?: number;
}) {
  const qs = new URLSearchParams();
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined) qs.set(k, String(v));
    }
  }
  return adminJson(`/api/products${qs.toString() ? `?${qs}` : ""}`);
}

export async function fetchProductById(id: string) {
  return adminJson(`/api/products/${id}`);
}

export async function createProduct(data: Record<string, any>) {
  return adminJson("/api/products", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateProduct(id: string, data: Record<string, any>) {
  return adminJson(`/api/products/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteProduct(id: string) {
  return adminJson(`/api/products/${id}`, { method: "DELETE" });
}

// ── Product Images ─────────────────────────────────────────────────────
export async function fetchProductImages(productId: string) {
  return adminJson(`/api/products/${productId}/images`);
}

export async function addProductImage(productId: string, data: { url: string; alt?: string; isPrimary?: boolean; mediaType?: string }) {
  return adminJson(`/api/products/${productId}/images`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateProductImages(productId: string, images: Array<{ id: string; sortOrder?: number; isPrimary?: boolean; alt?: string }>) {
  return adminJson(`/api/products/${productId}/images`, {
    method: "PUT",
    body: JSON.stringify({ images }),
  });
}

export async function deleteProductImage(productId: string, imageId: string) {
  return adminJson(`/api/products/${productId}/images?imageId=${imageId}`, {
    method: "DELETE",
  });
}

// ── Product Variants ───────────────────────────────────────────────────
export async function createVariant(data: Record<string, any>) {
  return adminJson("/api/products/variants", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateVariant(id: string, data: Record<string, any>) {
  return adminJson(`/api/products/variants?id=${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteVariant(id: string) {
  return adminJson(`/api/products/variants?id=${id}`, {
    method: "DELETE",
  });
}

// ── Collections ───────────────────────────────────────────────────────────
export async function fetchCollections() {
  return adminJson("/api/collections");
}

export async function createCollection(data: Record<string, any>) {
  return adminJson("/api/collections", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateCollection(id: string, data: Record<string, any>) {
  return adminJson(`/api/collections/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteCollection(id: string) {
  return adminJson(`/api/collections/${id}`, { method: "DELETE" });
}

// ── Settings ───────────────────────────────────────────────────────────────
export async function fetchSettings() {
  return adminJson("/api/settings");
}

export async function updateSettings(data: Record<string, any>) {
  return adminJson("/api/settings", {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

// ── Themes ───────────────────────────────────────────────────────────────
export async function fetchThemes() {
  return adminJson("/api/themes");
}

export async function applyTheme(slug: string) {
  return updateCustomization({ applyTheme: slug });
}

// ── Orders ──────────────────────────────────────────────────────────────
export async function fetchOrders(params?: {
  status?: string;
  paymentStatus?: string;
  search?: string;
  page?: number;
  limit?: number;
}) {
  const qs = new URLSearchParams();
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined) qs.set(k, String(v));
    }
  }
  return adminJson(`/api/orders${qs.toString() ? `?${qs}` : ""}`);
}

export async function fetchOrderById(id: string) {
  return adminJson(`/api/orders/${id}`);
}

export async function updateOrder(id: string, data: Record<string, any>) {
  return adminJson(`/api/orders/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}
