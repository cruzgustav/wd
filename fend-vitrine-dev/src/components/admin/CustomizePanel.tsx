import { useState, useEffect } from "react";
import { Palette, Save, RotateCcw } from "lucide-react";
import {
  fetchCustomization,
  updateCustomization,
  fetchThemes,
  applyTheme,
} from "../../lib/admin-api";

const COLOR_FIELDS = [
  { key: "primaryColor", label: "Cor Principal" },
  { key: "secondaryColor", label: "Cor Secundária" },
  { key: "accentColor", label: "Cor de Destaque" },
  { key: "backgroundColor", label: "Fundo" },
  { key: "textColor", label: "Texto" },
  { key: "surfaceColor", label: "Superfície" },
  { key: "borderColor", label: "Bordas" },
  { key: "successColor", label: "Sucesso" },
  { key: "warningColor", label: "Aviso" },
  { key: "errorColor", label: "Erro" },
];

const FONT_OPTIONS = [
  "Inter",
  "Roboto",
  "Open Sans",
  "Lato",
  "Montserrat",
  "Poppins",
  "Raleway",
  "Playfair Display",
  "Merriweather",
  "Nunito",
];

const LAYOUT_OPTIONS = [
  { value: "modern", label: "Moderno" },
  { value: "classic", label: "Clássico" },
  { value: "minimal", label: "Minimalista" },
  { value: "bold", label: "Ousado" },
];

export default function CustomizePanel() {
  const [customization, setCustomization] = useState<any>(null);
  const [themes, setThemes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<"colors" | "typography" | "layout" | "themes">("colors");

  useEffect(() => {
    async function load() {
      try {
        const [custData, themesData] = await Promise.all([
          fetchCustomization(),
          fetchThemes(),
        ]);
        setCustomization(custData.customization || custData);
        setThemes(themesData.themes || []);
      } catch (err) {
        console.error("Failed to load customization:", err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleSave = async () => {
    if (!customization) return;
    setSaving(true);
    try {
      await updateCustomization(customization);
    } catch (err: any) {
      alert("Erro ao salvar: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleApplyTheme = async (slug: string) => {
    if (!confirm("Aplicar este tema? As cores e fontes atuais serão substituídas.")) return;
    try {
      const result = await applyTheme(slug);
      setCustomization(result.customization || result);
    } catch (err: any) {
      alert("Erro ao aplicar tema: " + err.message);
    }
  };

  const update = (key: string, value: any) => {
    setCustomization((prev: any) => ({ ...prev, [key]: value }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-gray-400">Carregando...</div>
      </div>
    );
  }

  if (!customization) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-gray-400">Nenhuma customização encontrada</div>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 max-w-3xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <Palette size={24} />
            Personalizar Loja
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            Altere cores, fontes e layout da sua vitrine
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-2 px-4 py-2 bg-white text-black text-sm font-semibold rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-50"
        >
          <Save size={14} />
          {saving ? "Salvando..." : "Salvar"}
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-gray-900 p-1 rounded-lg border border-gray-800">
        {[
          { id: "colors", label: "Cores" },
          { id: "typography", label: "Tipografia" },
          { id: "layout", label: "Layout" },
          { id: "themes", label: "Temas" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex-1 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? "bg-white text-black"
                : "text-gray-400 hover:text-white"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Colors Tab */}
      {activeTab === "colors" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {COLOR_FIELDS.map((field) => (
              <div
                key={field.key}
                className="bg-gray-900 border border-gray-800 rounded-xl p-4"
              >
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  {field.label}
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={customization[field.key] || "#000000"}
                    onChange={(e) => update(field.key, e.target.value)}
                    className="w-10 h-10 rounded-lg border border-gray-700 bg-transparent cursor-pointer"
                  />
                  <input
                    type="text"
                    value={customization[field.key] || ""}
                    onChange={(e) => update(field.key, e.target.value)}
                    className="flex-1 px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-gray-600"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Typography Tab */}
      {activeTab === "typography" && (
        <div className="space-y-4">
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Fonte dos Títulos
            </label>
            <select
              value={customization.headingFont || "Inter"}
              onChange={(e) => update("headingFont", e.target.value)}
              className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-gray-600"
            >
              {FONT_OPTIONS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Fonte do Corpo
            </label>
            <select
              value={customization.bodyFont || "Inter"}
              onChange={(e) => update("bodyFont", e.target.value)}
              className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-gray-600"
            >
              {FONT_OPTIONS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Tamanho Base
            </label>
            <select
              value={customization.baseFontSize || "16px"}
              onChange={(e) => update("baseFontSize", e.target.value)}
              className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-gray-600"
            >
              {["14px", "15px", "16px", "17px", "18px"].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {/* Preview */}
          <div
            className="bg-gray-900 border border-gray-800 rounded-xl p-6"
            style={{ backgroundColor: customization.backgroundColor || "#fff" }}
          >
            <h3
              style={{
                fontFamily: customization.headingFont,
                color: customization.textColor,
                fontWeight: 700,
                fontSize: "1.5rem",
              }}
            >
              Título de Exemplo
            </h3>
            <p
              style={{
                fontFamily: customization.bodyFont,
                color: customization.textColor,
                fontSize: customization.baseFontSize || "16px",
                opacity: 0.7,
                marginTop: 8,
              }}
            >
              Texto de exemplo para visualizar as fontes escolhidas.
            </p>
          </div>
        </div>
      )}

      {/* Layout Tab */}
      {activeTab === "layout" && (
        <div className="space-y-4">
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Estilo do Layout
            </label>
            <div className="grid grid-cols-2 gap-2">
              {LAYOUT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => update("layoutStyle", opt.value)}
                  className={`px-4 py-3 rounded-lg text-sm font-medium border transition-colors ${
                    customization.layoutStyle === opt.value
                      ? "bg-white text-black border-white"
                      : "bg-gray-800 text-gray-300 border-gray-700 hover:border-gray-600"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Estilo do Card de Produto
            </label>
            <select
              value={customization.productCardStyle || "card"}
              onChange={(e) => update("productCardStyle", e.target.value)}
              className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-gray-600"
            >
              <option value="card">Card</option>
              <option value="minimal">Minimalista</option>
              <option value="compact">Compacto</option>
              <option value="detailed">Detalhado</option>
            </select>
          </div>

          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Produtos por Página
            </label>
            <input
              type="number"
              value={customization.productsPerPage || 12}
              onChange={(e) =>
                update("productsPerPage", Number(e.target.value))
              }
              min={4}
              max={48}
              className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-gray-600"
            />
          </div>

          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Largura do Container
            </label>
            <select
              value={customization.containerWidth || "1280px"}
              onChange={(e) => update("containerWidth", e.target.value)}
              className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-gray-600"
            >
              <option value="960px">960px — Estreito</option>
              <option value="1120px">1120px — Médio</option>
              <option value="1280px">1280px — Padrão</option>
              <option value="1440px">1440px — Largo</option>
              <option value="100%">100% — Full Width</option>
            </select>
          </div>

          {/* Banner toggle */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-white">Mostrar Banner</p>
                <p className="text-xs text-gray-500">
                  Banner principal no topo da página
                </p>
              </div>
              <button
                onClick={() =>
                  update("showBanner", !customization.showBanner)
                }
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  customization.showBanner ? "bg-white" : "bg-gray-700"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full transition-transform ${
                    customization.showBanner
                      ? "translate-x-6 bg-gray-900"
                      : "translate-x-1 bg-gray-400"
                  }`}
                />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Themes Tab */}
      {activeTab === "themes" && (
        <div className="space-y-3">
          {themes.length === 0 && (
            <p className="text-gray-500 text-sm text-center py-8">
              Nenhum tema disponível
            </p>
          )}
          {themes.map((theme: any) => (
            <div
              key={theme.slug}
              className="bg-gray-900 border border-gray-800 rounded-xl p-5"
            >
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-white font-semibold">{theme.name}</h3>
                  <p className="text-gray-500 text-xs mt-0.5">
                    {theme.description || theme.category}
                  </p>
                </div>
                <button
                  onClick={() => handleApplyTheme(theme.slug)}
                  className="px-3 py-1.5 bg-white/10 text-white text-xs font-medium rounded-lg hover:bg-white/20 transition-colors"
                >
                  Aplicar
                </button>
              </div>
              {/* Color swatches */}
              {theme.preset && (
                <div className="flex gap-1.5">
                  {[
                    theme.preset.primaryColor,
                    theme.preset.secondaryColor,
                    theme.preset.accentColor,
                    theme.preset.backgroundColor,
                    theme.preset.textColor,
                  ].map((color, i) => (
                    <div
                      key={i}
                      className="w-8 h-8 rounded-lg border border-gray-700"
                      style={{ backgroundColor: color || "#000" }}
                    />
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
