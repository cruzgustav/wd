import { useState, useEffect, useCallback, useRef } from "react";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  DragOverlay,
} from "@dnd-kit/core";
type DragEndEvent = import("@dnd-kit/core").DragEndEvent;
type DragStartEvent = import("@dnd-kit/core").DragStartEvent;
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  GripVertical,
  Trash2,
  Plus,
  Eye,
  EyeOff,
  ChevronDown,
  ChevronRight,
  Settings2,
  LayoutTemplate,
  Megaphone,
  Image as ImageIcon,
  ShoppingBag,
  Star,
  MessageSquare,
  MapPin,
  Columns,
  Type,
  Palette,
  Blocks,
  Copy,
  RotateCcw,
  RotateCw,
  Search,
  Smartphone,
  Monitor,
  PanelTop,
  PanelBottom,
  LayoutGrid,
  Quote,
  Users,
  HelpCircle,
  MousePointerClick,
  Minus,
  LayoutList,
  Code,
  Play,
  Images,
  Instagram,
  RectangleHorizontal,
  Grid3x3,
  FileText,
  Sparkles,
  ChevronUp,
  ArrowDown,
  ArrowUp,
} from "lucide-react";
import {
  fetchBlockDefinitions,
  fetchPageSections,
  createPageSection,
  updatePageSection,
  deletePageSection,
  reorderPageSections,
  applyPageTemplate,
  fetchPageTemplates,
} from "../../lib/admin-api";

// ── Icon map ─────────────────────────────────────────────────────────────
const ICON_MAP: Record<string, any> = {
  Megaphone,
  Image: ImageIcon,
  ShoppingBag,
  Star,
  MessageSquare,
  MapPin,
  Columns,
  Type,
  Palette,
  LayoutTemplate,
  Blocks,
  PanelTop,
  PanelBottom,
  LayoutGrid,
  Quote,
  Users,
  RectangleHorizontal,
  Grid3x3,
  HelpCircle,
  MousePointerClick,
  Minus,
  LayoutList,
  Code,
  Instagram,
  Play,
  Images,
  FileText,
  Sparkles,
};

function getIcon(iconName?: string) {
  const Icon = ICON_MAP[iconName || ""] || Blocks;
  return <Icon size={18} />;
}

// ── Category labels & order ──────────────────────────────────────────────
const CATEGORY_LABELS: Record<string, string> = {
  header: "Cabeçalho",
  content: "Conteúdo",
  products: "Produtos",
  "social-proof": "Prova Social",
  footer: "Rodapé",
  layout: "Layout",
  custom: "Personalizado",
};

const CATEGORY_ORDER = ["header", "content", "products", "social-proof", "layout", "footer", "custom"];

// ── Page labels ──────────────────────────────────────────────────────────
const PAGE_OPTIONS = [
  { value: "home", label: "Página Inicial" },
  { value: "product", label: "Página de Produto" },
  { value: "collection", label: "Coleção" },
  { value: "checkout", label: "Checkout" },
  { value: "custom", label: "Personalizada" },
];

// ── Helper: safely parse section props (defensive) ──────────────────────
function parseSectionProps(raw: any): Record<string, any> {
  if (!raw) return {};
  if (typeof raw === "string") {
    try { return JSON.parse(raw); } catch { return {}; }
  }
  return raw;
}

// ── Block in palette ─────────────────────────────────────────────────────
function BlockPaletteItem({
  block,
  onAdd,
}: {
  block: any;
  onAdd: (block: any) => void;
}) {
  return (
    <button
      onClick={() => onAdd(block)}
      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left text-sm text-gray-300 hover:text-white hover:bg-white/5 border border-gray-800 hover:border-gray-700 transition-all duration-150 group"
    >
      <div className="text-gray-500 group-hover:text-white transition-colors">
        {getIcon(block.icon)}
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-medium truncate">{block.name}</div>
        <div className="text-xs text-gray-500 truncate">
          {block.description}
        </div>
      </div>
      <Plus
        size={16}
        className="text-gray-600 group-hover:text-white flex-shrink-0 transition-colors"
      />
    </button>
  );
}

// ── Sortable Section ─────────────────────────────────────────────────────
function SortableSection({
  section,
  blockDef,
  isSelected,
  onSelect,
  onDelete,
  onToggleActive,
  onDuplicate,
  onMoveUp,
  onMoveDown,
  isFirst,
  isLast,
}: {
  section: any;
  blockDef: any;
  isSelected: boolean;
  onSelect: () => void;
  onDelete: () => void;
  onToggleActive: () => void;
  onDuplicate: () => void;
  isFirst: boolean;
  isLast: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: section.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    zIndex: isDragging ? 50 : undefined,
  };

  const [expanded, setExpanded] = useState(false);
  const name = blockDef?.name || section.blockType;
  const variationName =
    section.variation && blockDef?.variations
      ? blockDef.variations.find(
          (v: any) => v.id === section.variation
        )?.name || section.variation
      : null;

  const props = parseSectionProps(section.props);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`rounded-xl border transition-all duration-150 ${
        isSelected
          ? "border-blue-500/50 bg-blue-500/5 shadow-lg shadow-blue-500/5"
          : "border-gray-800 bg-gray-900/50 hover:border-gray-700"
      } ${!section.isActive ? "opacity-50" : ""}`}
    >
      {/* Section header */}
      <div className="flex items-center gap-1.5 px-2 py-2">
        <button
          {...attributes}
          {...listeners}
          className="text-gray-600 hover:text-gray-300 cursor-grab active:cursor-grabbing touch-none p-1"
        >
          <GripVertical size={14} />
        </button>

        <button
          onClick={() => setExpanded(!expanded)}
          className="text-gray-500 hover:text-gray-300 p-0.5"
        >
          {expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
        </button>

        <div className="text-gray-400 flex-shrink-0">{getIcon(blockDef?.icon)}</div>

        <button
          onClick={onSelect}
          className="flex-1 text-left text-sm font-medium text-white truncate px-1"
        >
          {name}
          {variationName && (
            <span className="text-gray-500 ml-1.5 text-xs">
              • {variationName}
            </span>
          )}
        </button>

        <div className="flex items-center gap-0.5 flex-shrink-0">
          <button
            onClick={onMoveUp}
            disabled={isFirst}
            className="p-1 text-gray-600 hover:text-white rounded hover:bg-white/5 disabled:opacity-20 disabled:cursor-not-allowed"
            title="Mover para cima"
          >
            <ArrowUp size={12} />
          </button>
          <button
            onClick={onMoveDown}
            disabled={isLast}
            className="p-1 text-gray-600 hover:text-white rounded hover:bg-white/5 disabled:opacity-20 disabled:cursor-not-allowed"
            title="Mover para baixo"
          >
            <ArrowDown size={12} />
          </button>
          <button
            onClick={onDuplicate}
            className="p-1 text-gray-600 hover:text-blue-400 rounded hover:bg-blue-500/5"
            title="Duplicar"
          >
            <Copy size={12} />
          </button>
          <button
            onClick={onToggleActive}
            className="p-1 text-gray-500 hover:text-white rounded hover:bg-white/5"
            title={section.isActive ? "Ocultar" : "Mostrar"}
          >
            {section.isActive ? <Eye size={12} /> : <EyeOff size={12} />}
          </button>
          <button
            onClick={onDelete}
            className="p-1 text-gray-500 hover:text-red-400 rounded hover:bg-red-500/5"
            title="Remover"
          >
            <Trash2 size={12} />
          </button>
        </div>
      </div>

      {/* Section props preview */}
      {expanded && Object.keys(props).length > 0 && (
        <div className="px-3 pb-2.5 pt-0">
          <div className="text-xs text-gray-500 bg-gray-800/50 rounded-lg p-2 max-h-24 overflow-y-auto font-mono leading-relaxed">
            {Object.entries(props)
              .slice(0, 5)
              .map(([key, val]) => (
                <div key={key}>
                  <span className="text-gray-400">{key}:</span>{" "}
                  <span className="text-gray-300">
                    {typeof val === "string"
                      ? val.length > 40
                        ? val.slice(0, 40) + "..."
                        : val
                      : JSON.stringify(val)}
                  </span>
                </div>
              ))}
            {Object.keys(props).length > 5 && (
              <div className="text-gray-600">
                +{Object.keys(props).length - 5} mais...
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Block Property Editor ────────────────────────────────────────────────
function BlockEditor({
  section,
  blockDef,
  onUpdate,
  saving,
}: {
  section: any;
  blockDef: any;
  onUpdate: (id: string, props: Record<string, any>, variation?: string | null | undefined, sectionMeta?: Record<string, any>) => void;
  saving: boolean;
}) {
  if (!section || !blockDef) return null;

  const configSchema = blockDef.configSchema || [];
  const sectionProps = parseSectionProps(section.props);
  const mergedProps = { ...blockDef.defaultProps, ...sectionProps };

  // Group fields by group
  const groups: Record<string, any[]> = {};
  const ungrouped: any[] = [];
  for (const field of configSchema) {
    if (field.group) {
      if (!groups[field.group]) groups[field.group] = [];
      groups[field.group].push(field);
    } else {
      ungrouped.push(field);
    }
  }

  const [activeGroup, setActiveGroup] = useState<string | null>(null);

  // Set initial active group
  useEffect(() => {
    if (!activeGroup) {
      const allGroups = Object.keys(groups);
      if (allGroups.length > 0) setActiveGroup(allGroups[0]);
      else if (ungrouped.length > 0) setActiveGroup("__ungrouped");
    }
  }, [blockDef?.type]);

  const renderField = (field: any) => {
    const value = mergedProps[field.key] ?? field.defaultValue ?? "";

    switch (field.type) {
      case "color":
        return (
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={value || "#000000"}
              onChange={(e) =>
                onUpdate(section.id, { ...mergedProps, [field.key]: e.target.value })
              }
              className="w-8 h-8 rounded border border-gray-700 bg-transparent cursor-pointer flex-shrink-0"
            />
            <input
              type="text"
              value={value}
              onChange={(e) =>
                onUpdate(section.id, { ...mergedProps, [field.key]: e.target.value })
              }
              className="flex-1 px-2 py-1.5 bg-gray-800 border border-gray-700 rounded text-sm text-white focus:outline-none focus:border-blue-500 transition-colors"
            />
          </div>
        );

      case "select":
        return (
          <select
            value={String(value)}
            onChange={(e) =>
              onUpdate(section.id, { ...mergedProps, [field.key]: e.target.value })
            }
            className="w-full px-2 py-1.5 bg-gray-800 border border-gray-700 rounded text-sm text-white focus:outline-none focus:border-blue-500 transition-colors"
          >
            {(field.options || []).map((opt: any) => (
              <option key={opt.value ?? opt} value={opt.value ?? opt}>
                {opt.label ?? opt}
              </option>
            ))}
          </select>
        );

      case "toggle":
      case "boolean":
        return (
          <button
            onClick={() =>
              onUpdate(section.id, {
                ...mergedProps,
                [field.key]: !value,
              })
            }
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              value ? "bg-blue-500" : "bg-gray-700"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full transition-transform ${
                value
                  ? "translate-x-6 bg-white"
                  : "translate-x-1 bg-gray-400"
              }`}
            />
          </button>
        );

      case "number":
        return (
          <input
            type="number"
            value={value}
            min={field.min}
            max={field.max}
            step={field.step}
            onChange={(e) =>
              onUpdate(section.id, {
                ...mergedProps,
                [field.key]: Number(e.target.value),
              })
            }
            className="w-full px-2 py-1.5 bg-gray-800 border border-gray-700 rounded text-sm text-white focus:outline-none focus:border-blue-500 transition-colors"
          />
        );

      case "textarea":
        return (
          <textarea
            value={value}
            onChange={(e) =>
              onUpdate(section.id, { ...mergedProps, [field.key]: e.target.value })
            }
            rows={3}
            className="w-full px-2 py-1.5 bg-gray-800 border border-gray-700 rounded text-sm text-white focus:outline-none focus:border-blue-500 resize-y transition-colors"
          />
        );

      case "slider":
        return (
          <div className="flex items-center gap-3">
            <input
              type="range"
              value={value ?? field.defaultValue ?? 0.5}
              min={field.min ?? 0}
              max={field.max ?? 1}
              step={field.step ?? 0.1}
              onChange={(e) =>
                onUpdate(section.id, {
                  ...mergedProps,
                  [field.key]: Number(e.target.value),
                })
              }
              className="flex-1 accent-blue-500"
            />
            <span className="text-xs text-gray-400 w-10 text-right font-mono">
              {(value ?? field.defaultValue ?? 0.5).toFixed?.(1) ?? value}
            </span>
          </div>
        );

      case "image":
        return (
          <div>
            <input
              type="text"
              value={value || ""}
              onChange={(e) =>
                onUpdate(section.id, { ...mergedProps, [field.key]: e.target.value })
              }
              placeholder="URL da imagem"
              className="w-full px-2 py-1.5 bg-gray-800 border border-gray-700 rounded text-sm text-white focus:outline-none focus:border-blue-500 transition-colors"
            />
            {value && (
              <img
                src={value}
                alt=""
                className="mt-2 h-16 w-auto rounded border border-gray-700 object-cover"
                onError={(e) => (e.currentTarget.style.display = "none")}
              />
            )}
          </div>
        );

      case "json":
        return (
          <textarea
            value={typeof value === "string" ? value : JSON.stringify(value, null, 2)}
            onChange={(e) => {
              let parsed: any = e.target.value;
              try {
                parsed = JSON.parse(e.target.value);
              } catch {}
              onUpdate(section.id, { ...mergedProps, [field.key]: parsed });
            }}
            rows={4}
            placeholder="[]"
            className="w-full px-2 py-1.5 bg-gray-800 border border-gray-700 rounded text-sm text-white font-mono focus:outline-none focus:border-blue-500 resize-y transition-colors"
          />
        );

      default: // text
        return (
          <input
            type="text"
            value={value}
            onChange={(e) =>
              onUpdate(section.id, { ...mergedProps, [field.key]: e.target.value })
            }
            className="w-full px-2 py-1.5 bg-gray-800 border border-gray-700 rounded text-sm text-white focus:outline-none focus:border-blue-500 transition-colors"
          />
        );
    }
  };

  const allGroupKeys = [...Object.keys(groups)];
  if (ungrouped.length > 0) allGroupKeys.push("__ungrouped");

  return (
    <div className="space-y-4">
      {/* Header with block name */}
      <div className="flex items-center gap-3">
        <div className="text-gray-400">{getIcon(blockDef.icon)}</div>
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-semibold text-white truncate">
            {blockDef.name}
          </h3>
          <p className="text-xs text-gray-500 truncate">{blockDef.description}</p>
        </div>
        {saving && (
          <div className="text-xs text-blue-400 flex items-center gap-1">
            <div className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-pulse" />
            Salvando
          </div>
        )}
      </div>

      {/* Variation selector */}
      {blockDef.variations && blockDef.variations.length > 0 && (
        <div>
          <label className="block text-xs font-medium text-gray-400 mb-1.5">
            Variação
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={() => onUpdate(section.id, {}, null)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                !section.variation
                  ? "border-blue-500/50 bg-blue-500/10 text-blue-300"
                  : "border-gray-800 text-gray-400 hover:text-white hover:border-gray-700"
              }`}
            >
              Padrão
            </button>
            {blockDef.variations.map((v: any) => (
              <button
                key={v.id}
                onClick={() => onUpdate(section.id, {}, v.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors text-left ${
                  section.variation === v.id
                    ? "border-blue-500/50 bg-blue-500/10 text-blue-300"
                    : "border-gray-800 text-gray-400 hover:text-white hover:border-gray-700"
                }`}
              >
                {v.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Group tabs */}
      {allGroupKeys.length > 1 && (
        <div className="flex gap-1 flex-wrap">
          {allGroupKeys.map((gk) => (
            <button
              key={gk}
              onClick={() => setActiveGroup(gk)}
              className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                activeGroup === gk
                  ? "bg-white/10 text-white"
                  : "text-gray-500 hover:text-gray-300"
              }`}
            >
              {gk === "__ungrouped" ? "Geral" : gk}
            </button>
          ))}
        </div>
      )}

      {/* Config fields */}
      {configSchema.length > 0 ? (
        <div className="space-y-3">
          {/* Show fields for active group */}
          {activeGroup && activeGroup !== "__ungrouped" && groups[activeGroup] && (
            <div className="space-y-3">
              {groups[activeGroup].map((field: any) => (
                <div key={field.key}>
                  <label className="block text-xs font-medium text-gray-400 mb-1">
                    {field.label}
                  </label>
                  {renderField(field)}
                </div>
              ))}
            </div>
          )}
          {activeGroup === "__ungrouped" && ungrouped.length > 0 && (
            <div className="space-y-3">
              {ungrouped.map((field: any) => (
                <div key={field.key}>
                  <label className="block text-xs font-medium text-gray-400 mb-1">
                    {field.label}
                  </label>
                  {renderField(field)}
                </div>
              ))}
            </div>
          )}
          {/* If only one group or no groups, show all */}
          {allGroupKeys.length <= 1 && (
            <>
              {Object.entries(groups).map(([groupName, fields]) => (
                <div key={groupName} className="space-y-3">
                  {fields.map((field: any) => (
                    <div key={field.key}>
                      <label className="block text-xs font-medium text-gray-400 mb-1">
                        {field.label}
                      </label>
                      {renderField(field)}
                    </div>
                  ))}
                </div>
              ))}
              {ungrouped.map((field: any) => (
                <div key={field.key}>
                  <label className="block text-xs font-medium text-gray-400 mb-1">
                    {field.label}
                  </label>
                  {renderField(field)}
                </div>
              ))}
            </>
          )}
        </div>
      ) : (
        /* No configSchema — raw props editor */
        <div className="space-y-2">
          <p className="text-xs text-gray-500 mb-2">
            Propriedades do bloco:
          </p>
          {Object.entries(mergedProps).map(([key, val]) => (
            <div key={key}>
              <label className="block text-xs font-medium text-gray-400 mb-1">
                {key}
              </label>
              <input
                type="text"
                value={typeof val === "string" ? val : JSON.stringify(val)}
                onChange={(e) => {
                  let newVal: any = e.target.value;
                  try {
                    newVal = JSON.parse(e.target.value);
                  } catch {}
                  onUpdate(section.id, { ...mergedProps, [key]: newVal });
                }}
                className="w-full px-2 py-1.5 bg-gray-800 border border-gray-700 rounded text-sm text-white focus:outline-none focus:border-blue-500 transition-colors"
              />
            </div>
          ))}
        </div>
      )}

      {/* Section settings */}
      <div className="border-t border-gray-800 pt-3 space-y-3">
        <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
          Configurações da Seção
        </h4>
        <div>
          <label className="block text-xs font-medium text-gray-400 mb-1">
            Largura
          </label>
          <select
            value={section.width || "full"}
            onChange={(e) => onUpdate(section.id, {}, undefined, { width: e.target.value })}
            className="w-full px-2 py-1.5 bg-gray-800 border border-gray-700 rounded text-sm text-white focus:outline-none focus:border-blue-500"
          >
            <option value="full">Largura total</option>
            <option value="half">Metade</option>
            <option value="third">Terço</option>
            <option value="quarter">Quarto</option>
          </select>
        </div>
        <div className="flex items-center justify-between">
          <label className="text-xs font-medium text-gray-400">
            Ocultar no mobile
          </label>
          <button
            onClick={() => onUpdate(section.id, {}, undefined, { mobileHidden: !section.mobileHidden })}
            className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
              section.mobileHidden ? "bg-orange-500" : "bg-gray-700"
            }`}
          >
            <span
              className={`inline-block h-3.5 w-3.5 transform rounded-full transition-transform ${
                section.mobileHidden
                  ? "translate-x-5 bg-white"
                  : "translate-x-0.5 bg-gray-400"
              }`}
            />
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main Page Builder ────────────────────────────────────────────────────
export default function PageBuilder() {
  const [blocks, setBlocks] = useState<any[]>([]);
  const [sections, setSections] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [showTemplates, setShowTemplates] = useState(false);
  const [activePage, setActivePage] = useState("home");
  const [searchQuery, setSearchQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [dragActiveId, setDragActiveId] = useState<string | null>(null);

  // Undo/Redo history
  const [history, setHistory] = useState<any[][]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const skipHistoryRef = useRef(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Build a map for quick block lookup
  const blockMap = new Map<string, any>();
  for (const b of blocks) {
    blockMap.set(b.type, b);
  }

  // Save to history
  const pushHistory = useCallback((newSections: any[]) => {
    if (skipHistoryRef.current) {
      skipHistoryRef.current = false;
      return;
    }
    setHistory((prev) => {
      const next = prev.slice(0, historyIndex + 1);
      next.push(JSON.parse(JSON.stringify(newSections)));
      // Keep max 50 states
      if (next.length > 50) next.shift();
      return next;
    });
    setHistoryIndex((prev) => Math.min(prev + 1, 49));
  }, [historyIndex]);

  const undo = useCallback(() => {
    if (historyIndex > 0) {
      skipHistoryRef.current = true;
      setHistoryIndex(historyIndex - 1);
      setSections(JSON.parse(JSON.stringify(history[historyIndex - 1])));
    }
  }, [history, historyIndex]);

  const redo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      skipHistoryRef.current = true;
      setHistoryIndex(historyIndex + 1);
      setSections(JSON.parse(JSON.stringify(history[historyIndex + 1])));
    }
  }, [history, historyIndex]);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [undo, redo]);

  // Load data
  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [blocksData, sectionsData, templatesData] = await Promise.all([
        fetchBlockDefinitions(),
        fetchPageSections(activePage, true),
        fetchPageTemplates(),
      ]);
      const blocksList = blocksData.blocks || [];
      const sectionsList = (sectionsData.sections || [])
        .sort((a: any, b: any) => (a.position || 0) - (b.position || 0));

      setBlocks(blocksList);
      setSections(sectionsList);
      setTemplates(templatesData.templates || []);

      // Initialize history
      if (history.length === 0) {
        setHistory([JSON.parse(JSON.stringify(sectionsList))]);
        setHistoryIndex(0);
      }
    } catch (err: any) {
      console.error("Failed to load builder data:", err);
      setError(err.message || "Erro ao carregar dados do page builder");
    } finally {
      setLoading(false);
    }
  }, [activePage]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Add block
  const handleAddBlock = async (block: any) => {
    try {
      const pos = sections.length;
      const response = await createPageSection({
        blockType: block.type,
        props: block.defaultProps || {},
        position: pos,
        page: activePage,
        isActive: true,
      });
      const newSection = response; // Already normalized by admin-api
      const newSections = [...sections, newSection];
      setSections(newSections);
      pushHistory(newSections);
      setSelectedId(newSection.id);
    } catch (err: any) {
      setError("Erro ao adicionar bloco: " + err.message);
    }
  };

  // Delete section
  const handleDelete = async (id: string) => {
    try {
      await deletePageSection(id);
      const newSections = sections.filter((s) => s.id !== id);
      setSections(newSections);
      pushHistory(newSections);
      if (selectedId === id) setSelectedId(null);
    } catch (err: any) {
      setError("Erro ao remover: " + err.message);
    }
  };

  // Toggle active
  const handleToggleActive = async (id: string) => {
    const section = sections.find((s) => s.id === id);
    if (!section) return;
    try {
      await updatePageSection(id, { isActive: !section.isActive });
      const newSections = sections.map((s) =>
        s.id === id ? { ...s, isActive: !s.isActive } : s
      );
      setSections(newSections);
      pushHistory(newSections);
    } catch (err: any) {
      setError("Erro ao atualizar: " + err.message);
    }
  };

  // Duplicate section
  const handleDuplicate = async (id: string) => {
    const section = sections.find((s) => s.id === id);
    if (!section) return;
    try {
      const response = await createPageSection({
        blockType: section.blockType,
        variation: section.variation || undefined,
        props: parseSectionProps(section.props),
        position: sections.length,
        page: activePage,
        isActive: true,
      });
      const newSection = response; // Already normalized by admin-api
      const newSections = [...sections, newSection];
      setSections(newSections);
      pushHistory(newSections);
      setSelectedId(newSection.id);
    } catch (err: any) {
      setError("Erro ao duplicar: " + err.message);
    }
  };

  // Move section up/down
  const handleMoveUp = async (index: number) => {
    if (index <= 0) return;
    const reordered = arrayMove(sections, index, index - 1);
    // Update positions
    const updated = reordered.map((s, i) => ({ ...s, position: i }));
    setSections(updated);
    pushHistory(updated);
    try {
      await reorderPageSections(updated.map((s, i) => ({ id: s.id, position: i })));
    } catch (err: any) {
      setError("Erro ao reordenar: " + err.message);
      loadData();
    }
  };

  const handleMoveDown = async (index: number) => {
    if (index >= sections.length - 1) return;
    const reordered = arrayMove(sections, index, index + 1);
    const updated = reordered.map((s, i) => ({ ...s, position: i }));
    setSections(updated);
    pushHistory(updated);
    try {
      await reorderPageSections(updated.map((s, i) => ({ id: s.id, position: i })));
    } catch (err: any) {
      setError("Erro ao reordenar: " + err.message);
      loadData();
    }
  };

  // Update props
  const handleUpdateProps = async (
    id: string,
    props: Record<string, any>,
    variation?: string | null | undefined,
    sectionMeta?: Record<string, any>
  ) => {
    const section = sections.find((s) => s.id === id);
    if (!section) return;

    const currentProps = parseSectionProps(section.props);

    // Build update data
    const updateData: any = {};

    // If props were provided, merge them
    if (Object.keys(props).length > 0 || variation !== undefined) {
      // Merge: keep existing props + override with new ones
      updateData.props = { ...currentProps, ...props };
      // Remove undefined values
      Object.keys(updateData.props).forEach((k) => {
        if (updateData.props[k] === undefined) delete updateData.props[k];
      });
    }

    if (variation !== undefined) {
      updateData.variation = variation || null;
    }

    if (sectionMeta) {
      Object.assign(updateData, sectionMeta);
    }

    // Optimistic update
    const newSections = sections.map((s) => {
      if (s.id !== id) return s;
      const updated = { ...s };
      if (updateData.props) updated.props = updateData.props;
      if (variation !== undefined) updated.variation = variation || null;
      if (sectionMeta) Object.assign(updated, sectionMeta);
      return updated;
    });
    setSections(newSections);
    // Don't push to history on every keystroke, only on meaningful changes
    // (variation changes and section meta changes go to history)
    if (variation !== undefined || sectionMeta) {
      pushHistory(newSections);
    }

    setSaving(true);
    try {
      await updatePageSection(id, updateData);
    } catch (err: any) {
      setError("Erro ao salvar: " + err.message);
      // Revert on error
      setTimeout(() => loadData(), 500);
    } finally {
      setSaving(false);
    }
  };

  // Debounced prop save
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const handleUpdatePropsDebounced = (
    id: string,
    props: Record<string, any>,
    variation?: string | null | undefined,
    sectionMeta?: Record<string, any>
  ) => {
    // Optimistic update immediately
    const section = sections.find((s) => s.id === id);
    if (!section) return;

    const currentProps = parseSectionProps(section.props);
    const updateData: any = {};

    if (Object.keys(props).length > 0 || variation !== undefined) {
      updateData.props = { ...currentProps, ...props };
      Object.keys(updateData.props).forEach((k) => {
        if (updateData.props[k] === undefined) delete updateData.props[k];
      });
    }

    if (variation !== undefined) {
      updateData.variation = variation || null;
    }

    if (sectionMeta) {
      Object.assign(updateData, sectionMeta);
    }

    const newSections = sections.map((s) => {
      if (s.id !== id) return s;
      const updated = { ...s };
      if (updateData.props) updated.props = updateData.props;
      if (variation !== undefined) updated.variation = variation || null;
      if (sectionMeta) Object.assign(updated, sectionMeta);
      return updated;
    });
    setSections(newSections);

    // Debounced API call
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(async () => {
      setSaving(true);
      try {
        await updatePageSection(id, updateData);
      } catch (err: any) {
        setError("Erro ao salvar: " + err.message);
        setTimeout(() => loadData(), 500);
      } finally {
        setSaving(false);
      }
    }, 400);
  };

  // Drag start
  const handleDragStart = (event: DragStartEvent) => {
    setDragActiveId(event.active.id as string);
  };

  // Drag end — reorder
  const handleDragEnd = async (event: DragEndEvent) => {
    setDragActiveId(null);
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = sections.findIndex((s) => s.id === active.id);
    const newIndex = sections.findIndex((s) => s.id === over.id);
    const reordered = arrayMove(sections, oldIndex, newIndex);
    const updated = reordered.map((s, i) => ({ ...s, position: i }));
    setSections(updated);
    pushHistory(updated);

    try {
      await reorderPageSections(
        updated.map((s, i) => ({ id: s.id, position: i }))
      );
    } catch (err: any) {
      setError("Erro ao reordenar: " + err.message);
      loadData();
    }
  };

  // Apply template
  const handleApplyTemplate = async (slug: string) => {
    if (
      !confirm(
        "Aplicar este template? Ele vai substituir todos os blocos atuais da página."
      )
    )
      return;
    try {
      await applyPageTemplate(slug, activePage, true);
      setSelectedId(null);
      await loadData();
    } catch (err: any) {
      setError("Erro ao aplicar template: " + err.message);
    }
  };

  // Clear all sections
  const handleClearAll = async () => {
    if (!confirm("Remover todas as seções desta página? Esta ação não pode ser desfeita.")) return;
    try {
      for (const section of sections) {
        await deletePageSection(section.id);
      }
      setSections([]);
      setSelectedId(null);
      pushHistory([]);
    } catch (err: any) {
      setError("Erro ao limpar: " + err.message);
      loadData();
    }
  };

  const selectedSection = sections.find((s) => s.id === selectedId);
  const selectedBlockDef = selectedSection
    ? blockMap.get(selectedSection.blockType)
    : null;

  // Filter blocks by category and search
  const categories = ["all", ...CATEGORY_ORDER.filter((c) => blocks.some((b) => b.category === c))];
  const filteredBlocks = blocks.filter((b) => {
    const matchesCategory = activeCategory === "all" || b.category === activeCategory;
    const matchesSearch = !searchQuery ||
      b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.type.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Group filtered blocks by category
  const groupedBlocks: Record<string, any[]> = {};
  for (const b of filteredBlocks) {
    if (!groupedBlocks[b.category]) groupedBlocks[b.category] = [];
    groupedBlocks[b.category].push(b);
  }

  // Drag overlay content
  const dragOverlaySection = dragActiveId
    ? sections.find((s) => s.id === dragActiveId)
    : null;
  const dragOverlayBlockDef = dragOverlaySection
    ? blockMap.get(dragOverlaySection.blockType)
    : null;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin" />
          <div className="text-gray-400 text-sm">Carregando blocos...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0">
      {/* Left: Block Palette */}
      <div className="w-72 border-r border-gray-800 bg-gray-950/50 flex flex-col">
        {/* Page selector */}
        <div className="p-3 border-b border-gray-800">
          <div className="flex items-center gap-2 mb-3">
            <Blocks size={16} className="text-white" />
            <h2 className="text-sm font-semibold text-white">
              Page Builder
            </h2>
          </div>
          <select
            value={activePage}
            onChange={(e) => {
              setActivePage(e.target.value);
              setSelectedId(null);
            }}
            className="w-full px-2 py-1.5 bg-gray-800 border border-gray-700 rounded text-sm text-white focus:outline-none focus:border-blue-500"
          >
            {PAGE_OPTIONS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        {/* Search */}
        <div className="px-3 pt-3">
          <div className="relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar blocos..."
              className="w-full pl-8 pr-2 py-1.5 bg-gray-800 border border-gray-700 rounded text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {/* Category filter */}
        <div className="flex flex-wrap gap-1 px-3 pt-2">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-2 py-1 rounded text-xs font-medium transition-colors ${
                activeCategory === cat
                  ? "bg-white text-black"
                  : "bg-gray-800 text-gray-400 hover:text-white"
              }`}
            >
              {cat === "all"
                ? "Todos"
                : CATEGORY_LABELS[cat] || cat}
            </button>
          ))}
        </div>

        {/* Block list */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
          {activeCategory === "all" && !searchQuery ? (
            // Group by category
            CATEGORY_ORDER.map((cat) => {
              const catBlocks = groupedBlocks[cat];
              if (!catBlocks || catBlocks.length === 0) return null;
              return (
                <div key={cat} className="mb-3">
                  <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5 px-1">
                    {CATEGORY_LABELS[cat] || cat}
                  </div>
                  <div className="space-y-1.5">
                    {catBlocks.map((block) => (
                      <BlockPaletteItem
                        key={block.type}
                        block={block}
                        onAdd={handleAddBlock}
                      />
                    ))}
                  </div>
                </div>
              );
            })
          ) : (
            // Flat list
            filteredBlocks.map((block) => (
              <BlockPaletteItem
                key={block.type}
                block={block}
                onAdd={handleAddBlock}
              />
            ))
          )}
          {filteredBlocks.length === 0 && (
            <p className="text-sm text-gray-500 text-center py-8">
              Nenhum bloco encontrado
            </p>
          )}
        </div>

        {/* Templates */}
        <div className="border-t border-gray-800">
          <button
            onClick={() => setShowTemplates(!showTemplates)}
            className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium text-gray-400 hover:text-white transition-colors"
          >
            <span className="flex items-center gap-2">
              <LayoutTemplate size={16} />
              Templates
            </span>
            <ChevronDown
              size={14}
              className={`transition-transform ${showTemplates ? "rotate-180" : ""}`}
            />
          </button>
          {showTemplates && (
            <div className="px-3 pb-3 space-y-1.5 max-h-52 overflow-y-auto">
              {templates.map((t: any) => (
                <button
                  key={t.slug}
                  onClick={() => handleApplyTemplate(t.slug)}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-gray-300 hover:text-white hover:bg-white/5 border border-gray-800 hover:border-gray-700 transition-colors text-left"
                >
                  <LayoutTemplate size={14} className="text-gray-500 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate">{t.name}</div>
                    {t.description && (
                      <div className="text-xs text-gray-500 truncate">
                        {t.description}
                      </div>
                    )}
                  </div>
                  <Sparkles size={12} className="text-gray-600 flex-shrink-0" />
                </button>
              ))}
              {templates.length === 0 && (
                <p className="text-xs text-gray-500 text-center py-2">
                  Nenhum template disponível
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Center: Page Canvas */}
      <div className="flex-1 flex flex-col min-w-0 bg-gray-950">
        {/* Top bar */}
        <div className="px-4 py-3 border-b border-gray-800 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-white">
              {PAGE_OPTIONS.find((p) => p.value === activePage)?.label || "Página"}
            </h2>
            <p className="text-xs text-gray-500">
              {sections.filter((s) => s.isActive).length} seções ativas
              {sections.length !== sections.filter((s) => s.isActive).length &&
                ` (${sections.length} total)`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {/* Undo/Redo */}
            <button
              onClick={undo}
              disabled={historyIndex <= 0}
              className="p-1.5 text-gray-500 hover:text-white rounded hover:bg-white/5 disabled:opacity-20 disabled:cursor-not-allowed"
              title="Desfazer (Ctrl+Z)"
            >
              <RotateCcw size={16} />
            </button>
            <button
              onClick={redo}
              disabled={historyIndex >= history.length - 1}
              className="p-1.5 text-gray-500 hover:text-white rounded hover:bg-white/5 disabled:opacity-20 disabled:cursor-not-allowed"
              title="Refazer (Ctrl+Shift+Z)"
            >
              <RotateCw size={16} />
            </button>
            <div className="w-px h-5 bg-gray-800" />
            {/* Clear all */}
            {sections.length > 0 && (
              <button
                onClick={handleClearAll}
                className="px-3 py-1.5 text-xs text-gray-400 hover:text-red-400 rounded hover:bg-red-500/5 transition-colors"
              >
                Limpar tudo
              </button>
            )}
          </div>
        </div>

        {/* Error banner */}
        {error && (
          <div className="mx-4 mt-3 px-3 py-2 bg-red-500/10 border border-red-500/20 rounded-lg flex items-center justify-between">
            <span className="text-sm text-red-300">{error}</span>
            <button
              onClick={() => setError(null)}
              className="text-red-400 hover:text-red-300 text-xs"
            >
              Fechar
            </button>
          </div>
        )}

        {/* Canvas */}
        <div className="flex-1 overflow-y-auto p-4">
          {sections.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <div className="w-20 h-20 rounded-2xl bg-gray-800/50 flex items-center justify-center mb-5">
                <Blocks size={36} className="text-gray-600" />
              </div>
              <h3 className="text-white font-semibold text-lg mb-2">
                Página vazia
              </h3>
              <p className="text-sm text-gray-500 max-w-sm mb-6">
                Adicione blocos pelo painel à esquerda ou aplique um template para começar a montar sua página
              </p>
              {templates.length > 0 && (
                <button
                  onClick={() => setShowTemplates(true)}
                  className="px-4 py-2 bg-white text-black text-sm font-semibold rounded-lg hover:bg-gray-100 transition-colors flex items-center gap-2"
                >
                  <Sparkles size={16} />
                  Usar Template
                </button>
              )}
            </div>
          ) : (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={sections.map((s) => s.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="space-y-2 max-w-3xl mx-auto">
                  {sections.map((section, index) => (
                    <SortableSection
                      key={section.id}
                      section={section}
                      blockDef={blockMap.get(section.blockType)}
                      isSelected={selectedId === section.id}
                      onSelect={() =>
                        setSelectedId(
                          selectedId === section.id ? null : section.id
                        )
                      }
                      onDelete={() => handleDelete(section.id)}
                      onToggleActive={() => handleToggleActive(section.id)}
                      onDuplicate={() => handleDuplicate(section.id)}
                      onMoveUp={() => handleMoveUp(index)}
                      onMoveDown={() => handleMoveDown(index)}
                      isFirst={index === 0}
                      isLast={index === sections.length - 1}
                    />
                  ))}
                </div>
              </SortableContext>
              <DragOverlay>
                {dragActiveId && dragOverlaySection && (
                  <div className="rounded-xl border border-blue-500/30 bg-gray-900/90 p-3 shadow-2xl backdrop-blur-sm">
                    <div className="flex items-center gap-2">
                      {getIcon(dragOverlayBlockDef?.icon)}
                      <span className="text-sm font-medium text-white">
                        {dragOverlayBlockDef?.name || dragOverlaySection.blockType}
                      </span>
                    </div>
                  </div>
                )}
              </DragOverlay>
            </DndContext>
          )}
        </div>
      </div>

      {/* Right: Property Editor */}
      <div className="w-80 border-l border-gray-800 bg-gray-950/50 flex flex-col">
        <div className="px-4 py-3 border-b border-gray-800 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <Settings2 size={16} />
            Propriedades
          </h2>
          {saving && (
            <div className="flex items-center gap-1.5 text-xs text-blue-400">
              <div className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-pulse" />
              Salvando
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {selectedSection && selectedBlockDef ? (
            <BlockEditor
              section={selectedSection}
              blockDef={selectedBlockDef}
              onUpdate={handleUpdatePropsDebounced}
              saving={saving}
            />
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-center py-12">
              <Settings2 size={32} className="text-gray-700 mb-3" />
              <p className="text-sm text-gray-500">
                Selecione uma seção para editar suas propriedades
              </p>
              <p className="text-xs text-gray-600 mt-1">
                Clique em um bloco no canvas ou adicione um novo pelo painel
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
