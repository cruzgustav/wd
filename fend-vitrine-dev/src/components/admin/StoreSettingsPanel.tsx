import { useState, useEffect, useRef } from "react";
import {
  Settings,
  Save,
  Upload,
  Store as StoreIcon,
  CreditCard,
  Globe,
  MapPin,
  Image,
  Eye,
  EyeOff,
  Check,
  Loader2,
} from "lucide-react";
import {
  fetchMyStore,
  updateStore,
  fetchSettings,
  updateSettings,
} from "../../lib/admin-api";

const API_BASE =
  typeof window === "undefined"
    ? "http://localhost:3000"
    : (import.meta as any).env?.VITE_API_URL ?? "http://localhost:3000";

type TabId = "info" | "logo" | "payment" | "shipping" | "social" | "address";

export default function StoreSettingsPanel() {
  const [store, setStore] = useState<any>(null);
  const [settings, setSettings] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>("info");
  const [showSecret, setShowSecret] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    async function load() {
      try {
        const [storeData, settingsData] = await Promise.all([
          fetchMyStore(),
          fetchSettings(),
        ]);
        setStore(storeData.store || storeData);
        setSettings(settingsData.settings || settingsData || {});
      } catch (err) {
        console.error("Failed to load store settings:", err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleSave = async () => {
    if (!store) return;
    setSaving(true);
    setSaved(false);
    try {
      // Save store fields — send values including empty/null for logo/banner
      const storeData: Record<string, any> = {};
      const nullableFields = ["logo", "banner"]; // fields that can be cleared (set to null)
      const storeFields = [
        "name", "description", "slug", "logo", "banner", "email", "phone",
        "whatsapp", "instagram", "facebook", "twitter", "tiktok", "website",
        "address", "city", "state", "zipCode", "country",
        "infinityPayClientId", "infinityPayClientSecret",
      ];
      for (const key of storeFields) {
        const val = store[key];
        if (nullableFields.includes(key)) {
          // Logo/banner: send null if empty (allows clearing the field)
          if (val === "" || val === null || val === undefined) {
            storeData[key] = null;
          } else {
            // Normalize: strip API_BASE prefix so we store relative URLs in the DB
            // This ensures URLs work from any domain (not just localhost)
            let normalized = val;
            if (typeof normalized === "string" && normalized.startsWith(API_BASE + "/")) {
              normalized = normalized.slice(API_BASE.length); // e.g. /uploads/abc.webp
            }
            storeData[key] = normalized;
          }
        } else if (val !== undefined && val !== null && val !== "") {
          storeData[key] = val;
        }
      }

      // Clean settings data — only send known settings fields with proper values
      const settingsData: Record<string, any> = {};
      if (settings) {
        const settingsFields = [
          "defaultShipping", "freeShippingMin", "minOrderAmount",
          "taxEnabled", "taxRate", "taxIncluded",
          "guestCheckout", "requireLogin",
          "acceptCreditCard", "acceptPix", "acceptBoleto",
          "termsUrl", "privacyUrl", "refundPolicy",
          "businessHours", "emailNotifications", "smsNotifications",
          "orderConfirmation", "orderShipped", "orderDelivered",
        ];
        for (const key of settingsFields) {
          if (settings[key] !== undefined) {
            const val = settings[key];
            // Skip empty strings for URL fields (they fail z.string().url())
            if ((key === "termsUrl" || key === "privacyUrl") && (val === "" || val === null)) continue;
            settingsData[key] = val;
          }
        }
      }

      const [storeResult, settingsResult] = await Promise.all([
        updateStore(storeData),
        Object.keys(settingsData).length > 0 ? updateSettings(settingsData) : Promise.resolve(),
      ]);

      if (storeResult?.store) {
        setStore(storeResult.store);
      }
      if (settingsResult?.settings) {
        setSettings(settingsResult.settings);
      }

      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: any) {
      alert("Erro ao salvar: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const updateStoreField = (key: string, value: any) => {
    setStore((prev: any) => ({ ...prev, [key]: value }));
  };

  const updateSettingsField = (key: string, value: any) => {
    setSettings((prev: any) => ({ ...prev, [key]: value }));
  };

  const handleUpload = async (file: File, field: "logo" | "banner") => {
    setUploading(true);
    try {
      const token = localStorage.getItem("vitrine_admin_token");
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch(`${API_BASE}/api/upload`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Erro no upload");
      }

      const data = await res.json();
      const url = data.url;

      // Store the RELATIVE URL (e.g., /uploads/abc.webp) in the database.
      // resolveUrl() on the public store will prepend the correct API base.
      // For the admin preview we resolve it locally.
      updateStoreField(field, url);
    } catch (err: any) {
      alert("Erro no upload: " + err.message);
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-gray-400">Carregando...</div>
      </div>
    );
  }

  if (!store) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-gray-400">Nenhuma loja encontrada</div>
      </div>
    );
  }

  const TABS: { id: TabId; label: string; icon: any }[] = [
    { id: "info", label: "Informações", icon: StoreIcon },
    { id: "logo", label: "Logo & Banner", icon: Image },
    { id: "payment", label: "Pagamento", icon: CreditCard },
    { id: "shipping", label: "Envio & Taxas", icon: Globe },
    { id: "social", label: "Redes Sociais", icon: Globe },
    { id: "address", label: "Endereço", icon: MapPin },
  ];

  const inputClass =
    "w-full px-3 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white placeholder-gray-500 focus:outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-600 transition-colors";

  const labelClass = "block text-sm font-medium text-gray-300 mb-1.5";

  return (
    <div className="p-6 lg:p-8 max-w-3xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <Settings size={24} />
            Configurações da Loja
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            Gerencie nome, logo, pagamento e mais
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving || uploading}
          className="inline-flex items-center gap-2 px-4 py-2 bg-white text-black text-sm font-semibold rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-50"
        >
          {saving ? (
            <Loader2 size={14} className="animate-spin" />
          ) : saved ? (
            <Check size={14} className="text-green-600" />
          ) : (
            <Save size={14} />
          )}
          {saving ? "Salvando..." : saved ? "Salvo!" : "Salvar"}
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-gray-900 p-1 rounded-lg border border-gray-800 overflow-x-auto">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? "bg-white text-black"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              <Icon size={14} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Info Tab */}
      {activeTab === "info" && (
        <div className="space-y-4">
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <label className={labelClass}>Nome da Loja</label>
            <input
              type="text"
              value={store.name || ""}
              onChange={(e) => updateStoreField("name", e.target.value)}
              className={inputClass}
              placeholder="Nome da sua loja"
            />
          </div>

          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <label className={labelClass}>Slug (Link da Vitrine)</label>
            <input
              type="text"
              value={store.slug || ""}
              onChange={(e) => updateStoreField("slug", e.target.value)}
              className={inputClass}
              placeholder="minha-loja"
            />
            <p className="text-xs text-gray-500 mt-1.5">
              Usado no link da vitrine. Apenas letras minúsculas, números e hífens.
            </p>
          </div>

          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <label className={labelClass}>Descrição</label>
            <textarea
              value={store.description || ""}
              onChange={(e) => updateStoreField("description", e.target.value)}
              className={`${inputClass} min-h-[80px] resize-y`}
              placeholder="Descreva sua loja..."
              rows={3}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
              <label className={labelClass}>Email</label>
              <input
                type="email"
                value={store.email || ""}
                onChange={(e) => updateStoreField("email", e.target.value)}
                className={inputClass}
                placeholder="contato@loja.com"
              />
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
              <label className={labelClass}>Telefone</label>
              <input
                type="text"
                value={store.phone || ""}
                onChange={(e) => updateStoreField("phone", e.target.value)}
                className={inputClass}
                placeholder="(11) 99999-9999"
              />
            </div>
          </div>

          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <label className={labelClass}>WhatsApp</label>
            <input
              type="text"
              value={store.whatsapp || ""}
              onChange={(e) => updateStoreField("whatsapp", e.target.value)}
              className={inputClass}
              placeholder="5511999999999"
            />
          </div>
        </div>
      )}

      {/* Logo & Banner Tab */}
      {activeTab === "logo" && (
        <div className="space-y-6">
          {/* Logo */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <label className={labelClass}>Logo da Loja</label>
            <p className="text-xs text-gray-500 mb-3">
              Aparece como um círculo ao lado do nome da loja no header. Recomendado: imagem quadrada, 200x200px mínimo.
            </p>
            {store.logo ? (
              <div className="flex items-center gap-4 mb-3">
                <img
                  src={store.logo.startsWith("http") || store.logo.startsWith("data:") ? store.logo : `${API_BASE}${store.logo}`}
                  alt="Logo"
                  className="w-20 h-20 rounded-full object-cover border-2 border-gray-700"
                />
                <div>
                  <p className="text-sm text-white font-medium">Logo atual</p>
                  <button
                    onClick={() => updateStoreField("logo", "")}
                    className="text-xs text-red-400 hover:text-red-300 mt-1"
                  >
                    Remover logo
                  </button>
                </div>
              </div>
            ) : (
              <div className="w-20 h-20 rounded-full bg-gray-800 border-2 border-dashed border-gray-600 flex items-center justify-center mb-3">
                <StoreIcon size={24} className="text-gray-600" />
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleUpload(file, "logo");
              }}
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="inline-flex items-center gap-2 px-3 py-2 bg-gray-800 text-sm text-white rounded-lg border border-gray-700 hover:border-gray-600 transition-colors disabled:opacity-50"
            >
              {uploading ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Upload size={14} />
              )}
              {uploading ? "Enviando..." : "Enviar Logo"}
            </button>
            <div className="mt-3">
              <label className="text-xs text-gray-500">Ou cole uma URL:</label>
              <input
                type="text"
                value={store.logo || ""}
                onChange={(e) => updateStoreField("logo", e.target.value)}
                className={`${inputClass} mt-1`}
                placeholder="https://..."
              />
            </div>
          </div>

          {/* Banner */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <label className={labelClass}>Banner da Loja</label>
            <p className="text-xs text-gray-500 mb-3">
              Imagem de destaque no topo da página. Recomendado: 1200x400px.
            </p>
            {store.banner ? (
              <div className="mb-3">
                <img
                  src={store.banner.startsWith("http") || store.banner.startsWith("data:") ? store.banner : `${API_BASE}${store.banner}`}
                  alt="Banner"
                  className="w-full h-32 object-cover rounded-lg border border-gray-700"
                />
                <button
                  onClick={() => updateStoreField("banner", "")}
                  className="text-xs text-red-400 hover:text-red-300 mt-2"
                >
                  Remover banner
                </button>
              </div>
            ) : (
              <div className="w-full h-24 rounded-lg bg-gray-800 border-2 border-dashed border-gray-600 flex items-center justify-center mb-3">
                <Image size={24} className="text-gray-600" />
              </div>
            )}
            <input
              ref={bannerInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleUpload(file, "banner");
              }}
            />
            <button
              onClick={() => bannerInputRef.current?.click()}
              disabled={uploading}
              className="inline-flex items-center gap-2 px-3 py-2 bg-gray-800 text-sm text-white rounded-lg border border-gray-700 hover:border-gray-600 transition-colors disabled:opacity-50"
            >
              {uploading ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Upload size={14} />
              )}
              {uploading ? "Enviando..." : "Enviar Banner"}
            </button>
            <div className="mt-3">
              <label className="text-xs text-gray-500">Ou cole uma URL:</label>
              <input
                type="text"
                value={store.banner || ""}
                onChange={(e) => updateStoreField("banner", e.target.value)}
                className={`${inputClass} mt-1`}
                placeholder="https://..."
              />
            </div>
          </div>
        </div>
      )}

      {/* Payment Tab */}
      {activeTab === "payment" && (
        <div className="space-y-4">
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
              <CreditCard size={16} />
              Gateway de Pagamento — InfinityPay
            </h3>
            <p className="text-xs text-gray-500 mb-4">
              Configure as credenciais do InfinityPay para processar pagamentos na sua loja. Essas informações são criptografadas e seguras.
            </p>
            <div className="space-y-4">
              <div>
                <label className={labelClass}>Client ID</label>
                <input
                  type="text"
                  value={store.infinityPayClientId || ""}
                  onChange={(e) =>
                    updateStoreField("infinityPayClientId", e.target.value)
                  }
                  className={inputClass}
                  placeholder="Seu Client ID da InfinityPay"
                />
              </div>
              <div>
                <label className={labelClass}>Client Secret</label>
                <div className="relative">
                  <input
                    type={showSecret ? "text" : "password"}
                    value={store.infinityPayClientSecret || ""}
                    onChange={(e) =>
                      updateStoreField("infinityPayClientSecret", e.target.value)
                    }
                    className={`${inputClass} pr-10`}
                    placeholder="Seu Client Secret da InfinityPay"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSecret(!showSecret)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white p-1"
                  >
                    {showSecret ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Payment methods */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <h3 className="text-white font-semibold mb-3">Métodos de Pagamento</h3>
            <div className="space-y-3">
              {[
                { key: "acceptCreditCard", label: "Cartão de Crédito" },
                { key: "acceptPix", label: "PIX" },
                { key: "acceptBoleto", label: "Boleto Bancário" },
              ].map((method) => (
                <div
                  key={method.key}
                  className="flex items-center justify-between"
                >
                  <span className="text-sm text-gray-300">{method.label}</span>
                  <button
                    onClick={() =>
                      updateSettingsField(
                        method.key,
                        !(settings?.[method.key] ?? true)
                      )
                    }
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      settings?.[method.key] ?? true
                        ? "bg-white"
                        : "bg-gray-700"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full transition-transform ${
                        settings?.[method.key] ?? true
                          ? "translate-x-6 bg-gray-900"
                          : "translate-x-1 bg-gray-400"
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Shipping & Taxes Tab */}
      {activeTab === "shipping" && (
        <div className="space-y-4">
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <h3 className="text-white font-semibold mb-3">Frete</h3>
            <div className="space-y-4">
              <div>
                <label className={labelClass}>Frete Padrão (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  value={settings?.defaultShipping ?? 0}
                  onChange={(e) =>
                    updateSettingsField(
                      "defaultShipping",
                      parseFloat(e.target.value) || 0
                    )
                  }
                  className={inputClass}
                  placeholder="0.00"
                />
              </div>
              <div>
                <label className={labelClass}>Frete Grátis a partir de (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  value={settings?.freeShippingMin ?? ""}
                  onChange={(e) =>
                    updateSettingsField(
                      "freeShippingMin",
                      e.target.value ? parseFloat(e.target.value) : null
                    )
                  }
                  className={inputClass}
                  placeholder="Deixe vazio para desativar"
                />
              </div>
              <div>
                <label className={labelClass}>Pedido Mínimo (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  value={settings?.minOrderAmount ?? ""}
                  onChange={(e) =>
                    updateSettingsField(
                      "minOrderAmount",
                      e.target.value ? parseFloat(e.target.value) : null
                    )
                  }
                  className={inputClass}
                  placeholder="Deixe vazio para sem mínimo"
                />
              </div>
            </div>
          </div>

          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <h3 className="text-white font-semibold mb-3">Taxas</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-white">Cobrar Taxa</p>
                  <p className="text-xs text-gray-500">
                    Ativar cobrança de taxa sobre pedidos
                  </p>
                </div>
                <button
                  onClick={() =>
                    updateSettingsField("taxEnabled", !settings?.taxEnabled)
                  }
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    settings?.taxEnabled ? "bg-white" : "bg-gray-700"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full transition-transform ${
                      settings?.taxEnabled
                        ? "translate-x-6 bg-gray-900"
                        : "translate-x-1 bg-gray-400"
                    }`}
                  />
                </button>
              </div>
              {settings?.taxEnabled && (
                <>
                  <div>
                    <label className={labelClass}>Taxa (%)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="100"
                      value={settings?.taxRate ?? 0}
                      onChange={(e) =>
                        updateSettingsField(
                          "taxRate",
                          parseFloat(e.target.value) || 0
                        )
                      }
                      className={inputClass}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-white">Taxa Incluída no Preço</p>
                      <p className="text-xs text-gray-500">
                        Os preços já incluem a taxa
                      </p>
                    </div>
                    <button
                      onClick={() =>
                        updateSettingsField("taxIncluded", !settings?.taxIncluded)
                      }
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        settings?.taxIncluded ? "bg-white" : "bg-gray-700"
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full transition-transform ${
                          settings?.taxIncluded
                            ? "translate-x-6 bg-gray-900"
                            : "translate-x-1 bg-gray-400"
                        }`}
                      />
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <h3 className="text-white font-semibold mb-3">Checkout</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-white">Checkout para Visitantes</p>
                  <p className="text-xs text-gray-500">
                    Permitir compras sem criar conta
                  </p>
                </div>
                <button
                  onClick={() =>
                    updateSettingsField("guestCheckout", !settings?.guestCheckout)
                  }
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    settings?.guestCheckout ?? true
                      ? "bg-white"
                      : "bg-gray-700"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full transition-transform ${
                      settings?.guestCheckout ?? true
                        ? "translate-x-6 bg-gray-900"
                        : "translate-x-1 bg-gray-400"
                    }`}
                  />
                </button>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-white">Login Obrigatório</p>
                  <p className="text-xs text-gray-500">
                    Clientes precisam logar antes de comprar
                  </p>
                </div>
                <button
                  onClick={() =>
                    updateSettingsField("requireLogin", !settings?.requireLogin)
                  }
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    settings?.requireLogin ? "bg-white" : "bg-gray-700"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full transition-transform ${
                      settings?.requireLogin
                        ? "translate-x-6 bg-gray-900"
                        : "translate-x-1 bg-gray-400"
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Social Tab */}
      {activeTab === "social" && (
        <div className="space-y-4">
          {[
            { key: "instagram", label: "Instagram", placeholder: "@seuperfil" },
            { key: "facebook", label: "Facebook", placeholder: "https://facebook.com/..." },
            { key: "twitter", label: "Twitter / X", placeholder: "@seuusuario" },
            { key: "tiktok", label: "TikTok", placeholder: "@seuperfil" },
            { key: "website", label: "Website", placeholder: "https://..." },
          ].map((social) => (
            <div
              key={social.key}
              className="bg-gray-900 border border-gray-800 rounded-xl p-4"
            >
              <label className={labelClass}>{social.label}</label>
              <input
                type="text"
                value={store[social.key] || ""}
                onChange={(e) => updateStoreField(social.key, e.target.value)}
                className={inputClass}
                placeholder={social.placeholder}
              />
            </div>
          ))}
        </div>
      )}

      {/* Address Tab */}
      {activeTab === "address" && (
        <div className="space-y-4">
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <label className={labelClass}>Endereço</label>
            <input
              type="text"
              value={store.address || ""}
              onChange={(e) => updateStoreField("address", e.target.value)}
              className={inputClass}
              placeholder="Rua, número, complemento"
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
              <label className={labelClass}>Cidade</label>
              <input
                type="text"
                value={store.city || ""}
                onChange={(e) => updateStoreField("city", e.target.value)}
                className={inputClass}
                placeholder="Cidade"
              />
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
              <label className={labelClass}>Estado</label>
              <input
                type="text"
                value={store.state || ""}
                onChange={(e) => updateStoreField("state", e.target.value)}
                className={inputClass}
                placeholder="UF"
              />
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
              <label className={labelClass}>CEP</label>
              <input
                type="text"
                value={store.zipCode || ""}
                onChange={(e) => updateStoreField("zipCode", e.target.value)}
                className={inputClass}
                placeholder="00000-000"
              />
            </div>
          </div>
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <label className={labelClass}>País</label>
            <input
              type="text"
              value={store.country || "Brasil"}
              onChange={(e) => updateStoreField("country", e.target.value)}
              className={inputClass}
            />
          </div>
        </div>
      )}
    </div>
  );
}
