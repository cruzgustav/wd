import { useState, useEffect } from "react";
import {
  ShoppingBag,
  FolderOpen,
  Eye,
  Blocks,
  ExternalLink,
  TrendingUp,
  Package,
} from "lucide-react";
import { fetchMyStore, fetchProducts, fetchCategories } from "../../lib/admin-api";

export default function AdminDashboard({
  onNavigate,
}: {
  onNavigate: (tab: string) => void;
}) {
  const [store, setStore] = useState<any>(null);
  const [stats, setStats] = useState({ products: 0, categories: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const storeData = await fetchMyStore();
        setStore(storeData.store || storeData);

        const [prodData, catData] = await Promise.all([
          fetchProducts({ limit: 1 }).catch(() => ({ products: [] })),
          fetchCategories().catch(() => []),
        ]);
        setStats({
          products: prodData.pagination?.total || prodData.products?.length || 0,
          categories: Array.isArray(catData) ? catData.length : catData.categories?.length || 0,
        });
      } catch (err) {
        console.error("Failed to load dashboard:", err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-gray-400">Carregando...</div>
      </div>
    );
  }

  const storeId = store?.id;

  return (
    <div className="p-6 lg:p-8 max-w-5xl">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">
          {store?.name || "Minha Loja"}
        </h1>
        <p className="text-gray-500 text-sm mt-1">
          Bem-vindo ao painel da sua loja
        </p>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        <button
          onClick={() => onNavigate("builder")}
          className="flex items-center gap-4 p-5 bg-gray-900 border border-gray-800 rounded-xl hover:border-gray-700 transition-colors text-left group"
        >
          <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center group-hover:bg-white/15 transition-colors">
            <Blocks size={22} className="text-white" />
          </div>
          <div>
            <h3 className="text-white font-semibold">Page Builder</h3>
            <p className="text-gray-500 text-sm">Monte sua página com blocos</p>
          </div>
        </button>

        <button
          onClick={() => onNavigate("customize")}
          className="flex items-center gap-4 p-5 bg-gray-900 border border-gray-800 rounded-xl hover:border-gray-700 transition-colors text-left group"
        >
          <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center group-hover:bg-white/15 transition-colors">
            <Package size={22} className="text-white" />
          </div>
          <div>
            <h3 className="text-white font-semibold">Personalizar</h3>
            <p className="text-gray-500 text-sm">Cores, fontes e layout</p>
          </div>
        </button>

        <button
          onClick={() => onNavigate("products")}
          className="flex items-center gap-4 p-5 bg-gray-900 border border-gray-800 rounded-xl hover:border-gray-700 transition-colors text-left group"
        >
          <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center group-hover:bg-white/15 transition-colors">
            <ShoppingBag size={22} className="text-white" />
          </div>
          <div>
            <h3 className="text-white font-semibold">Produtos</h3>
            <p className="text-gray-500 text-sm">Gerencie seu catálogo</p>
          </div>
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <div className="flex items-center gap-2 text-gray-500 mb-2">
            <ShoppingBag size={14} />
            <span className="text-xs font-medium">Produtos</span>
          </div>
          <p className="text-2xl font-bold text-white">{stats.products}</p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <div className="flex items-center gap-2 text-gray-500 mb-2">
            <FolderOpen size={14} />
            <span className="text-xs font-medium">Categorias</span>
          </div>
          <p className="text-2xl font-bold text-white">{stats.categories}</p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <div className="flex items-center gap-2 text-gray-500 mb-2">
            <Eye size={14} />
            <span className="text-xs font-medium">Visualizações</span>
          </div>
          <p className="text-2xl font-bold text-white">0</p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <div className="flex items-center gap-2 text-gray-500 mb-2">
            <TrendingUp size={14} />
            <span className="text-xs font-medium">Pedidos</span>
          </div>
          <p className="text-2xl font-bold text-white">0</p>
        </div>
      </div>

      {/* Store link */}
      {storeId && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-white font-medium">Sua loja está ao vivo</h3>
              <p className="text-gray-500 text-sm mt-0.5">
                Compartilhe o link com seus clientes
              </p>
            </div>
            <a
              href={`/${storeId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 bg-white text-black text-sm font-semibold rounded-lg hover:bg-gray-100 transition-colors"
            >
              <ExternalLink size={14} />
              Ver loja
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
