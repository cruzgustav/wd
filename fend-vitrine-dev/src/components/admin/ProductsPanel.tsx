import { useState, useEffect, useRef, useCallback } from "react";
import {
  Plus,
  Trash2,
  Edit3,
  Search,
  Package,
  X,
  ImagePlus,
  Video,
  GripVertical,
  Star,
  ChevronDown,
  ChevronUp,
  Palette,
  Ruler,
  Tag,
  Upload,
  Loader2,
} from "lucide-react";
import {
  fetchProducts,
  fetchProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  fetchCategories,
  uploadFile,
  addProductImage,
  deleteProductImage,
  updateProductImages,
  createVariant,
  updateVariant,
  deleteVariant,
} from "../../lib/admin-api";

const API_BASE =
  typeof window === "undefined"
    ? "http://localhost:3000"
    : (import.meta as any).env?.VITE_API_URL ?? "http://localhost:3000";

// Resolve URL for display
function resolveMediaUrl(url: string): string {
  if (!url) return "";
  if (url.startsWith("http")) return url;
  return `${API_BASE}${url.startsWith("/") ? "" : "/"}${url}`;
}

// ─── Types ──────────────────────────────────────────────────────────────────
interface ProductImage {
  id: string;
  url: string;
  alt?: string;
  mediaType?: string;
  sortOrder: number;
  isPrimary: boolean;
}

interface ProductVariant {
  id: string;
  name: string;
  type: string; // COLOR, SIZE, TEXT
  sku?: string;
  price?: number;
  comparePrice?: number;
  quantity: number;
  hexColor?: string;
  image?: string;
  isDefault: boolean;
  options?: string; // JSON
}

interface Product {
  id: string;
  name: string;
  slug: string;
  price: number;
  comparePrice?: number;
  costPrice?: number;
  quantity: number;
  description?: string;
  shortDescription?: string;
  categoryId?: string;
  category?: { id: string; name: string };
  status: string;
  brand?: string;
  tags?: string;
  images: ProductImage[];
  variants: ProductVariant[];
}

const emptyForm = {
  name: "",
  price: 0,
  comparePrice: 0,
  costPrice: 0,
  quantity: 0,
  description: "",
  shortDescription: "",
  categoryId: "",
  status: "DRAFT",
  brand: "",
  tags: "",
  isFeatured: false,
  isNew: false,
};

export default function ProductsPanel() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // Form state
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [saving, setSaving] = useState(false);

  // Media state
  const [productImages, setProductImages] = useState<ProductImage[]>([]);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string>("");
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  // Variant state
  const [productVariants, setProductVariants] = useState<ProductVariant[]>([]);
  const [showVariantForm, setShowVariantForm] = useState(false);
  const [editingVariantId, setEditingVariantId] = useState<string | null>(null);
  const [variantForm, setVariantForm] = useState({
    name: "",
    type: "COLOR" as "COLOR" | "SIZE" | "TEXT",
    sku: "",
    price: 0,
    comparePrice: 0,
    quantity: 0,
    hexColor: "#000000",
    isDefault: false,
  });

  // ─── Data Loading ────────────────────────────────────────────────────────
  const loadData = async () => {
    try {
      const [prodData, catData] = await Promise.all([
        fetchProducts({ limit: 100 }),
        fetchCategories(),
      ]);
      setProducts(prodData.products || []);
      setCategories(
        Array.isArray(catData) ? catData : catData.categories || []
      );
    } catch (err) {
      console.error("Failed to load products:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // ─── Product CRUD ────────────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const data: Record<string, any> = {
        name: form.name,
        price: Number(form.price),
        quantity: Number(form.quantity),
        description: form.description || undefined,
        shortDescription: form.shortDescription || undefined,
        categoryId: form.categoryId || undefined,
        status: form.status,
        brand: form.brand || undefined,
        isFeatured: form.isFeatured,
        isNew: form.isNew,
      };
      if (form.comparePrice > 0) data.comparePrice = Number(form.comparePrice);
      if (form.costPrice > 0) data.costPrice = Number(form.costPrice);
      if (form.tags) data.tags = form.tags.split(",").map((t) => t.trim()).filter(Boolean);

      if (editingId) {
        await updateProduct(editingId, data);
      } else {
        await createProduct(data);
      }
      setShowForm(false);
      setEditingId(null);
      setForm({ ...emptyForm });
      await loadData();
    } catch (err: any) {
      alert("Erro: " + (err.message || "Falha ao salvar"));
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = async (product: Product) => {
    setForm({
      name: product.name,
      price: product.price,
      comparePrice: product.comparePrice || 0,
      costPrice: product.costPrice || 0,
      quantity: product.quantity,
      description: product.description || "",
      shortDescription: product.shortDescription || "",
      categoryId: product.categoryId || "",
      status: product.status || "DRAFT",
      brand: product.brand || "",
      tags: product.tags ? JSON.parse(product.tags).join(", ") : "",
      isFeatured: (product as any).isFeatured || false,
      isNew: (product as any).isNew || false,
    });
    setEditingId(product.id);
    setProductImages(product.images || []);
    setProductVariants(product.variants || []);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Remover este produto?")) return;
    try {
      await deleteProduct(id);
      await loadData();
    } catch (err: any) {
      alert("Erro: " + err.message);
    }
  };

  const openNewProduct = () => {
    setForm({ ...emptyForm });
    setEditingId(null);
    setProductImages([]);
    setProductVariants([]);
    setShowForm(true);
  };

  // ─── Image Upload ────────────────────────────────────────────────────────
  const handleImageUpload = async (files: FileList | null, mediaType: "image" | "video") => {
    if (!files || !files.length || !editingId) return;
    setUploadingMedia(true);
    setUploadProgress(mediaType === "video" ? "Convertendo vídeo para WebM..." : "Convertendo imagem para WebP...");

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      try {
        setUploadProgress(
          `Enviando ${i + 1}/${files.length}: ${file.name.substring(0, 30)}...`
        );
        const result = await uploadFile(file, mediaType);
        await addProductImage(editingId, {
          url: result.url,
          mediaType,
          isPrimary: productImages.length === 0 && i === 0,
        });
      } catch (err: any) {
        alert("Erro no upload: " + (err.message || "Falha"));
      }
    }

    // Refresh images
    try {
      const data = await fetchProductById(editingId);
      setProductImages(data.product?.images || []);
    } catch {}

    setUploadingMedia(false);
    setUploadProgress("");
    // Reset file input
    if (imageInputRef.current) imageInputRef.current.value = "";
    if (videoInputRef.current) videoInputRef.current.value = "";
  };

  const handleDeleteImage = async (imageId: string) => {
    if (!editingId) return;
    try {
      await deleteProductImage(editingId, imageId);
      setProductImages((prev) => prev.filter((img) => img.id !== imageId));
    } catch (err: any) {
      alert("Erro ao remover imagem: " + err.message);
    }
  };

  const handleSetPrimary = async (imageId: string) => {
    if (!editingId) return;
    try {
      const updated = productImages.map((img) => ({
        id: img.id,
        isPrimary: img.id === imageId,
        sortOrder: img.sortOrder,
      }));
      await updateProductImages(editingId, updated);
      setProductImages((prev) =>
        prev.map((img) => ({
          ...img,
          isPrimary: img.id === imageId,
        }))
      );
    } catch (err: any) {
      alert("Erro ao definir principal: " + err.message);
    }
  };

  const handleMoveImage = async (imageId: string, direction: "up" | "down") => {
    if (!editingId) return;
    const sorted = [...productImages].sort((a, b) => a.sortOrder - b.sortOrder);
    const idx = sorted.findIndex((img) => img.id === imageId);
    if (
      (direction === "up" && idx === 0) ||
      (direction === "down" && idx === sorted.length - 1)
    )
      return;

    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    const tempSort = sorted[idx].sortOrder;
    sorted[idx].sortOrder = sorted[swapIdx].sortOrder;
    sorted[swapIdx].sortOrder = tempSort;

    try {
      await updateProductImages(
        editingId,
        sorted.map((img) => ({ id: img.id, sortOrder: img.sortOrder }))
      );
      setProductImages(sorted);
    } catch (err: any) {
      alert("Erro ao reordenar: " + err.message);
    }
  };

  // ─── Variant CRUD ────────────────────────────────────────────────────────
  const openNewVariant = () => {
    setVariantForm({
      name: "",
      type: "COLOR",
      sku: "",
      price: 0,
      comparePrice: 0,
      quantity: 0,
      hexColor: "#000000",
      isDefault: false,
    });
    setEditingVariantId(null);
    setShowVariantForm(true);
  };

  const openEditVariant = (v: ProductVariant) => {
    setVariantForm({
      name: v.name,
      type: v.type as any,
      sku: v.sku || "",
      price: v.price || 0,
      comparePrice: v.comparePrice || 0,
      quantity: v.quantity,
      hexColor: v.hexColor || "#000000",
      isDefault: v.isDefault,
    });
    setEditingVariantId(v.id);
    setShowVariantForm(true);
  };

  const handleVariantSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId) return;
    try {
      const data: Record<string, any> = {
        productId: editingId,
        name: variantForm.name,
        type: variantForm.type,
        quantity: Number(variantForm.quantity),
        isDefault: variantForm.isDefault,
      };
      if (variantForm.sku) data.sku = variantForm.sku;
      if (variantForm.price > 0) data.price = Number(variantForm.price);
      if (variantForm.comparePrice > 0) data.comparePrice = Number(variantForm.comparePrice);
      if (variantForm.type === "COLOR") data.hexColor = variantForm.hexColor;

      if (editingVariantId) {
        await updateVariant(editingVariantId, data);
      } else {
        await createVariant(data);
      }

      // Refresh variants
      const refreshed = await fetchProductById(editingId);
      setProductVariants(refreshed.product?.variants || []);

      setShowVariantForm(false);
      setEditingVariantId(null);
    } catch (err: any) {
      alert("Erro: " + (err.message || "Falha ao salvar variação"));
    }
  };

  const handleDeleteVariant = async (variantId: string) => {
    if (!confirm("Remover esta variação?")) return;
    try {
      await deleteVariant(variantId);
      setProductVariants((prev) => prev.filter((v) => v.id !== variantId));
    } catch (err: any) {
      alert("Erro: " + err.message);
    }
  };

  // ─── Filtered products ───────────────────────────────────────────────────
  const filtered = products.filter(
    (p) =>
      !search ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku?.toLowerCase().includes(search.toLowerCase())
  );

  // ─── Render ──────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-gray-400">Carregando...</div>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Produtos</h1>
          <p className="text-gray-500 text-sm mt-1">
            {products.length} produto{products.length !== 1 ? "s" : ""}
          </p>
        </div>
        <button
          onClick={openNewProduct}
          className="inline-flex items-center gap-2 px-4 py-2 bg-white text-black text-sm font-semibold rounded-lg hover:bg-gray-100 transition-colors"
        >
          <Plus size={14} />
          Novo Produto
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
        />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar produtos..."
          className="w-full pl-10 pr-4 py-2.5 bg-gray-900 border border-gray-800 rounded-lg text-sm text-white placeholder-gray-500 focus:outline-none focus:border-gray-600"
        />
      </div>

      {/* ═══════════════════ FORM MODAL ═══════════════════ */}
      {showForm && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-start justify-center p-4 overflow-y-auto">
          <div className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-2xl my-8">
            {/* Form header */}
            <div className="flex items-center justify-between p-5 border-b border-gray-800 sticky top-0 bg-gray-900 rounded-t-2xl z-10">
              <h2 className="text-lg font-semibold text-white">
                {editingId ? "Editar Produto" : "Novo Produto"}
              </h2>
              <button
                onClick={() => setShowForm(false)}
                className="text-gray-400 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-5 space-y-6">
              {/* ── Basic Info ── */}
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      Nome *
                    </label>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-gray-600"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      Preço *
                    </label>
                    <input
                      type="number"
                      value={form.price}
                      onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                      step="0.01"
                      min="0"
                      className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-gray-600"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      Preço Comparação
                    </label>
                    <input
                      type="number"
                      value={form.comparePrice}
                      onChange={(e) => setForm({ ...form, comparePrice: Number(e.target.value) })}
                      step="0.01"
                      min="0"
                      className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-gray-600"
                      placeholder="R$ 0,00"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      Preço de Custo
                    </label>
                    <input
                      type="number"
                      value={form.costPrice}
                      onChange={(e) => setForm({ ...form, costPrice: Number(e.target.value) })}
                      step="0.01"
                      min="0"
                      className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-gray-600"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      Estoque
                    </label>
                    <input
                      type="number"
                      value={form.quantity}
                      onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
                      min="0"
                      className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-gray-600"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      Categoria
                    </label>
                    <select
                      value={form.categoryId}
                      onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                      className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-gray-600"
                    >
                      <option value="">Sem categoria</option>
                      {categories.map((cat: any) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      Status
                    </label>
                    <select
                      value={form.status}
                      onChange={(e) => setForm({ ...form, status: e.target.value })}
                      className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-gray-600"
                    >
                      <option value="DRAFT">Rascunho</option>
                      <option value="ACTIVE">Ativo</option>
                      <option value="INACTIVE">Inativo</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      Marca
                    </label>
                    <input
                      type="text"
                      value={form.brand}
                      onChange={(e) => setForm({ ...form, brand: e.target.value })}
                      className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-gray-600"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      Tags (separar por vírgula)
                    </label>
                    <input
                      type="text"
                      value={form.tags}
                      onChange={(e) => setForm({ ...form, tags: e.target.value })}
                      placeholder="novidade, promoção, verão"
                      className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-gray-600"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      Descrição Curta
                    </label>
                    <input
                      type="text"
                      value={form.shortDescription}
                      onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
                      className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-gray-600"
                      placeholder="Breve descrição do produto"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      Descrição Completa
                    </label>
                    <textarea
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      rows={4}
                      className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-gray-600 resize-y"
                    />
                  </div>

                  <div className="flex items-center gap-6 sm:col-span-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.isFeatured}
                        onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                        className="w-4 h-4 rounded bg-gray-800 border-gray-600"
                      />
                      <span className="text-sm text-gray-300">Destaque</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.isNew}
                        onChange={(e) => setForm({ ...form, isNew: e.target.checked })}
                        className="w-4 h-4 rounded bg-gray-800 border-gray-600"
                      />
                      <span className="text-sm text-gray-300">Novo</span>
                    </label>
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="flex-1 py-2.5 bg-gray-800 text-gray-300 font-medium rounded-lg hover:bg-gray-700 transition-colors text-sm"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 py-2.5 bg-white text-black font-semibold rounded-lg hover:bg-gray-100 transition-colors text-sm disabled:opacity-50"
                  >
                    {saving ? "Salvando..." : editingId ? "Salvar" : "Criar Produto"}
                  </button>
                </div>
              </form>

              {/* ── Media Section (only for editing existing products) ── */}
              {editingId && (
                <div className="border-t border-gray-800 pt-6">
                  <h3 className="text-base font-semibold text-white mb-3 flex items-center gap-2">
                    <ImagePlus size={16} />
                    Mídias do Produto
                  </h3>

                  {/* Upload buttons */}
                  <div className="flex items-center gap-3 mb-4">
                    <button
                      type="button"
                      onClick={() => imageInputRef.current?.click()}
                      disabled={uploadingMedia}
                      className="inline-flex items-center gap-2 px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-gray-300 hover:border-gray-600 transition-colors disabled:opacity-50"
                    >
                      <ImagePlus size={14} />
                      {uploadingMedia ? "Enviando..." : "Adicionar Imagens"}
                    </button>
                    <button
                      type="button"
                      onClick={() => videoInputRef.current?.click()}
                      disabled={uploadingMedia}
                      className="inline-flex items-center gap-2 px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-gray-300 hover:border-gray-600 transition-colors disabled:opacity-50"
                    >
                      <Video size={14} />
                      {uploadingMedia ? "Enviando..." : "Adicionar Vídeo"}
                    </button>

                    <input
                      ref={imageInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
                      multiple
                      onChange={(e) => handleImageUpload(e.target.files, "image")}
                      className="hidden"
                    />
                    <input
                      ref={videoInputRef}
                      type="file"
                      accept="video/mp4,video/quicktime,video/webm,video/x-msvideo"
                      onChange={(e) => handleImageUpload(e.target.files, "video")}
                      className="hidden"
                    />
                  </div>

                  {/* Upload progress */}
                  {uploadingMedia && (
                    <div className="flex items-center gap-2 mb-4 px-3 py-2 bg-blue-900/20 border border-blue-800/30 rounded-lg">
                      <Loader2 size={14} className="animate-spin text-blue-400" />
                      <span className="text-xs text-blue-300">{uploadProgress}</span>
                    </div>
                  )}

                  {/* Media grid */}
                  {productImages.length === 0 ? (
                    <div className="text-center py-8 border border-dashed border-gray-700 rounded-xl">
                      <Upload size={24} className="mx-auto text-gray-600 mb-2" />
                      <p className="text-gray-500 text-sm">
                        Nenhuma mídia adicionada
                      </p>
                      <p className="text-gray-600 text-xs mt-1">
                        Adicione imagens ou vídeos do produto
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {productImages
                        .sort((a, b) => a.sortOrder - b.sortOrder)
                        .map((img, idx) => (
                          <div
                            key={img.id}
                            className={`relative group rounded-xl overflow-hidden border-2 transition-colors ${
                              img.isPrimary
                                ? "border-blue-500"
                                : "border-gray-700 hover:border-gray-600"
                            }`}
                          >
                            {/* Media preview */}
                            <div className="aspect-square bg-gray-800">
                              {img.mediaType === "video" ? (
                                <video
                                  src={resolveMediaUrl(img.url)}
                                  className="w-full h-full object-cover"
                                  muted
                                />
                              ) : (
                                <img
                                  src={resolveMediaUrl(img.url)}
                                  alt={img.alt || ""}
                                  className="w-full h-full object-cover"
                                />
                              )}
                            </div>

                            {/* Video badge */}
                            {img.mediaType === "video" && (
                              <div className="absolute top-1.5 left-1.5 bg-purple-600 text-white px-1.5 py-0.5 rounded text-[10px] font-medium flex items-center gap-1">
                                <Video size={8} />
                                Vídeo
                              </div>
                            )}

                            {/* Primary badge */}
                            {img.isPrimary && (
                              <div className="absolute top-1.5 right-1.5 bg-blue-600 text-white px-1.5 py-0.5 rounded text-[10px] font-medium flex items-center gap-1">
                                <Star size={8} />
                                Principal
                              </div>
                            )}

                            {/* Hover actions */}
                            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5">
                              {!img.isPrimary && (
                                <button
                                  onClick={() => handleSetPrimary(img.id)}
                                  className="p-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-500"
                                  title="Definir como principal"
                                >
                                  <Star size={12} />
                                </button>
                              )}
                              <button
                                onClick={() => handleMoveImage(img.id, "up")}
                                className="p-1.5 bg-gray-700 text-white rounded-lg hover:bg-gray-600"
                                title="Mover para esquerda"
                              >
                                <ChevronUp size={12} />
                              </button>
                              <button
                                onClick={() => handleMoveImage(img.id, "down")}
                                className="p-1.5 bg-gray-700 text-white rounded-lg hover:bg-gray-600"
                                title="Mover para direita"
                              >
                                <ChevronDown size={12} />
                              </button>
                              <button
                                onClick={() => handleDeleteImage(img.id)}
                                className="p-1.5 bg-red-600 text-white rounded-lg hover:bg-red-500"
                                title="Remover"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>

                            {/* Order number */}
                            <div className="absolute bottom-1.5 left-1.5 bg-black/70 text-white px-1.5 py-0.5 rounded text-[10px] font-mono">
                              #{idx + 1}
                            </div>
                          </div>
                        ))}
                    </div>
                  )}

                  {/* Tip */}
                  <p className="text-gray-600 text-xs mt-3">
                    Imagens são convertidas automaticamente para WebP e vídeos para WebM.
                    Passe o mouse sobre a mídia para definir como principal, reordenar ou remover.
                  </p>
                </div>
              )}

              {/* ── Variants Section (only for editing existing products) ── */}
              {editingId && (
                <div className="border-t border-gray-800 pt-6">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-base font-semibold text-white flex items-center gap-2">
                      <Palette size={16} />
                      Variações
                    </h3>
                    <button
                      onClick={openNewVariant}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-800 border border-gray-700 rounded-lg text-xs text-gray-300 hover:border-gray-600 transition-colors"
                    >
                      <Plus size={12} />
                      Nova Variação
                    </button>
                  </div>

                  {/* Variant list */}
                  {productVariants.length === 0 ? (
                    <div className="text-center py-6 border border-dashed border-gray-700 rounded-xl">
                      <Tag size={20} className="mx-auto text-gray-600 mb-2" />
                      <p className="text-gray-500 text-sm">
                        Nenhuma variação cadastrada
                      </p>
                      <p className="text-gray-600 text-xs mt-1">
                        Adicione variações de cor, tamanho ou texto
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {productVariants.map((v) => (
                        <div
                          key={v.id}
                          className="flex items-center gap-3 p-3 bg-gray-800 border border-gray-700 rounded-xl"
                        >
                          {/* Type icon */}
                          <div
                            className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                              v.type === "COLOR"
                                ? "bg-pink-900/30 text-pink-400"
                                : v.type === "SIZE"
                                ? "bg-blue-900/30 text-blue-400"
                                : "bg-gray-700 text-gray-400"
                            }`}
                          >
                            {v.type === "COLOR" ? (
                              <Palette size={14} />
                            ) : v.type === "SIZE" ? (
                              <Ruler size={14} />
                            ) : (
                              <Tag size={14} />
                            )}
                          </div>

                          {/* Color swatch */}
                          {v.type === "COLOR" && v.hexColor && (
                            <div
                              className="w-6 h-6 rounded-full border border-gray-600 flex-shrink-0"
                              style={{ backgroundColor: v.hexColor }}
                            />
                          )}

                          {/* Info */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium text-white truncate">
                                {v.name}
                              </span>
                              <span className="text-[10px] px-1.5 py-0.5 bg-gray-700 text-gray-400 rounded">
                                {v.type}
                              </span>
                              {v.isDefault && (
                                <span className="text-[10px] px-1.5 py-0.5 bg-yellow-900/30 text-yellow-400 rounded">
                                  Padrão
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-gray-500">
                              {v.price != null && v.price > 0 && `R$ ${Number(v.price).toFixed(2)}`}
                              {v.sku && ` • SKU: ${v.sku}`}
                              {` • Estoque: ${v.quantity}`}
                            </div>
                          </div>

                          {/* Actions */}
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => openEditVariant(v)}
                              className="p-1.5 text-gray-500 hover:text-white rounded-lg hover:bg-white/5"
                            >
                              <Edit3 size={12} />
                            </button>
                            <button
                              onClick={() => handleDeleteVariant(v.id)}
                              className="p-1.5 text-gray-500 hover:text-red-400 rounded-lg hover:bg-red-500/5"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Variant Form (inline) */}
                  {showVariantForm && (
                    <div className="mt-4 p-4 bg-gray-800 border border-gray-700 rounded-xl space-y-3">
                      <h4 className="text-sm font-semibold text-white">
                        {editingVariantId ? "Editar Variação" : "Nova Variação"}
                      </h4>
                      <form onSubmit={handleVariantSubmit} className="space-y-3">
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-medium text-gray-400 mb-1">
                              Nome *
                            </label>
                            <input
                              type="text"
                              value={variantForm.name}
                              onChange={(e) =>
                                setVariantForm({ ...variantForm, name: e.target.value })
                              }
                              placeholder="Ex: Cor, Tamanho, Material"
                              className="w-full px-2.5 py-1.5 bg-gray-900 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-gray-500"
                              required
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-400 mb-1">
                              Tipo *
                            </label>
                            <select
                              value={variantForm.type}
                              onChange={(e) =>
                                setVariantForm({
                                  ...variantForm,
                                  type: e.target.value as any,
                                })
                              }
                              className="w-full px-2.5 py-1.5 bg-gray-900 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-gray-500"
                            >
                              <option value="COLOR">Cor</option>
                              <option value="SIZE">Tamanho</option>
                              <option value="TEXT">Texto</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-400 mb-1">
                              Preço
                            </label>
                            <input
                              type="number"
                              value={variantForm.price}
                              onChange={(e) =>
                                setVariantForm({
                                  ...variantForm,
                                  price: Number(e.target.value),
                                })
                              }
                              step="0.01"
                              min="0"
                              className="w-full px-2.5 py-1.5 bg-gray-900 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-gray-500"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-400 mb-1">
                              Preço Comparação
                            </label>
                            <input
                              type="number"
                              value={variantForm.comparePrice}
                              onChange={(e) =>
                                setVariantForm({
                                  ...variantForm,
                                  comparePrice: Number(e.target.value),
                                })
                              }
                              step="0.01"
                              min="0"
                              className="w-full px-2.5 py-1.5 bg-gray-900 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-gray-500"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-400 mb-1">
                              Estoque
                            </label>
                            <input
                              type="number"
                              value={variantForm.quantity}
                              onChange={(e) =>
                                setVariantForm({
                                  ...variantForm,
                                  quantity: Number(e.target.value),
                                })
                              }
                              min="0"
                              className="w-full px-2.5 py-1.5 bg-gray-900 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-gray-500"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-400 mb-1">
                              SKU
                            </label>
                            <input
                              type="text"
                              value={variantForm.sku}
                              onChange={(e) =>
                                setVariantForm({ ...variantForm, sku: e.target.value })
                              }
                              className="w-full px-2.5 py-1.5 bg-gray-900 border border-gray-600 rounded-lg text-sm text-white focus:outline-none focus:border-gray-500"
                            />
                          </div>
                        </div>

                        {/* Color picker */}
                        {variantForm.type === "COLOR" && (
                          <div className="flex items-center gap-3">
                            <label className="text-xs font-medium text-gray-400">
                              Cor:
                            </label>
                            <input
                              type="color"
                              value={variantForm.hexColor}
                              onChange={(e) =>
                                setVariantForm({
                                  ...variantForm,
                                  hexColor: e.target.value,
                                })
                              }
                              className="w-8 h-8 rounded-lg border border-gray-600 cursor-pointer bg-transparent"
                            />
                            <span className="text-xs text-gray-500 font-mono">
                              {variantForm.hexColor}
                            </span>
                          </div>
                        )}

                        {/* Default toggle */}
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={variantForm.isDefault}
                            onChange={(e) =>
                              setVariantForm({
                                ...variantForm,
                                isDefault: e.target.checked,
                              })
                            }
                            className="w-4 h-4 rounded bg-gray-800 border-gray-600"
                          />
                          <span className="text-xs text-gray-300">
                            Variação padrão (selecionada automaticamente)
                          </span>
                        </label>

                        <div className="flex gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setShowVariantForm(false);
                              setEditingVariantId(null);
                            }}
                            className="flex-1 py-2 bg-gray-700 text-gray-300 font-medium rounded-lg hover:bg-gray-600 transition-colors text-xs"
                          >
                            Cancelar
                          </button>
                          <button
                            type="submit"
                            className="flex-1 py-2 bg-white text-black font-semibold rounded-lg hover:bg-gray-100 transition-colors text-xs"
                          >
                            {editingVariantId ? "Salvar" : "Criar Variação"}
                          </button>
                        </div>
                      </form>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════ PRODUCT LIST ═══════════════════ */}
      {filtered.length === 0 ? (
        <div className="text-center py-16">
          <Package size={40} className="text-gray-700 mx-auto mb-3" />
          <p className="text-gray-500">
            {search ? "Nenhum produto encontrado" : "Nenhum produto cadastrado"}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((product) => (
            <div
              key={product.id}
              className="flex items-center gap-4 p-4 bg-gray-900 border border-gray-800 rounded-xl hover:border-gray-700 transition-colors"
            >
              {/* Image or placeholder */}
              <div className="w-14 h-14 rounded-lg bg-gray-800 flex items-center justify-center flex-shrink-0 overflow-hidden border border-gray-700">
                {product.images?.[0]?.url ? (
                  product.images[0].mediaType === "video" ? (
                    <video
                      src={resolveMediaUrl(product.images[0].url)}
                      className="w-full h-full object-cover"
                      muted
                    />
                  ) : (
                    <img
                      src={resolveMediaUrl(
                        typeof product.images[0] === "string"
                          ? product.images[0]
                          : product.images[0].url
                      )}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  )
                ) : (
                  <Package size={18} className="text-gray-600" />
                )}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-medium text-white truncate">
                    {product.name}
                  </h3>
                  <span
                    className={`text-xs px-1.5 py-0.5 rounded font-medium ${
                      product.status === "ACTIVE"
                        ? "bg-green-500/10 text-green-400"
                        : product.status === "DRAFT"
                        ? "bg-yellow-500/10 text-yellow-400"
                        : "bg-gray-500/10 text-gray-400"
                    }`}
                  >
                    {product.status === "ACTIVE"
                      ? "Ativo"
                      : product.status === "DRAFT"
                      ? "Rascunho"
                      : "Inativo"}
                  </span>
                </div>
                <p className="text-xs text-gray-500">
                  {product.category?.name || "Sem categoria"} • Estoque:{" "}
                  {product.quantity}
                  {product.images?.length > 0 &&
                    ` • ${product.images.length} mídia${product.images.length > 1 ? "s" : ""}`}
                  {product.variants?.length > 0 &&
                    ` • ${product.variants.length} variação${product.variants.length > 1 ? "ões" : ""}`}
                </p>
              </div>

              {/* Price */}
              <div className="text-right flex-shrink-0">
                <p className="text-sm font-semibold text-white">
                  R$ {Number(product.price).toFixed(2)}
                </p>
                {product.comparePrice && (
                  <p className="text-xs text-gray-500 line-through">
                    R$ {Number(product.comparePrice).toFixed(2)}
                  </p>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center gap-1 flex-shrink-0">
                <button
                  onClick={() => handleEdit(product)}
                  className="p-2 text-gray-500 hover:text-white rounded-lg hover:bg-white/5"
                >
                  <Edit3 size={14} />
                </button>
                <button
                  onClick={() => handleDelete(product.id)}
                  className="p-2 text-gray-500 hover:text-red-400 rounded-lg hover:bg-red-500/5"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
