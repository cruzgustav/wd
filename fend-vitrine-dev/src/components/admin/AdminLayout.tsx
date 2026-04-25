import { useState } from "react";
import {
  LayoutDashboard,
  Blocks,
  Palette,
  ShoppingBag,
  FolderOpen,
  Layers,
  ClipboardList,
  Settings,
  LogOut,
  ExternalLink,
  Menu,
  X,
  ChevronRight,
} from "lucide-react";
import { useAdminStore } from "../../store/useAdminStore";
import { clearToken, getToken, getUser } from "../../lib/admin-api";

interface AdminLayoutProps {
  children: React.ReactNode;
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "builder", label: "Page Builder", icon: Blocks },
  { id: "customize", label: "Personalizar", icon: Palette },
  { id: "products", label: "Produtos", icon: ShoppingBag },
  { id: "categories", label: "Categorias", icon: FolderOpen },
  { id: "collections", label: "Coleções", icon: Layers },
  { id: "orders", label: "Pedidos", icon: ClipboardList },
  { id: "settings", label: "Configurações", icon: Settings },
];

export default function AdminLayout({
  children,
  activeTab,
  onTabChange,
}: AdminLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { store, logout } = useAdminStore();
  const user = getUser();

  const storeId = store?.id;
  const storeUrl = storeId ? `/${storeId}` : "/";

  const handleLogout = () => {
    clearToken();
    logout();
    window.location.href = "/admin/login";
  };

  return (
    <div className="h-screen bg-gray-950 flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-gray-900 border-r border-gray-800 transform transition-transform duration-200 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="p-5 border-b border-gray-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-white rounded-lg flex items-center justify-center">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /><rect x="14" y="14" width="7" height="7" />
                  </svg>
                </div>
                <div>
                  <h1 className="text-white font-bold text-lg leading-none">
                    Vitrine
                  </h1>
                  <span className="text-gray-500 text-xs">Admin</span>
                </div>
              </div>
              <button
                onClick={() => setSidebarOpen(false)}
                className="lg:hidden text-gray-400 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {/* Store info */}
          {store && (
            <div className="px-5 py-3 border-b border-gray-800">
              <p className="text-sm font-medium text-white truncate">
                {store.name}
              </p>
              <p className="text-xs text-gray-500 truncate">
                {store.slug || store.id}
              </p>
            </div>
          )}

          {/* Nav */}
          <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onTabChange(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-white/10 text-white"
                      : "text-gray-400 hover:text-white hover:bg-white/5"
                  }`}
                >
                  <Icon size={18} />
                  {item.label}
                  {isActive && (
                    <ChevronRight
                      size={14}
                      className="ml-auto opacity-50"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Footer actions */}
          <div className="p-3 border-t border-gray-800 space-y-1">
            {storeId && (
              <a
                href={storeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-gray-400 hover:text-white hover:bg-white/5 transition-colors w-full"
              >
                <ExternalLink size={18} />
                Ver loja
              </a>
            )}
            <button
              onClick={handleLogout}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-gray-400 hover:text-red-400 hover:bg-red-500/5 transition-colors w-full"
            >
              <LogOut size={18} />
              Sair
            </button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 flex flex-col min-w-0 min-h-0">
        {/* Top bar (mobile) */}
        <header className="lg:hidden flex items-center gap-3 p-4 border-b border-gray-800 bg-gray-900 flex-shrink-0">
          <button
            onClick={() => setSidebarOpen(true)}
            className="text-gray-400 hover:text-white"
          >
            <Menu size={22} />
          </button>
          <h2 className="text-white font-semibold">
            {NAV_ITEMS.find((i) => i.id === activeTab)?.label || "Admin"}
          </h2>
        </header>

        {/* Page content */}
        <div className="flex-1 overflow-y-auto min-h-0">{children}</div>
      </main>
    </div>
  );
}
