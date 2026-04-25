import { useState, useEffect, useCallback } from "react";
import { X, User, Mail, Phone, Lock, ArrowRight, ShoppingBag, Heart, LogOut, Eye, EyeOff, Package, ChevronLeft, MapPin, CreditCard, Truck, CheckCircle2, Clock, AlertCircle } from "lucide-react";
import { API_BASE_URL, getStoreIdFromUrl, resolveUrl } from "../lib/backend";
import { useCart } from "../store/useCart";
import { useFavorites } from "../store/useFavorites";
import { formatCurrency } from "../lib/utils";

interface AccountOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  onCheckoutOpen: () => void;
  onFavoritesOpen: () => void;
}

type View = "menu" | "login" | "register" | "orders" | "orderDetail";

type OrderItem = {
  id: string;
  productName: string;
  variantName: string | null;
  quantity: number;
  price: number;
  total: number;
  productImage: string | null;
};

type Order = {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string | null;
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  total: number;
  items: OrderItem[];
  shippingAddress: string | null;
  shippingCity: string | null;
  shippingState: string | null;
  shippingZipCode: string | null;
  trackingNumber: string | null;
  shippingCarrier: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
};

const STATUS_MAP: Record<string, { label: string; color: string; icon: any; bg: string }> = {
  PENDING: { label: "Pendente", color: "text-amber-600", icon: Clock, bg: "bg-amber-50" },
  CONFIRMED: { label: "Confirmado", color: "text-blue-600", icon: CheckCircle2, bg: "bg-blue-50" },
  PROCESSING: { label: "Preparando", color: "text-purple-600", icon: Package, bg: "bg-purple-50" },
  SHIPPED: { label: "Enviado", color: "text-indigo-600", icon: Truck, bg: "bg-indigo-50" },
  DELIVERED: { label: "Entregue", color: "text-green-600", icon: CheckCircle2, bg: "bg-green-50" },
  CANCELLED: { label: "Cancelado", color: "text-red-600", icon: AlertCircle, bg: "bg-red-50" },
  REFUNDED: { label: "Reembolsado", color: "text-zinc-600", icon: AlertCircle, bg: "bg-zinc-50" },
};

const PAYMENT_STATUS_MAP: Record<string, { label: string; color: string }> = {
  PENDING: { label: "Pendente", color: "text-amber-500" },
  PAID: { label: "Pago", color: "text-green-600" },
  FAILED: { label: "Falhou", color: "text-red-500" },
  REFUNDED: { label: "Reembolsado", color: "text-zinc-500" },
  PARTIALLY_REFUNDED: { label: "Parcialmente reembolsado", color: "text-zinc-500" },
};

const PAYMENT_METHOD_MAP: Record<string, string> = {
  CREDIT_CARD: "Cartão de Crédito",
  DEBIT_CARD: "Cartão de Débito",
  PIX: "PIX",
  BOLETO: "Boleto",
  BANK_TRANSFER: "Transferência Bancária",
};

function formatDate(dateStr: string | null) {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function formatDateTime(dateStr: string | null) {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function AccountOverlay({ isOpen, onClose, onCheckoutOpen, onFavoritesOpen }: AccountOverlayProps) {
  const [view, setView] = useState<View>("login");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Login form
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [showLoginPass, setShowLoginPass] = useState(false);

  // Register form
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regLoading, setRegLoading] = useState(false);
  const [regError, setRegError] = useState<string | null>(null);
  const [showRegPass, setShowRegPass] = useState(false);

  // Logged in state
  const [customer, setCustomer] = useState<any>(null);
  const [customerToken, setCustomerToken] = useState<string | null>(null);

  // Orders state
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState<string | null>(null);

  const cartCount = useCart((s) => s.getItemCount());
  const cartTotal = useCart((s) => s.getTotal());
  const favoritesCount = useFavorites((s) => s.items.length);
  const storeId = getStoreIdFromUrl();

  // Fetch customer orders
  const fetchOrders = useCallback(async () => {
    if (!customer?.id || !storeId) return;
    setOrdersLoading(true);
    setOrdersError(null);
    try {
      const res = await fetch(
        `${API_BASE_URL}/api/public/customer/orders?customerId=${customer.id}&storeId=${storeId}`,
        customerToken ? { headers: { Authorization: `Bearer ${customerToken}` } } : undefined
      );
      const data = await res.json();
      if (res.ok && data.orders) {
        setOrders(data.orders);
      } else {
        console.error('Orders API error:', res.status, data);
        setOrdersError(data.error || 'Erro ao carregar pedidos');
      }
    } catch (err) {
      console.error('Orders fetch failed:', err);
      setOrdersError('Erro de conexão ao buscar pedidos');
    } finally {
      setOrdersLoading(false);
    }
  }, [customer?.id, storeId, customerToken]);

  // Load customer from localStorage on open
  useEffect(() => {
    if (isOpen) {
      try {
        const saved = localStorage.getItem(`vitrine_customer_${storeId}`);
        const savedToken = localStorage.getItem(`vitrine_customer_token_${storeId}`);
        if (saved) {
          setCustomer(JSON.parse(saved));
          setView("menu");
        } else {
          setCustomer(null);
          setView("login");
        }
        if (savedToken) setCustomerToken(savedToken);
        else setCustomerToken(null);
      } catch {
        setCustomer(null);
        setCustomerToken(null);
        setView("login");
      }
      setLoginError(null);
      setRegError(null);
      setSelectedOrder(null);
    }
  }, [isOpen, storeId]);

  // Fetch orders when navigating to orders view
  useEffect(() => {
    if (view === "orders" && customer?.id) {
      fetchOrders();
    }
  }, [view, customer?.id, fetchOrders]);

  // Close on Escape
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) onClose();
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKey);
      return () => window.removeEventListener("keydown", handleKey);
    }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    if (!loginEmail || !loginPassword) { setLoginError("Preencha todos os campos"); return; }
    try {
      setLoginLoading(true);
      const res = await fetch(`${API_BASE_URL}/api/public/customer/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword, storeId }),
      });
      const data = await res.json();
      if (!res.ok) {
        // If customer has no password (created via checkout), redirect to register
        if (data.error && data.error.includes('senha definida')) {
          setRegEmail(loginEmail);
          setLoginError(null);
          setView("register");
          return;
        }
        setLoginError(data.error || "Erro ao fazer login");
        return;
      }
      const cust = data.customer || { name: data.name, email: loginEmail };
      setCustomer(cust);
      localStorage.setItem(`vitrine_customer_${storeId}`, JSON.stringify(cust));
      if (data.token) {
        setCustomerToken(data.token);
        localStorage.setItem(`vitrine_customer_token_${storeId}`, data.token);
      }
      setView("menu");
    } catch (err: any) {
      setLoginError(err.message || "Erro de conexão");
    } finally {
      setLoginLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);
    if (!regName || !regEmail || !regPassword) { setRegError("Preencha todos os campos obrigatórios"); return; }
    try {
      setRegLoading(true);
      const res = await fetch(`${API_BASE_URL}/api/public/customer/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: regName, email: regEmail, phone: regPhone || undefined, password: regPassword, storeId }),
      });
      const data = await res.json();
      if (!res.ok) { setRegError(data.error || "Erro ao criar conta"); return; }
      const cust = data.customer || { name: regName, email: regEmail };
      setCustomer(cust);
      localStorage.setItem(`vitrine_customer_${storeId}`, JSON.stringify(cust));
      if (data.token) {
        setCustomerToken(data.token);
        localStorage.setItem(`vitrine_customer_token_${storeId}`, data.token);
      }
      setView("menu");
    } catch (err: any) {
      setRegError(err.message || "Erro de conexão");
    } finally {
      setRegLoading(false);
    }
  };

  const handleLogout = () => {
    setCustomer(null);
    setCustomerToken(null);
    setOrders([]);
    setOrdersError(null);
    setSelectedOrder(null);
    localStorage.removeItem(`vitrine_customer_${storeId}`);
    localStorage.removeItem(`vitrine_customer_token_${storeId}`);
    setLoginEmail("");
    setLoginPassword("");
    setView("login");
  };

  const customerInitial = (customer?.name || customer?.email || "?").charAt(0).toUpperCase();

  const getHeaderTitle = () => {
    switch (view) {
      case "menu": return "Minha Conta";
      case "login": return "Entrar";
      case "register": return "Criar Conta";
      case "orders": return selectedOrder ? `Pedido ${selectedOrder.orderNumber}` : "Meus Pedidos";
      default: return "Minha Conta";
    }
  };

  const handleBack = () => {
    if (view === "orderDetail") {
      setSelectedOrder(null);
      setView("orders");
    } else if (view === "orders") {
      setView("menu");
    } else if (view === "register") {
      setView("login");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center md:items-start">
      {/* Backdrop — hidden on mobile (panel is fullscreen) */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm hidden md:block" onClick={onClose} />

      {/* Panel — full-screen on mobile, centered card on desktop */}
      <div className="relative w-full h-full md:h-auto md:max-w-md md:mx-4 md:mt-[12vh] bg-white md:rounded-2xl md:shadow-2xl overflow-hidden flex flex-col animate-slide-in-bottom md:animate-slide-in-bottom">
        {/* Header */}
        <div className="flex items-center justify-between px-5 h-14 border-b border-zinc-100 shrink-0">
          {view !== "menu" && view !== "login" ? (
            <button onClick={handleBack} className="p-1.5 -ml-1.5 hover:bg-zinc-100 rounded-xl transition-colors">
              <ChevronLeft className="h-5 w-5 text-zinc-700" />
            </button>
          ) : (
            <button onClick={onClose} className="p-1.5 -ml-1.5 hover:bg-zinc-100 rounded-xl transition-colors">
              <X className="h-5 w-5 text-zinc-700" />
            </button>
          )}
          <h2 className="text-sm font-bold">{getHeaderTitle()}</h2>
          <div className="w-8" />
        </div>

        <div className="flex-1 md:flex-none md:max-h-[75vh] overflow-y-auto">
          {/* ── LOGGED-IN MENU ── */}
          {view === "menu" && customer && (
            <div className="p-5 space-y-4">
              {/* Profile card */}
              <div className="flex items-center gap-3 p-4 rounded-2xl bg-zinc-50 border border-zinc-100">
                <div className="h-12 w-12 rounded-full bg-black flex items-center justify-center text-white font-bold text-lg shrink-0">
                  {customerInitial}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-zinc-900 truncate">{customer.name || "Cliente"}</p>
                  <p className="text-xs text-zinc-500 truncate">{customer.email}</p>
                </div>
              </div>

              {/* Quick actions */}
              <div className="space-y-1.5">
                <button onClick={() => setView("orders")}
                  className="w-full flex items-center gap-3 p-3.5 rounded-xl bg-white border border-zinc-100 hover:bg-zinc-50 transition-colors text-left">
                  <div className="h-9 w-9 rounded-lg bg-emerald-50 flex items-center justify-center">
                    <Package className="h-4 w-4 text-emerald-600" />
                  </div>
                  <div className="flex-1">
                    <p className="text-xs font-bold text-zinc-900">Meus Pedidos</p>
                    <p className="text-[10px] text-zinc-500">Acompanhe suas compras</p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-zinc-300" />
                </button>

                <button onClick={() => { onClose(); onCheckoutOpen(); }}
                  className="w-full flex items-center gap-3 p-3.5 rounded-xl bg-white border border-zinc-100 hover:bg-zinc-50 transition-colors text-left">
                  <div className="h-9 w-9 rounded-lg bg-zinc-100 flex items-center justify-center">
                    <ShoppingBag className="h-4 w-4 text-zinc-600" />
                  </div>
                  <div className="flex-1">
                    <p className="text-xs font-bold text-zinc-900">Meu Carrinho</p>
                    <p className="text-[10px] text-zinc-500">{cartCount > 0 ? `${cartCount} itens • ${formatCurrency(cartTotal)}` : "Vazio"}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-zinc-300" />
                </button>

                <button onClick={() => { onClose(); onFavoritesOpen(); }}
                  className="w-full flex items-center gap-3 p-3.5 rounded-xl bg-white border border-zinc-100 hover:bg-zinc-50 transition-colors text-left">
                  <div className="h-9 w-9 rounded-lg bg-red-50 flex items-center justify-center">
                    <Heart className="h-4 w-4 text-red-500" />
                  </div>
                  <div className="flex-1">
                    <p className="text-xs font-bold text-zinc-900">Favoritos</p>
                    <p className="text-[10px] text-zinc-500">{favoritesCount > 0 ? `${favoritesCount} itens` : "Nenhum favorito"}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-zinc-300" />
                </button>

                <button onClick={handleLogout}
                  className="w-full flex items-center gap-3 p-3.5 rounded-xl bg-white border border-zinc-100 hover:bg-red-50 transition-colors text-left">
                  <div className="h-9 w-9 rounded-lg bg-red-50 flex items-center justify-center">
                    <LogOut className="h-4 w-4 text-red-500" />
                  </div>
                  <div className="flex-1">
                    <p className="text-xs font-bold text-red-600">Sair da conta</p>
                  </div>
                </button>
              </div>
            </div>
          )}

          {/* ── ORDERS LIST ── */}
          {view === "orders" && !selectedOrder && (
            <div className="p-5 space-y-3">
              {ordersLoading ? (
                <div className="flex flex-col items-center justify-center py-12 gap-3">
                  <div className="w-8 h-8 border-3 border-zinc-200 border-t-zinc-600 rounded-full animate-spin" />
                  <p className="text-sm text-zinc-500">Carregando pedidos...</p>
                </div>
              ) : ordersError ? (
                <div className="flex flex-col items-center justify-center py-12 gap-3">
                  <AlertCircle className="h-12 w-12 text-red-200" />
                  <p className="text-sm font-medium text-red-500">{ordersError}</p>
                  <button onClick={fetchOrders} className="text-xs text-black font-bold underline underline-offset-2">Tentar novamente</button>
                </div>
              ) : orders.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 gap-3">
                  <Package className="h-12 w-12 text-zinc-200" />
                  <p className="text-sm font-medium text-zinc-400">Nenhum pedido encontrado</p>
                  <p className="text-xs text-zinc-300">Seus pedidos aparecerão aqui</p>
                </div>
              ) : (
                orders.map((order) => {
                  const statusInfo = STATUS_MAP[order.status] || STATUS_MAP.PENDING;
                  const StatusIcon = statusInfo.icon;
                  const payStatus = PAYMENT_STATUS_MAP[order.paymentStatus] || PAYMENT_STATUS_MAP.PENDING;
                  return (
                    <button
                      key={order.id}
                      onClick={() => setSelectedOrder(order)}
                      className="w-full text-left p-4 rounded-xl border border-zinc-100 hover:border-zinc-200 hover:bg-zinc-50 transition-all"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p className="text-sm font-bold text-zinc-900">{order.orderNumber}</p>
                          <p className="text-[10px] text-zinc-400">{formatDateTime(order.createdAt)}</p>
                        </div>
                        <div className={`flex items-center gap-1 px-2 py-1 rounded-full ${statusInfo.bg}`}>
                          <StatusIcon className={`h-3 w-3 ${statusInfo.color}`} />
                          <span className={`text-[10px] font-bold ${statusInfo.color}`}>{statusInfo.label}</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-zinc-500">{order.items.length} {order.items.length === 1 ? "item" : "itens"}</p>
                        <p className="text-sm font-bold text-zinc-900">{formatCurrency(order.total)}</p>
                      </div>
                      {/* Item thumbnails row */}
                      <div className="flex gap-1.5 mt-2.5">
                        {order.items.slice(0, 4).map((item, i) => (
                          <div key={item.id} className="h-10 w-10 rounded-lg bg-zinc-100 overflow-hidden shrink-0">
                            {item.productImage ? (
                              <img src={resolveUrl(item.productImage) || undefined} alt={item.productName} className="h-full w-full object-cover" />
                            ) : (
                              <div className="h-full w-full flex items-center justify-center">
                                <Package className="h-4 w-4 text-zinc-300" />
                              </div>
                            )}
                          </div>
                        ))}
                        {order.items.length > 4 && (
                          <div className="h-10 w-10 rounded-lg bg-zinc-100 flex items-center justify-center shrink-0">
                            <span className="text-[10px] font-bold text-zinc-400">+{order.items.length - 4}</span>
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}

          {/* ── ORDER DETAIL ── */}
          {view === "orders" && selectedOrder && (
            <div className="p-5 space-y-4">
              {/* Status badge */}
              {(() => {
                const statusInfo = STATUS_MAP[selectedOrder.status] || STATUS_MAP.PENDING;
                const StatusIcon = statusInfo.icon;
                return (
                  <div className={`flex items-center gap-2 p-3 rounded-xl ${statusInfo.bg}`}>
                    <StatusIcon className={`h-5 w-5 ${statusInfo.color}`} />
                    <span className={`text-sm font-bold ${statusInfo.color}`}>{statusInfo.label}</span>
                  </div>
                );
              })()}

              {/* Payment info */}
              <div className="p-3 rounded-xl bg-zinc-50 border border-zinc-100 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-zinc-500">Pagamento</span>
                  <span className={`text-xs font-bold ${(PAYMENT_STATUS_MAP[selectedOrder.paymentStatus] || PAYMENT_STATUS_MAP.PENDING).color}`}>
                    {(PAYMENT_STATUS_MAP[selectedOrder.paymentStatus] || PAYMENT_STATUS_MAP.PENDING).label}
                  </span>
                </div>
                {selectedOrder.paymentMethod && (
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-zinc-500">Método</span>
                    <div className="flex items-center gap-1.5">
                      <CreditCard className="h-3 w-3 text-zinc-400" />
                      <span className="text-xs font-medium text-zinc-700">
                        {PAYMENT_METHOD_MAP[selectedOrder.paymentMethod] || selectedOrder.paymentMethod}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Items */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Itens do pedido</h4>
                {selectedOrder.items.map((item) => (
                  <div key={item.id} className="flex gap-3 p-2 rounded-xl bg-zinc-50 border border-zinc-100">
                    <div className="h-14 w-14 rounded-lg bg-zinc-100 overflow-hidden shrink-0">
                      {item.productImage ? (
                        <img src={resolveUrl(item.productImage) || undefined} alt={item.productName} className="h-full w-full object-cover" />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center">
                          <Package className="h-5 w-5 text-zinc-300" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-zinc-900 truncate">{item.productName}</p>
                      {item.variantName && <p className="text-[10px] text-zinc-400">{item.variantName}</p>}
                      <div className="flex items-center justify-between mt-1">
                        <span className="text-[10px] text-zinc-400">Qtd: {item.quantity}</span>
                        <span className="text-xs font-bold text-zinc-900">{formatCurrency(item.total)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Totals */}
              <div className="p-3 rounded-xl bg-zinc-50 border border-zinc-100 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-xs text-zinc-500">Subtotal</span>
                  <span className="text-xs text-zinc-700">{formatCurrency(selectedOrder.subtotal)}</span>
                </div>
                {selectedOrder.shipping > 0 && (
                  <div className="flex justify-between">
                    <span className="text-xs text-zinc-500">Frete</span>
                    <span className="text-xs text-zinc-700">{formatCurrency(selectedOrder.shipping)}</span>
                  </div>
                )}
                {selectedOrder.shipping === 0 && (
                  <div className="flex justify-between">
                    <span className="text-xs text-zinc-500">Frete</span>
                    <span className="text-xs font-bold text-green-600">Grátis</span>
                  </div>
                )}
                {selectedOrder.discount > 0 && (
                  <div className="flex justify-between">
                    <span className="text-xs text-zinc-500">Desconto</span>
                    <span className="text-xs text-green-600">-{formatCurrency(selectedOrder.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-1.5 border-t border-zinc-200">
                  <span className="text-sm font-bold text-zinc-900">Total</span>
                  <span className="text-sm font-black text-zinc-900">{formatCurrency(selectedOrder.total)}</span>
                </div>
              </div>

              {/* Shipping address */}
              {selectedOrder.shippingAddress && (
                <div className="p-3 rounded-xl bg-zinc-50 border border-zinc-100 space-y-1">
                  <div className="flex items-center gap-1.5 mb-1">
                    <MapPin className="h-3.5 w-3.5 text-zinc-400" />
                    <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Endereço de entrega</span>
                  </div>
                  <p className="text-xs text-zinc-700">{selectedOrder.shippingAddress}</p>
                  <p className="text-xs text-zinc-500">
                    {selectedOrder.shippingCity}{selectedOrder.shippingState ? ` - ${selectedOrder.shippingState}` : ""}
                    {selectedOrder.shippingZipCode ? ` • ${selectedOrder.shippingZipCode}` : ""}
                  </p>
                </div>
              )}

              {/* Tracking */}
              {selectedOrder.trackingNumber && (
                <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-100 space-y-1">
                  <div className="flex items-center gap-1.5 mb-1">
                    <Truck className="h-3.5 w-3.5 text-indigo-500" />
                    <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider">Rastreio</span>
                  </div>
                  <p className="text-xs text-indigo-700 font-mono">{selectedOrder.trackingNumber}</p>
                  {selectedOrder.shippingCarrier && (
                    <p className="text-[10px] text-indigo-400">{selectedOrder.shippingCarrier}</p>
                  )}
                </div>
              )}

              {/* Timeline */}
              <div className="p-3 rounded-xl bg-zinc-50 border border-zinc-100 space-y-2">
                <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Linha do tempo</span>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-2 rounded-full bg-green-500 shrink-0" />
                    <span className="text-xs text-zinc-700">Pedido criado em {formatDateTime(selectedOrder.createdAt)}</span>
                  </div>
                  {selectedOrder.shippedAt && (
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full bg-indigo-500 shrink-0" />
                      <span className="text-xs text-zinc-700">Enviado em {formatDate(selectedOrder.shippedAt)}</span>
                    </div>
                  )}
                  {selectedOrder.deliveredAt && (
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full bg-green-500 shrink-0" />
                      <span className="text-xs text-zinc-700">Entregue em {formatDate(selectedOrder.deliveredAt)}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ── LOGIN FORM ── */}
          {view === "login" && !customer && (
            <div className="p-5 md:p-5 space-y-5 flex flex-col justify-center md:justify-start min-h-0 md:min-h-0">
              {/* Welcome */}
              <div className="text-center">
                <div className="h-14 w-14 rounded-full bg-zinc-100 flex items-center justify-center mx-auto mb-3">
                  <User className="h-6 w-6 text-zinc-400" />
                </div>
                <h3 className="text-lg font-black tracking-tight">Bem-vindo de volta</h3>
                <p className="text-xs text-zinc-500 mt-0.5">Entre com seu e-mail e senha</p>
              </div>

              {loginError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-100 text-xs font-medium text-red-600">
                  {loginError}
                </div>
              )}

              <form onSubmit={handleLogin} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">E-mail</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                    <input type="email" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} placeholder="seu@email.com" required
                      className="w-full rounded-xl border border-zinc-200 bg-zinc-50 pl-10 pr-4 py-3 text-sm focus:border-black focus:outline-none focus:ring-1 focus:ring-black transition-colors" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Senha</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                    <input type={showLoginPass ? "text" : "password"} value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} placeholder="Sua senha" required
                      className="w-full rounded-xl border border-zinc-200 bg-zinc-50 pl-10 pr-10 py-3 text-sm focus:border-black focus:outline-none focus:ring-1 focus:ring-black transition-colors" />
                    <button type="button" onClick={() => setShowLoginPass(!showLoginPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600">
                      {showLoginPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <button type="submit" disabled={loginLoading}
                  className="w-full rounded-xl bg-black py-3 text-sm font-bold text-white transition-all active:scale-[0.98] hover:bg-zinc-900 disabled:opacity-70">
                  {loginLoading ? "Entrando..." : "Entrar"}
                </button>
              </form>

              <div className="relative flex items-center gap-3">
                <div className="flex-1 h-px bg-zinc-100" />
                <span className="text-[10px] text-zinc-400 font-medium">ou</span>
                <div className="flex-1 h-px bg-zinc-100" />
              </div>

              <p className="text-sm text-center text-zinc-600">
                Não tem uma conta?{" "}
                <button onClick={() => { setRegError(null); setView("register"); }} className="text-black font-bold underline underline-offset-2 hover:text-zinc-700 transition-colors">
                  Criar conta
                </button>
              </p>
            </div>
          )}

          {/* ── REGISTER FORM ── */}
          {view === "register" && !customer && (
            <div className="p-5 md:p-5 space-y-5 flex flex-col justify-center md:justify-start min-h-0 md:min-h-0">
              {/* Welcome */}
              <div className="text-center">
                <div className="h-14 w-14 rounded-full bg-zinc-100 flex items-center justify-center mx-auto mb-3">
                  <User className="h-6 w-6 text-zinc-400" />
                </div>
                <h3 className="text-lg font-black tracking-tight">Criar conta</h3>
                <p className="text-xs text-zinc-500 mt-0.5">Cadastre-se para acompanhar seus pedidos</p>
              </div>

              {regError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-100 text-xs font-medium text-red-600">
                  {regError}
                </div>
              )}

              <form onSubmit={handleRegister} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Nome completo</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                    <input type="text" value={regName} onChange={(e) => setRegName(e.target.value)} placeholder="Seu nome" required
                      className="w-full rounded-xl border border-zinc-200 bg-zinc-50 pl-10 pr-4 py-3 text-sm focus:border-black focus:outline-none focus:ring-1 focus:ring-black transition-colors" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">E-mail</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                    <input type="email" value={regEmail} onChange={(e) => setRegEmail(e.target.value)} placeholder="seu@email.com" required
                      className="w-full rounded-xl border border-zinc-200 bg-zinc-50 pl-10 pr-4 py-3 text-sm focus:border-black focus:outline-none focus:ring-1 focus:ring-black transition-colors" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">WhatsApp <span className="text-zinc-400 font-normal">(opcional)</span></label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                    <input type="text" value={regPhone} onChange={(e) => setRegPhone(e.target.value)} placeholder="(11) 99999-9999"
                      className="w-full rounded-xl border border-zinc-200 bg-zinc-50 pl-10 pr-4 py-3 text-sm focus:border-black focus:outline-none focus:ring-1 focus:ring-black transition-colors" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Senha</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                    <input type={showRegPass ? "text" : "password"} value={regPassword} onChange={(e) => setRegPassword(e.target.value)} placeholder="Mínimo 6 caracteres" required
                      className="w-full rounded-xl border border-zinc-200 bg-zinc-50 pl-10 pr-10 py-3 text-sm focus:border-black focus:outline-none focus:ring-1 focus:ring-black transition-colors" />
                    <button type="button" onClick={() => setShowRegPass(!showRegPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600">
                      {showRegPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <button type="submit" disabled={regLoading}
                  className="w-full rounded-xl bg-black py-3 text-sm font-bold text-white transition-all active:scale-[0.98] hover:bg-zinc-900 disabled:opacity-70">
                  {regLoading ? "Criando conta..." : "Criar conta"}
                </button>
              </form>

              <div className="relative flex items-center gap-3">
                <div className="flex-1 h-px bg-zinc-100" />
                <span className="text-[10px] text-zinc-400 font-medium">ou</span>
                <div className="flex-1 h-px bg-zinc-100" />
              </div>

              <p className="text-sm text-center text-zinc-600">
                Já tem uma conta?{" "}
                <button onClick={() => { setLoginError(null); setView("login"); }} className="text-black font-bold underline underline-offset-2 hover:text-zinc-700 transition-colors">
                  Entrar
                </button>
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
