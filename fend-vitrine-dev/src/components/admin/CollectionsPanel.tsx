import { useState, useEffect, useRef } from "react";
import {
  Plus,
  Trash2,
  Edit3,
  Layers,
  X,
  ImagePlus,
  Eye,
  EyeOff,
  Search,
  Package,
  Check,
} from "lucide-react";
import {
  fetchCollections,
  createCollection,
  updateCollection,
  deleteCollection,
  fetchProducts,
  uploadFile,
} from "../../lib/admin-api";

const API_BASE =
  typeof window === "undefined"
    ? "http://localhost:3000"
    : (import.meta as any).env?.VITE_API_URL ?? "http://localhost:3000";

interface CollectionProduct {
  id: string;
  name: string;
  images?: { url: string; isPrimary?: boolean }[];
}

interface Collection {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  title?: string;
  subtitle?: string;
  ctaText?: string;
  isActive: boolean;
  createdAt: string;
  products?: CollectionProduct[];
  _count?: { products: number };
}

const emptyForm = {
  name: "",
  slug: "",
  description: "",
  image: "",
  title: "",
  subtitle: "",
  ctaText: "",
  isActive: true,
  productIds: [] as string[],
};

export default function CollectionsPanel() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [uploading, setUploading] = useState(false);
  const [productSearch, setProductSearch] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const loadData = async () => {
    try {
      const data = await fetchCollections();
      setCollections(Array.isArray(data) ? data : data.collections || []);
    } catch (err) {
      console.error("Failed to load collections:", err);
    } finally {
      setLoading(false);
    }
  };

  const loadProducts = async () => {
    try {
      const data = await fetchProducts({ limit: 200 });
      const list = Array.isArray(data) ? data : data.products || [];
      setProducts(list);
    } catch (err) {
      console.error("Failed to load products:", err);
    }
  };

  useEffect(() => {
    loadData();
    loadProducts();
  }, []);

  // Auto-generate slug from name
  const handleNameChange = (name: string) => {
    const slug = name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)+/g, "");
    setForm({ ...form, name, slug });
  };

  // Image upload handler
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const data = await uploadFile(file, "image");
      const imageUrl = data.url || data.path || data.key || "";
      setForm({ ...form, image: imageUrl });
    } catch (err) {
      console.error("Image upload error:", err);
      alert("Erro ao fazer upload da imagem");
    } finally {
      setUploading(false);
    }
  };

  // Toggle product in form
  const toggleProduct = (productId: string) => {
    setForm((prev) => {
      const exists = prev.productIds.includes(productId);
      return {
        ...prev,
        productIds: exists
          ? prev.productIds.filter((id) => id !== productId)
          : [...prev.productIds, productId],
      };
    });
  };

  // Select/deselect all filtered products
  const selectAllFiltered = () => {
    const filteredIds = getFilteredProducts().map((p) => p.id);
    const allSelected = filteredIds.every((id) => form.productIds.includes(id));
    if (allSelected) {
      setForm((prev) => ({
        ...prev,
        productIds: prev.productIds.filter((id) => !filteredIds.includes(id)),
      }));
    } else {
      setForm((prev) => ({
        ...prev,
        productIds: [...new Set([...prev.productIds, ...filteredIds])],
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const cleaned: Record<string, any> = { ...form };
      if (!cleaned.image) cleaned.image = null;
      if (!cleaned.title) cleaned.title = null;
      if (!cleaned.subtitle) cleaned.subtitle = null;
      if (!cleaned.ctaText) cleaned.ctaText = null;
      if (!cleaned.description) cleaned.description = null;

      if (editingId) {
        await updateCollection(editingId, cleaned);
      } else {
        await createCollection(cleaned);
      }
      setShowForm(false);
      setEditingId(null);
      setForm({ ...emptyForm });
      setProductSearch("");
      await loadData();
    } catch (err: any) {
      alert("Erro: " + (err.message || "Falha ao salvar"));
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (col: Collection) => {
    setForm({
      name: col.name || "",
      slug: col.slug || "",
      description: col.description || "",
      image: col.image || "",
      title: col.title || "",
      subtitle: col.subtitle || "",
      ctaText: col.ctaText || "",
      isActive: col.isActive,
      productIds: (col.products || []).map((p) => p.id),
    });
    setEditingId(col.id);
    setProductSearch("");
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Remover esta coleção?")) return;
    try {
      await deleteCollection(id);
      await loadData();
    } catch (err: any) {
      alert("Erro: " + err.message);
    }
  };

  const toggleActive = async (col: Collection) => {
    try {
      await updateCollection(col.id, { isActive: !col.isActive });
      await loadData();
    } catch (err: any) {
      alert("Erro: " + err.message);
    }
  };

  // Get product thumbnail URL
  const getProductThumb = (product: any): string | null => {
    if (!product.images?.length) return null;
    const img = product.images[0];
    const url = typeof img === "string" ? img : img.url;
    if (!url) return null;
    return url.startsWith("http") ? url : `${API_BASE}${url}`;
  };

  // Filter products for selection
  const getFilteredProducts = () => {
    if (!productSearch) return products;
    const q = productSearch.toLowerCase();
    return products.filter(
      (p) =>
        p.name?.toLowerCase().includes(q) ||
        p.sku?.toLowerCase().includes(q) ||
        p.category?.name?.toLowerCase().includes(q)
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-gray-400">Carregando...</div>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 max-w-3xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Coleções</h1>
          <p className="text-gray-500 text-sm mt-1">
            {collections.length} coleção{collections.length !== 1 ? "ões" : ""}
          </p>
        </div>
        <button
          onClick={() => {
            setForm({ ...emptyForm });
            setEditingId(null);
            setProductSearch("");
            setShowForm(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 bg-white text-black text-sm font-semibold rounded-lg hover:bg-gray-100 transition-colors"
        >
          <Plus size={14} />
          Nova Coleção
        </button>
      </div>

      {/* ═══════════════════ FORM MODAL ═══════════════════ */}
      {showForm && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-start justify-center p-4 overflow-y-auto">
          <div className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-lg my-8">
            {/* Header */}
            <div className="flex items-center justify-between p-5 border-b border-gray-800 sticky top-0 bg-gray-900 rounded-t-2xl z-10">
              <h2 className="text-lg font-semibold text-white">
                {editingId ? "Editar Coleção" : "Nova Coleção"}
              </h2>
              <button
                onClick={() => setShowForm(false)}
                className="text-gray-400 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {/* Name */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Nome *
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-gray-600"
                  required
                />
              </div>

              {/* Slug */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Slug
                </label>
                <input
                  type="text"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-gray-600"
                  required
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Descrição
                </label>
                <textarea
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  rows={2}
                  className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-gray-600 resize-y"
                />
              </div>

              {/* Image upload */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Imagem do Banner
                </label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    disabled={uploading}
                    className="inline-flex items-center gap-2 px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-gray-300 hover:border-gray-600 transition-colors disabled:opacity-50"
                  >
                    <ImagePlus size={14} />
                    {uploading ? "Enviando..." : "Upload"}
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                  {form.image && (
                    <div className="relative w-16 h-16 rounded-lg overflow-hidden border border-gray-700">
                      <img
                        src={
                          form.image.startsWith("http")
                            ? form.image
                            : `${API_BASE}${form.image}`
                        }
                        alt="Preview"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, image: "" })}
                        className="absolute top-0 right-0 bg-red-600 text-white p-0.5 rounded-bl"
                      >
                        <X size={10} />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Banner title */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Título do Banner
                </label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Ex: Verão 2025"
                  className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-gray-600"
                />
              </div>

              {/* Banner subtitle */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Subtítulo do Banner
                </label>
                <input
                  type="text"
                  value={form.subtitle}
                  onChange={(e) =>
                    setForm({ ...form, subtitle: e.target.value })
                  }
                  placeholder="Ex: Confira as novidades"
                  className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-gray-600"
                />
              </div>

              {/* CTA text */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Texto do Botão CTA
                </label>
                <input
                  type="text"
                  value={form.ctaText}
                  onChange={(e) => setForm({ ...form, ctaText: e.target.value })}
                  placeholder="Ex: Ver Coleção"
                  className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-gray-600"
                />
              </div>

              {/* Active toggle */}
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, isActive: !form.isActive })}
                  className={`relative w-10 h-5 rounded-full transition-colors ${
                    form.isActive ? "bg-green-600" : "bg-gray-700"
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform ${
                      form.isActive ? "translate-x-5" : ""
                    }`}
                  />
                </button>
                <span className="text-sm text-gray-300">
                  {form.isActive ? "Ativa" : "Inativa"}
                </span>
              </div>

              {/* ── Products Selection ── */}
              <div className="border-t border-gray-800 pt-4">
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-medium text-gray-300">
                    Produtos da Coleção
                  </label>
                  <span className="text-xs text-gray-500">
                    {form.productIds.length} selecionado{form.productIds.length !== 1 ? "s" : ""}
                  </span>
                </div>

                {/* Search products */}
                <div className="relative mb-2">
                  <Search
                    size={14}
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500"
                  />
                  <input
                    type="text"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Buscar produtos por nome, SKU ou categoria..."
                    className="w-full pl-8 pr-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-xs text-white placeholder-gray-500 focus:outline-none focus:border-gray-600"
                  />
                </div>

                {/* Select all */}
                {getFilteredProducts().length > 0 && (
                  <button
                    type="button"
                    onClick={selectAllFiltered}
                    className="text-xs text-blue-400 hover:text-blue-300 mb-2"
                  >
                    {getFilteredProducts().every((p) => form.productIds.includes(p.id))
                      ? "Desmarcar todos"
                      : "Selecionar todos"}
                  </button>
                )}

                {/* Product list */}
                <div className="max-h-52 overflow-y-auto border border-gray-700 rounded-lg bg-gray-800">
                  {getFilteredProducts().length === 0 ? (
                    <div className="py-6 text-center">
                      <Package size={20} className="mx-auto text-gray-600 mb-1" />
                      <p className="text-xs text-gray-500">
                        {productSearch ? "Nenhum produto encontrado" : "Nenhum produto cadastrado"}
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-700/50">
                      {getFilteredProducts().map((product) => {
                        const isSelected = form.productIds.includes(product.id);
                        const thumb = getProductThumb(product);
                        return (
                          <button
                            key={product.id}
                            type="button"
                            onClick={() => toggleProduct(product.id)}
                            className={`w-full flex items-center gap-3 px-3 py-2 text-left transition-colors ${
                              isSelected
                                ? "bg-blue-900/20 hover:bg-blue-900/30"
                                : "hover:bg-gray-700/50"
                            }`}
                          >
                            {/* Checkbox */}
                            <div
                              className={`w-4 h-4 rounded flex items-center justify-center flex-shrink-0 border transition-colors ${
                                isSelected
                                  ? "bg-blue-500 border-blue-500"
                                  : "border-gray-600"
                              }`}
                            >
                              {isSelected && <Check size={10} className="text-white" />}
                            </div>

                            {/* Thumbnail */}
                            <div className="w-8 h-8 rounded bg-gray-700 flex-shrink-0 overflow-hidden">
                              {thumb ? (
                                <img src={thumb} alt="" className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center">
                                  <Package size={10} className="text-gray-500" />
                                </div>
                              )}
                            </div>

                            {/* Info */}
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-medium text-white truncate">
                                {product.name}
                              </p>
                              <p className="text-[10px] text-gray-500">
                                {product.category?.name || "Sem categoria"}
                                {" • R$ "}
                                {Number(product.price).toFixed(2)}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Selected products preview */}
                {form.productIds.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {form.productIds.map((pid) => {
                      const p = products.find((pr) => pr.id === pid);
                      if (!p) return null;
                      const thumb = getProductThumb(p);
                      return (
                        <div
                          key={pid}
                          className="relative group"
                          title={p.name}
                        >
                          <div className="w-9 h-9 rounded-lg overflow-hidden border border-gray-600">
                            {thumb ? (
                              <img src={thumb} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full bg-gray-700 flex items-center justify-center">
                                <Package size={10} className="text-gray-500" />
                              </div>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleProduct(pid);
                            }}
                            className="absolute -top-1 -right-1 w-4 h-4 bg-red-600 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <X size={8} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Actions */}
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
                  {saving
                    ? "Salvando..."
                    : editingId
                    ? "Salvar"
                    : "Criar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═══════════════════ COLLECTION LIST ═══════════════════ */}
      {collections.length === 0 ? (
        <div className="text-center py-16">
          <Layers size={40} className="text-gray-700 mx-auto mb-3" />
          <p className="text-gray-500">Nenhuma coleção cadastrada</p>
          <p className="text-gray-600 text-sm mt-1">
            Crie coleções para organizar seus produtos em banners e campanhas
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {collections.map((col) => (
            <div
              key={col.id}
              className="p-4 bg-gray-900 border border-gray-800 rounded-xl hover:border-gray-700 transition-colors"
            >
              <div className="flex items-center gap-4">
                {/* Image thumbnail */}
                <div className="w-12 h-12 rounded-lg overflow-hidden bg-gray-800 border border-gray-700 flex-shrink-0">
                  {col.image ? (
                    <img
                      src={
                        col.image.startsWith("http")
                          ? col.image
                          : `${API_BASE}${col.image}`
                      }
                      alt={col.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Layers size={18} className="text-gray-600" />
                    </div>
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-medium text-white truncate">
                      {col.name}
                    </h3>
                    {col.title && (
                      <span className="text-[10px] px-1.5 py-0.5 bg-blue-900/40 text-blue-300 rounded">
                        {col.title}
                      </span>
                    )}
                    {!col.isActive && (
                      <span className="text-[10px] px-1.5 py-0.5 bg-gray-800 text-gray-500 rounded">
                        Inativa
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 truncate">
                    /{col.slug}
                    {col.subtitle ? ` • ${col.subtitle}` : ""}
                    {col.ctaText ? ` • CTA: "${col.ctaText}"` : ""}
                    {" • "}
                    {col._count?.products ?? col.products?.length ?? 0} produto(s)
                  </p>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1 flex-shrink-0">
                  <button
                    onClick={() => toggleActive(col)}
                    className="p-2 text-gray-500 hover:text-white rounded-lg hover:bg-white/5"
                    title={col.isActive ? "Desativar" : "Ativar"}
                  >
                    {col.isActive ? <Eye size={14} /> : <EyeOff size={14} />}
                  </button>
                  <button
                    onClick={() => handleEdit(col)}
                    className="p-2 text-gray-500 hover:text-white rounded-lg hover:bg-white/5"
                  >
                    <Edit3 size={14} />
                  </button>
                  <button
                    onClick={() => handleDelete(col.id)}
                    className="p-2 text-gray-500 hover:text-red-400 rounded-lg hover:bg-red-500/5"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              {/* Product thumbnails in this collection */}
              {col.products && col.products.length > 0 && (
                <div className="mt-3 pt-3 border-t border-gray-800/50">
                  <div className="flex flex-wrap gap-1.5">
                    {col.products.slice(0, 12).map((p) => {
                      const thumbUrl =
                        p.images?.[0]?.url
                          ? p.images[0].url.startsWith("http")
                            ? p.images[0].url
                            : `${API_BASE}${p.images[0].url}`
                          : null;
                      return (
                        <div
                          key={p.id}
                          className="w-8 h-8 rounded bg-gray-800 overflow-hidden border border-gray-700"
                          title={p.name}
                        >
                          {thumbUrl ? (
                            <img
                              src={thumbUrl}
                              alt={p.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Package size={10} className="text-gray-600" />
                            </div>
                          )}
                        </div>
                      );
                    })}
                    {col.products.length > 12 && (
                      <div className="w-8 h-8 rounded bg-gray-800 border border-gray-700 flex items-center justify-center">
                        <span className="text-[9px] text-gray-400 font-medium">
                          +{col.products.length - 12}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
