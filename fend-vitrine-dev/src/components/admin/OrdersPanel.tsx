import { useState, useEffect, useCallback } from "react";
import {
  Search,
  ChevronDown,
  ChevronUp,
  ShoppingCart,
  RefreshCw,
  MapPin,
  User,
  CreditCard,
  Package,
  Truck,
  FileText,
  ChevronLeft,
  ChevronRight,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ArrowRightLeft,
} from "lucide-react";

// ── API helpers ────────────────────────────────────────────────────────────

const API_BASE =
  typeof window === "undefined"
    ? "http://localhost:3000"
    : (import.meta as any).env?.VITE_API_URL ?? "http://localhost:3000";

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("vitrine_admin_token");
}

async function apiFetch(path: string, options: RequestInit = {}): Promise<any> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> || {}),
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });

  if (res.status === 401) {
    localStorage.removeItem("vitrine_admin_token");
    if (typeof window !== "undefined") {
      window.location.href = "/admin/login";
    }
    throw new Error("Sessão expirada. Faça login novamente.");
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Erro ${res.status}: ${res.statusText}`);
  }

  return res.json();
}

// ── Types ──────────────────────────────────────────────────────────────────

type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED"
  | "REFUNDED";

type PaymentStatus =
  | "PENDING"
  | "PAID"
  | "FAILED"
  | "REFUNDED"
  | "PARTIALLY_REFUNDED";

interface OrderItem {
  id: string;
  productName: string;
  productId?: string;
  quantity: number;
  price: number;
  total: number;
  variant?: string;
  sku?: string;
  imageUrl?: string;
}

interface ShippingAddress {
  street?: string;
  number?: string;
  complement?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
}

interface Order {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  total: number;
  subtotal: number;
  shippingCost: number;
  discount: number;
  customerId?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  shippingAddress?: ShippingAddress;
  items: OrderItem[];
  trackingNumber?: string;
  shippingCarrier?: string;
  internalNotes?: string;
  createdAt: string;
  updatedAt: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

// ── Constants ──────────────────────────────────────────────────────────────

const STATUS_TABS: { label: string; value: string }[] = [
  { label: "Todos", value: "" },
  { label: "Pendente", value: "PENDING" },
  { label: "Confirmado", value: "CONFIRMED" },
  { label: "Em Preparo", value: "PROCESSING" },
  { label: "Enviado", value: "SHIPPED" },
  { label: "Entregue", value: "DELIVERED" },
  { label: "Cancelado", value: "CANCELLED" },
];

const STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: "Pendente",
  CONFIRMED: "Confirmado",
  PROCESSING: "Em Preparo",
  SHIPPED: "Enviado",
  DELIVERED: "Entregue",
  CANCELLED: "Cancelado",
  REFUNDED: "Reembolsado",
};

const STATUS_COLORS: Record<OrderStatus, string> = {
  PENDING: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
  CONFIRMED: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  PROCESSING: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  SHIPPED: "bg-indigo-500/10 text-indigo-400 border-indigo-500/20",
  DELIVERED: "bg-green-500/10 text-green-400 border-green-500/20",
  CANCELLED: "bg-red-500/10 text-red-400 border-red-500/20",
  REFUNDED: "bg-gray-500/10 text-gray-400 border-gray-500/20",
};

const STATUS_DOT_COLORS: Record<OrderStatus, string> = {
  PENDING: "bg-yellow-400",
  CONFIRMED: "bg-blue-400",
  PROCESSING: "bg-purple-400",
  SHIPPED: "bg-indigo-400",
  DELIVERED: "bg-green-400",
  CANCELLED: "bg-red-400",
  REFUNDED: "bg-gray-400",
};

const PAYMENT_LABELS: Record<PaymentStatus, string> = {
  PENDING: "Pendente",
  PAID: "Pago",
  FAILED: "Falhou",
  REFUNDED: "Reembolsado",
  PARTIALLY_REFUNDED: "Parc. Reembolsado",
};

const PAYMENT_COLORS: Record<PaymentStatus, string> = {
  PAID: "bg-green-500/10 text-green-400 border-green-500/20",
  PENDING: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
  FAILED: "bg-red-500/10 text-red-400 border-red-500/20",
  REFUNDED: "bg-gray-500/10 text-gray-400 border-gray-500/20",
  PARTIALLY_REFUNDED: "bg-gray-500/10 text-gray-400 border-gray-500/20",
};

const PAYMENT_ICONS: Record<PaymentStatus, React.ReactNode> = {
  PAID: <CheckCircle2 size={10} />,
  PENDING: <Clock size={10} />,
  FAILED: <XCircle size={10} />,
  REFUNDED: <ArrowRightLeft size={10} />,
  PARTIALLY_REFUNDED: <ArrowRightLeft size={10} />,
};

const ALL_ORDER_STATUSES: OrderStatus[] = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "REFUNDED",
];

const PAGE_SIZE = 20;

// ── Helpers ────────────────────────────────────────────────────────────────

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

function formatDate(dateStr: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(dateStr));
}

function formatRelativeTime(dateStr: string): string {
  const now = new Date();
  const date = new Date(dateStr);
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMin / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMin < 1) return "agora";
  if (diffMin < 60) return `${diffMin}min atrás`;
  if (diffHours < 24) return `${diffHours}h atrás`;
  if (diffDays < 7) return `${diffDays}d atrás`;
  return formatDate(dateStr);
}

// ── Status Badge ───────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs px-2 py-0.5 rounded-full border font-medium ${STATUS_COLORS[status]}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${STATUS_DOT_COLORS[status]}`} />
      {STATUS_LABELS[status]}
    </span>
  );
}

function PaymentBadge({ status }: { status: PaymentStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border font-medium ${PAYMENT_COLORS[status]}`}
    >
      {PAYMENT_ICONS[status]}
      {PAYMENT_LABELS[status]}
    </span>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────

export default function OrdersPanel() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    pages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [expandedOrder, setExpandedOrder] = useState<Order | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);

  // ── Fetch orders ───────────────────────────────────────────────────────

  const fetchOrders = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        params.set("page", String(page));
        params.set("limit", String(PAGE_SIZE));
        if (statusFilter) params.set("status", statusFilter);
        if (search) params.set("search", search);

        const data = await apiFetch(`/api/orders?${params.toString()}`);
        setOrders(data.orders || []);
        setPagination(data.pagination || { page, limit: PAGE_SIZE, total: 0, pages: 0 });
      } catch (err: any) {
        setError(err.message || "Erro ao carregar pedidos");
      } finally {
        setLoading(false);
      }
    },
    [statusFilter, search]
  );

  useEffect(() => {
    fetchOrders(1);
  }, [statusFilter, search]);

  // ── Fetch single order detail ──────────────────────────────────────────

  const fetchOrderDetail = async (id: string) => {
    setLoadingDetail(true);
    try {
      const data = await apiFetch(`/api/orders/${id}`);
      setExpandedOrder(data.order || data);
    } catch (err: any) {
      console.error("Failed to load order detail:", err);
    } finally {
      setLoadingDetail(false);
    }
  };

  // ── Toggle expand ─────────────────────────────────────────────────────

  const toggleExpand = (orderId: string) => {
    if (expandedId === orderId) {
      setExpandedId(null);
      setExpandedOrder(null);
    } else {
      setExpandedId(orderId);
      fetchOrderDetail(orderId);
    }
  };

  // ── Update order status ───────────────────────────────────────────────

  const updateOrderStatus = async (
    orderId: string,
    updates: {
      status?: OrderStatus;
      paymentStatus?: PaymentStatus;
      trackingNumber?: string;
      shippingCarrier?: string;
      internalNotes?: string;
    }
  ) => {
    setUpdatingStatus(orderId);
    try {
      await apiFetch(`/api/orders/${orderId}`, {
        method: "PUT",
        body: JSON.stringify(updates),
      });

      // Refresh the expanded order detail if it's open
      if (expandedId === orderId) {
        await fetchOrderDetail(orderId);
      }
      // Refresh the list
      await fetchOrders(pagination.page);
    } catch (err: any) {
      alert("Erro ao atualizar pedido: " + err.message);
    } finally {
      setUpdatingStatus(null);
    }
  };

  // ── Search handler with debounce ──────────────────────────────────────

  const handleSearch = () => {
    setSearch(searchInput);
    setExpandedId(null);
    setExpandedOrder(null);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };

  // ── Status filter handler ─────────────────────────────────────────────

  const handleStatusFilter = (value: string) => {
    setStatusFilter(value);
    setExpandedId(null);
    setExpandedOrder(null);
  };

  // ── Pagination ────────────────────────────────────────────────────────

  const goToPage = (page: number) => {
    if (page < 1 || page > pagination.pages) return;
    setExpandedId(null);
    setExpandedOrder(null);
    fetchOrders(page);
  };

  // ── Render ────────────────────────────────────────────────────────────

  return (
    <div className="p-6 lg:p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Pedidos</h1>
          <p className="text-gray-500 text-sm mt-1">
            {pagination.total} pedido{pagination.total !== 1 ? "s" : ""}
          </p>
        </div>
        <button
          onClick={() => fetchOrders(pagination.page)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-gray-800 text-gray-300 text-sm font-medium rounded-lg hover:bg-gray-700 transition-colors"
        >
          <RefreshCw size={14} />
          Atualizar
        </button>
      </div>

      {/* Search */}
      <div className="flex gap-2 mb-4">
        <div className="relative flex-1">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
          />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            placeholder="Buscar por número do pedido ou cliente..."
            className="w-full pl-10 pr-4 py-2.5 bg-gray-900 border border-gray-800 rounded-lg text-sm text-white placeholder-gray-500 focus:outline-none focus:border-gray-600"
          />
        </div>
        <button
          onClick={handleSearch}
          className="px-4 py-2.5 bg-white text-black text-sm font-semibold rounded-lg hover:bg-gray-100 transition-colors"
        >
          Buscar
        </button>
      </div>

      {/* Status Tabs */}
      <div className="flex gap-1 mb-6 overflow-x-auto pb-1 scrollbar-hide">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => handleStatusFilter(tab.value)}
            className={`flex-shrink-0 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              statusFilter === tab.value
                ? "bg-white text-black"
                : "bg-gray-800/50 text-gray-400 hover:text-white hover:bg-gray-800"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center h-64">
          <div className="flex items-center gap-3 text-gray-400">
            <RefreshCw size={18} className="animate-spin" />
            Carregando pedidos...
          </div>
        </div>
      )}

      {/* Error */}
      {error && !loading && (
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <AlertCircle size={40} className="text-red-500 mx-auto mb-3" />
            <p className="text-red-400 text-sm">{error}</p>
            <button
              onClick={() => fetchOrders(pagination.page)}
              className="mt-3 text-sm text-gray-400 hover:text-white underline"
            >
              Tentar novamente
            </button>
          </div>
        </div>
      )}

      {/* Empty */}
      {!loading && !error && orders.length === 0 && (
        <div className="text-center py-16">
          <ShoppingCart size={40} className="text-gray-700 mx-auto mb-3" />
          <p className="text-gray-500">
            {search || statusFilter
              ? "Nenhum pedido encontrado com esses filtros"
              : "Nenhum pedido recebido ainda"}
          </p>
        </div>
      )}

      {/* Order List */}
      {!loading && !error && orders.length > 0 && (
        <div className="space-y-2">
          {orders.map((order) => (
            <div
              key={order.id}
              className={`bg-gray-900 border rounded-xl transition-colors ${
                expandedId === order.id
                  ? "border-gray-600"
                  : "border-gray-800 hover:border-gray-700"
              }`}
            >
              {/* Order Card Header */}
              <button
                onClick={() => toggleExpand(order.id)}
                className="w-full flex items-center gap-4 p-4 text-left"
              >
                {/* Order icon */}
                <div className="w-10 h-10 rounded-lg bg-gray-800 flex items-center justify-center flex-shrink-0">
                  <ShoppingCart size={16} className="text-gray-400" />
                </div>

                {/* Order info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-white">
                      #{order.orderNumber || order.id.slice(0, 8)}
                    </span>
                    <StatusBadge status={order.status} />
                    <PaymentBadge status={order.paymentStatus} />
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs text-gray-500">
                      {order.customerName || "Cliente não informado"}
                    </span>
                    <span className="text-gray-700">•</span>
                    <span className="text-xs text-gray-500">
                      {formatRelativeTime(order.createdAt)}
                    </span>
                  </div>
                </div>

                {/* Total */}
                <div className="text-right flex-shrink-0">
                  <p className="text-sm font-bold text-white">
                    {formatCurrency(order.total)}
                  </p>
                  <p className="text-xs text-gray-500">
                    {order.items?.length || 0} item{(order.items?.length || 0) !== 1 ? "s" : ""}
                  </p>
                </div>

                {/* Expand chevron */}
                <div className="flex-shrink-0 text-gray-500">
                  {expandedId === order.id ? (
                    <ChevronUp size={16} />
                  ) : (
                    <ChevronDown size={16} />
                  )}
                </div>
              </button>

              {/* Expanded Detail */}
              {expandedId === order.id && (
                <div className="border-t border-gray-800 px-4 pb-4">
                  {loadingDetail ? (
                    <div className="flex items-center justify-center py-8">
                      <RefreshCw size={16} className="animate-spin text-gray-500" />
                      <span className="ml-2 text-gray-500 text-sm">Carregando detalhes...</span>
                    </div>
                  ) : (
                    <OrderDetail
                      order={expandedOrder || order}
                      updatingStatus={updatingStatus}
                      onUpdateStatus={updateOrderStatus}
                    />
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {!loading && !error && pagination.pages > 1 && (
        <div className="flex items-center justify-between mt-6">
          <p className="text-xs text-gray-500">
            Mostrando {(pagination.page - 1) * pagination.limit + 1}–
            {Math.min(pagination.page * pagination.limit, pagination.total)} de{" "}
            {pagination.total}
          </p>
          <div className="flex items-center gap-1">
            <button
              onClick={() => goToPage(pagination.page - 1)}
              disabled={pagination.page <= 1}
              className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft size={16} />
            </button>

            {generatePageNumbers(pagination.page, pagination.pages).map(
              (p, i) =>
                p === "..." ? (
                  <span key={`ellipsis-${i}`} className="px-2 text-gray-600 text-xs">
                    ...
                  </span>
                ) : (
                  <button
                    key={p}
                    onClick={() => goToPage(p as number)}
                    className={`w-8 h-8 rounded-lg text-xs font-medium transition-colors ${
                      pagination.page === p
                        ? "bg-white text-black"
                        : "text-gray-400 hover:text-white hover:bg-gray-800"
                    }`}
                  >
                    {p}
                  </button>
                )
            )}

            <button
              onClick={() => goToPage(pagination.page + 1)}
              disabled={pagination.page >= pagination.pages}
              className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Order Detail Component ─────────────────────────────────────────────────

function OrderDetail({
  order,
  updatingStatus,
  onUpdateStatus,
}: {
  order: Order;
  updatingStatus: string | null;
  onUpdateStatus: (
    id: string,
    updates: {
      status?: OrderStatus;
      paymentStatus?: PaymentStatus;
      trackingNumber?: string;
      shippingCarrier?: string;
      internalNotes?: string;
    }
  ) => void;
}) {
  const [editTracking, setEditTracking] = useState(order.trackingNumber || "");
  const [editCarrier, setEditCarrier] = useState(order.shippingCarrier || "");
  const [editNotes, setEditNotes] = useState(order.internalNotes || "");

  const isUpdating = updatingStatus === order.id;

  return (
    <div className="pt-4 space-y-5">
      {/* Quick status update bar */}
      <div className="flex items-center gap-3 flex-wrap">
        <span className="text-xs text-gray-500 font-medium">Alterar status:</span>
        <div className="flex items-center gap-1 flex-wrap">
          {ALL_ORDER_STATUSES.map((s) => (
            <button
              key={s}
              onClick={() => onUpdateStatus(order.id, { status: s })}
              disabled={isUpdating || order.status === s}
              className={`px-2.5 py-1 text-xs rounded-lg font-medium transition-colors disabled:opacity-40 ${
                order.status === s
                  ? STATUS_COLORS[s] + " border"
                  : "bg-gray-800 text-gray-400 hover:text-white hover:bg-gray-700"
              }`}
            >
              {STATUS_LABELS[s]}
            </button>
          ))}
        </div>
        {isUpdating && (
          <RefreshCw size={12} className="animate-spin text-gray-400" />
        )}
      </div>

      {/* Two-column grid for items + info */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Left: Items */}
        <div>
          <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
            <Package size={12} />
            Itens do Pedido
          </h4>
          <div className="space-y-2">
            {(order.items || []).map((item, idx) => (
              <div
                key={item.id || idx}
                className="flex items-center gap-3 p-3 bg-gray-950 rounded-lg border border-gray-800/50"
              >
                {/* Item image or placeholder */}
                <div className="w-10 h-10 rounded-md bg-gray-800 flex items-center justify-center flex-shrink-0 overflow-hidden">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.productName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Package size={14} className="text-gray-600" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-white truncate">{item.productName}</p>
                  <p className="text-xs text-gray-500">
                    {item.variant && <span>{item.variant} • </span>}
                    {item.quantity}x {formatCurrency(item.price)}
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-sm font-medium text-white">
                    {formatCurrency(item.total || item.price * item.quantity)}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Order totals */}
          <div className="mt-3 p-3 bg-gray-950 rounded-lg border border-gray-800/50 space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-gray-500">Subtotal</span>
              <span className="text-gray-300">{formatCurrency(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-gray-500">Frete</span>
              <span className="text-gray-300">
                {order.shippingCost > 0 ? formatCurrency(order.shippingCost) : "Grátis"}
              </span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-xs">
                <span className="text-gray-500">Desconto</span>
                <span className="text-green-400">-{formatCurrency(order.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm pt-1.5 border-t border-gray-800">
              <span className="text-gray-300 font-medium">Total</span>
              <span className="text-white font-bold">{formatCurrency(order.total)}</span>
            </div>
          </div>
        </div>

        {/* Right: Info panels */}
        <div className="space-y-5">
          {/* Customer info */}
          <div>
            <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
              <User size={12} />
              Cliente
            </h4>
            <div className="p-3 bg-gray-950 rounded-lg border border-gray-800/50 space-y-1.5">
              {order.customerName && (
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">Nome</span>
                  <span className="text-gray-300">{order.customerName}</span>
                </div>
              )}
              {order.customerEmail && (
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">Email</span>
                  <span className="text-gray-300">{order.customerEmail}</span>
                </div>
              )}
              {order.customerPhone && (
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">Telefone</span>
                  <span className="text-gray-300">{order.customerPhone}</span>
                </div>
              )}
              {!order.customerName && !order.customerEmail && !order.customerPhone && (
                <p className="text-xs text-gray-600">Informações do cliente não disponíveis</p>
              )}
            </div>
          </div>

          {/* Shipping address */}
          <div>
            <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
              <MapPin size={12} />
              Endereço de Entrega
            </h4>
            <div className="p-3 bg-gray-950 rounded-lg border border-gray-800/50">
              {order.shippingAddress ? (
                <p className="text-xs text-gray-300 leading-relaxed">
                  {[
                    order.shippingAddress.street,
                    order.shippingAddress.number,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                  {order.shippingAddress.complement &&
                    ` - ${order.shippingAddress.complement}`}
                  <br />
                  {[
                    order.shippingAddress.neighborhood,
                    order.shippingAddress.city,
                    order.shippingAddress.state,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                  {order.shippingAddress.zipCode && (
                    <>
                      <br />
                      CEP: {order.shippingAddress.zipCode}
                    </>
                  )}
                </p>
              ) : (
                <p className="text-xs text-gray-600">Endereço não informado</p>
              )}
            </div>
          </div>

          {/* Payment info */}
          <div>
            <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
              <CreditCard size={12} />
              Pagamento
            </h4>
            <div className="p-3 bg-gray-950 rounded-lg border border-gray-800/50 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-500">Status</span>
                <PaymentBadge status={order.paymentStatus} />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(PAYMENT_LABELS) as PaymentStatus[]).map((ps) => (
                  <button
                    key={ps}
                    onClick={() => onUpdateStatus(order.id, { paymentStatus: ps })}
                    disabled={isUpdating || order.paymentStatus === ps}
                    className={`px-2 py-0.5 text-xs rounded-md font-medium transition-colors disabled:opacity-40 ${
                      order.paymentStatus === ps
                        ? PAYMENT_COLORS[ps] + " border"
                        : "bg-gray-800 text-gray-400 hover:text-white hover:bg-gray-700"
                    }`}
                  >
                    {PAYMENT_LABELS[ps]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Shipping / Tracking */}
          <div>
            <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
              <Truck size={12} />
              Rastreamento
            </h4>
            <div className="p-3 bg-gray-950 rounded-lg border border-gray-800/50 space-y-2">
              <div>
                <label className="text-xs text-gray-500 mb-1 block">
                  Código de rastreio
                </label>
                <input
                  type="text"
                  value={editTracking}
                  onChange={(e) => setEditTracking(e.target.value)}
                  placeholder="Ex: BR123456789XX"
                  className="w-full px-3 py-1.5 bg-gray-800 border border-gray-700 rounded-lg text-xs text-white placeholder-gray-600 focus:outline-none focus:border-gray-600"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">
                  Transportadora
                </label>
                <input
                  type="text"
                  value={editCarrier}
                  onChange={(e) => setEditCarrier(e.target.value)}
                  placeholder="Ex: Correios, Jadlog"
                  className="w-full px-3 py-1.5 bg-gray-800 border border-gray-700 rounded-lg text-xs text-white placeholder-gray-600 focus:outline-none focus:border-gray-600"
                />
              </div>
              <button
                onClick={() =>
                  onUpdateStatus(order.id, {
                    trackingNumber: editTracking,
                    shippingCarrier: editCarrier,
                  })
                }
                disabled={isUpdating}
                className="w-full py-1.5 bg-gray-800 text-gray-300 text-xs font-medium rounded-lg hover:bg-gray-700 transition-colors disabled:opacity-40"
              >
                Salvar Rastreio
              </button>
            </div>
          </div>

          {/* Internal notes */}
          <div>
            <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
              <FileText size={12} />
              Notas Internas
            </h4>
            <div className="p-3 bg-gray-950 rounded-lg border border-gray-800/50 space-y-2">
              <textarea
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                placeholder="Adicione notas internas sobre este pedido..."
                rows={3}
                className="w-full px-3 py-1.5 bg-gray-800 border border-gray-700 rounded-lg text-xs text-white placeholder-gray-600 focus:outline-none focus:border-gray-600 resize-y"
              />
              <button
                onClick={() =>
                  onUpdateStatus(order.id, { internalNotes: editNotes })
                }
                disabled={isUpdating}
                className="w-full py-1.5 bg-gray-800 text-gray-300 text-xs font-medium rounded-lg hover:bg-gray-700 transition-colors disabled:opacity-40"
              >
                Salvar Notas
              </button>
            </div>
          </div>

          {/* Dates */}
          <div className="flex items-center justify-between text-xs text-gray-600 pt-1">
            <span>Criado em {formatDate(order.createdAt)}</span>
            {order.updatedAt !== order.createdAt && (
              <span>Atualizado em {formatDate(order.updatedAt)}</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Pagination helper ──────────────────────────────────────────────────────

function generatePageNumbers(
  current: number,
  total: number
): (number | "...")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const pages: (number | "...")[] = [1];

  if (current > 3) {
    pages.push("...");
  }

  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  for (let i = start; i <= end; i++) {
    pages.push(i);
  }

  if (current < total - 2) {
    pages.push("...");
  }

  pages.push(total);

  return pages;
}
