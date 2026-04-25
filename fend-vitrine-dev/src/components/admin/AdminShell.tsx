import { useState, useEffect } from "react";
import { getToken, getUser, setToken, setUser, fetchMyStore } from "../../lib/admin-api";
import { useAdminStore } from "../../store/useAdminStore";
import AdminLogin from "./AdminLogin";
import AdminLayout from "./AdminLayout";
import AdminDashboard from "./AdminDashboard";
import PageBuilder from "./PageBuilder";
import CustomizePanel from "./CustomizePanel";
import ProductsPanel from "./ProductsPanel";
import CategoriesPanel from "./CategoriesPanel";
import CollectionsPanel from "./CollectionsPanel";
import OrdersPanel from "./OrdersPanel";
import StoreSettingsPanel from "./StoreSettingsPanel";

export default function AdminShell() {
  const [authed, setAuthed] = useState(false);
  const [checking, setChecking] = useState(true);
  const [activeTab, setActiveTab] = useState("dashboard");
  const { setStore, logout } = useAdminStore();

  // Check existing auth on mount
  useEffect(() => {
    const token = getToken();
    const user = getUser();
    if (token && user) {
      loadStore();
    } else {
      setChecking(false);
    }
  }, []);

  const loadStore = async () => {
    try {
      const data = await fetchMyStore();
      const store = data.store || data;
      setStore(store);
      setAuthed(true);
    } catch {
      // Token expired or invalid
      logout();
    } finally {
      setChecking(false);
    }
  };

  const handleLoginSuccess = async () => {
    await loadStore();
  };

  if (checking) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-gray-400">Verificando autenticação...</div>
      </div>
    );
  }

  if (!authed) {
    return <AdminLogin onSuccess={handleLoginSuccess} />;
  }

  const renderContent = () => {
    switch (activeTab) {
      case "dashboard":
        return <AdminDashboard onNavigate={setActiveTab} />;
      case "builder":
        return <PageBuilder />;
      case "customize":
        return <CustomizePanel />;
      case "products":
        return <ProductsPanel />;
      case "categories":
        return <CategoriesPanel />;
      case "collections":
        return <CollectionsPanel />;
      case "orders":
        return <OrdersPanel />;
      case "settings":
        return <StoreSettingsPanel />;
      default:
        return <AdminDashboard onNavigate={setActiveTab} />;
    }
  };

  return (
    <AdminLayout activeTab={activeTab} onTabChange={setActiveTab}>
      {renderContent()}
    </AdminLayout>
  );
}
