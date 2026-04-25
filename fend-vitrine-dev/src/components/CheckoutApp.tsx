import { useCart } from "../store/useCart";
import { formatCurrency } from "../lib/utils";
import { API_BASE_URL, getStoreIdFromUrl, getStoreBasePath } from "../lib/backend";
import { useState, useEffect, type FormEvent } from "react";
import { PageTransition } from "./PageTransition";
import ArrowLeft from "lucide-react/dist/esm/icons/arrow-left";
import CreditCard from "lucide-react/dist/esm/icons/credit-card";
import QrCode from "lucide-react/dist/esm/icons/qr-code";
import Barcode from "lucide-react/dist/esm/icons/barcode";
import MessageCircle from "lucide-react/dist/esm/icons/message-circle";
import Shield from "lucide-react/dist/esm/icons/shield";
import Lock from "lucide-react/dist/esm/icons/lock";
import ChevronRight from "lucide-react/dist/esm/icons/chevron-right";
import Check from "lucide-react/dist/esm/icons/check";

type PaymentMethod = "PIX" | "BOLETO" | "CREDIT_CARD" | "WHATSAPP";

export default function CheckoutApp() {
  const items = useCart((state) => state.items);
  const getTotal = useCart((state) => state.getTotal);
  const clearCart = useCart((state) => state.clearCart);

  const [step, setStep] = useState<1 | 2>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("PIX");
  const [error, setError] = useState<string | null>(null);
  const [couponCode, setCouponCode] = useState("");
  const [couponError, setCouponError] = useState<string | null>(null);

  const storeId = getStoreIdFromUrl();
  const basePath = getStoreBasePath();

  // Get logged-in customer from localStorage
  const [loggedInCustomer, setLoggedInCustomer] = useState<any>(null);
  const [customerToken, setCustomerToken] = useState<string | null>(null);
  useEffect(() => {
    if (storeId) {
      try {
        const saved = localStorage.getItem(`vitrine_customer_${storeId}`);
        const savedToken = localStorage.getItem(`vitrine_customer_token_${storeId}`);
        if (saved) setLoggedInCustomer(JSON.parse(saved));
        if (savedToken) setCustomerToken(savedToken);
      } catch {}
    }
  }, [storeId]);

  if (!storeId) {
    return (
      <div className="app-shell p-4">
        <p className="font-semibold text-red-500">Loja não encontrada na URL.</p>
        <a href="/" className="text-sm text-blue-500 underline mt-2 block">Voltar</a>
      </div>
    );
  }

  const total = getTotal();
  const itemCount = items.reduce((acc, item) => acc + item.quantity, 0);

  const PAYMENT_OPTIONS: { method: PaymentMethod; label: string; icon: any; desc: string }[] = [
    { method: "PIX", label: "PIX", icon: QrCode, desc: "Aprovação imediata" },
    { method: "CREDIT_CARD", label: "Cartão", icon: CreditCard, desc: "Até 12x sem juros" },
    { method: "BOLETO", label: "Boleto", icon: Barcode, desc: "1-3 dias úteis" },
    { method: "WHATSAPP", label: "WhatsApp", icon: MessageCircle, desc: "Finalizar no chat" },
  ];

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    if (items.length === 0) { setError("Seu carrinho está vazio."); return; }

    const formData = new FormData(e.currentTarget);
    const rawDocument = String(formData.get("document") || "").replace(/\D/g, "");
    if (rawDocument.length < 11) { setError("CPF/CNPJ inválido."); return; }

    const rawZip = String(formData.get("zipCode") || "").replace(/\D/g, "");
    const rawPhone = String(formData.get("phone") || "").replace(/\D/g, "");

    const payload = {
      storeId,
      items: items.map(item => ({ productId: item.id, quantity: item.quantity })),
      customer: { name: formData.get("name"), email: formData.get("email"), document: rawDocument, phone: rawPhone || undefined },
      shipping: { address: formData.get("address"), city: formData.get("city"), state: formData.get("state"), zipCode: rawZip, country: formData.get("country") || "Brasil" },
      paymentMethod,
      ...(couponCode ? { couponCode } : {}),
      ...(loggedInCustomer?.id ? { customerId: loggedInCustomer.id } : {}),
    };

    try {
      setIsSubmitting(true);
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (customerToken) headers["Authorization"] = `Bearer ${customerToken}`;
      const res = await fetch(`${API_BASE_URL}/api/public/checkout`, { method: "POST", headers, body: JSON.stringify(payload) });
      let data: any = null;
      try { data = await res.json(); } catch {}
      if (!res.ok) { setError(data?.error || `Erro ${res.status}`); return; }
      if (data?.action === "REDIRECT_CHECKOUT" && data?.checkoutUrl) { clearCart(); window.location.href = data.checkoutUrl; return; }
      if (data?.action === "WHATSAPP_REDIRECT") { clearCart(); const msg = encodeURIComponent(`Olá! Quero finalizar o pedido ${data.orderNumber ?? ""} no valor de ${data.total ? formatCurrency(data.total) : ""}.`); window.location.href = `https://wa.me/${data.whatsappNumber}?text=${msg}`; return; }
      if (data?.action === "PAYMENT_GATEWAY") { sessionStorage.setItem("lastCheckoutResult", JSON.stringify(data)); clearCart(); window.location.href = `${basePath}/sucesso`; return; }
      throw new Error("Resposta inesperada.");
    } catch (err: any) { setError(err.message ?? "Erro no checkout."); } finally { setIsSubmitting(false); }
  };

  return (
    <PageTransition>
      <div className="app-shell bg-zinc-50 flex flex-col pb-28 relative">
        <div className="w-full px-4 py-5 flex flex-col">
          <button type="button" onClick={() => step === 1 ? window.location.href = basePath || "/" : setStep(1)} className="mb-5 flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-black transition-colors self-start">
            <ArrowLeft className="h-3.5 w-3.5" />{step === 1 ? "Voltar para a loja" : "Voltar"}
          </button>

          {items.length > 0 && (
            <div className="flex gap-1.5 mb-6">
              <div className={`h-1 flex-1 rounded-full transition-colors duration-500 ${step >= 1 ? "bg-black" : "bg-zinc-200"}`} />
              <div className={`h-1 flex-1 rounded-full transition-colors duration-500 ${step === 2 ? "bg-black" : "bg-zinc-200"}`} />
            </div>
          )}

          {items.length === 0 ? (
            <div className="mt-16 flex flex-col items-center justify-center text-center">
              <div className="h-16 w-16 rounded-full bg-zinc-100 flex items-center justify-center mb-4"><ShoppingCartIcon className="h-7 w-7 text-zinc-300" /></div>
              <h1 className="mb-2 text-lg font-bold">Carrinho vazio</h1>
              <p className="text-xs text-zinc-500">Volte para a loja para adicionar produtos.</p>
            </div>
          ) : (
            <>
              <h1 className="mb-5 text-lg font-black tracking-tight">{step === 1 ? "Resumo do pedido" : "Finalizar compra"}</h1>

              {step === 1 && (
                <div className="space-y-3">
                  <div className="rounded-2xl bg-white p-4 shadow-sm border border-zinc-100">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-[9px] font-bold uppercase tracking-widest text-zinc-400">Itens</h3>
                      <span className="text-[9px] font-semibold text-zinc-500">{itemCount} {itemCount === 1 ? "item" : "itens"}</span>
                    </div>
                    <div className="space-y-2.5">
                      {items.map(item => (
                        <div key={`${item.id}-${JSON.stringify(item.variant)}`} className="flex items-center gap-2.5">
                          <div className="h-11 w-11 rounded-lg overflow-hidden bg-zinc-100 border border-zinc-100 shrink-0"><img src={item.image} alt={item.name} className="h-full w-full object-cover" /></div>
                          <div className="flex-1 min-w-0"><p className="text-xs font-semibold text-zinc-900 truncate">{item.name}</p><p className="text-[10px] text-zinc-500">{item.quantity}x {formatCurrency(item.price)}</p></div>
                          <p className="text-xs font-bold text-zinc-900">{formatCurrency(item.price * item.quantity)}</p>
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 pt-3 border-t border-zinc-100 flex items-center justify-between">
                      <span className="text-xs font-medium text-zinc-500">Total</span>
                      <span className="text-xl font-black text-black">{formatCurrency(total)}</span>
                    </div>
                  </div>

                  {/* Coupon */}
                  <div className="rounded-2xl bg-white p-3.5 shadow-sm border border-zinc-100">
                    <div className="flex gap-2">
                      <input value={couponCode} onChange={e => { setCouponCode(e.target.value); setCouponError(null); }} placeholder="Cupom de desconto" className="flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm focus:border-black focus:outline-none focus:ring-1 focus:ring-black" />
                      <button onClick={() => { if (!couponCode.trim()) setCouponError("Digite um cupom"); }} className="px-4 py-2.5 rounded-xl bg-zinc-900 text-white text-xs font-bold hover:bg-zinc-800">Aplicar</button>
                    </div>
                    {couponError && <p className="text-[10px] text-red-500 mt-1.5">{couponError}</p>}
                  </div>

                  <div className="rounded-2xl bg-white p-3.5 shadow-sm border border-zinc-100">
                    <p className="text-[10px] text-zinc-500"><span className="font-semibold text-zinc-700">3x de {formatCurrency(total / 3)}</span> sem juros</p>
                  </div>
                </div>
              )}

              {step === 2 && (
                <form id="checkout-form" onSubmit={handleSubmit} className="space-y-4">
                  <div className="rounded-2xl bg-white p-4 shadow-sm border border-zinc-100 space-y-2.5">
                    <h3 className="text-[9px] font-bold uppercase tracking-widest text-zinc-400">Dados pessoais</h3>
                    <input name="name" placeholder="Nome completo" required defaultValue={loggedInCustomer?.name || ""} className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm focus:border-black focus:outline-none focus:ring-1 focus:ring-black" />
                    <div className="flex gap-2.5">
                      <input name="email" type="email" placeholder="E-mail" required defaultValue={loggedInCustomer?.email || ""} className="flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm focus:border-black focus:outline-none focus:ring-1 focus:ring-black" />
                      <input name="phone" placeholder="WhatsApp" defaultValue={loggedInCustomer?.phone || ""} required className="w-32 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm focus:border-black focus:outline-none focus:ring-1 focus:ring-black" />
                    </div>
                    <input name="document" placeholder="CPF ou CNPJ" defaultValue={loggedInCustomer?.document || ""} required className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm focus:border-black focus:outline-none focus:ring-1 focus:ring-black" />
                  </div>

                  <div className="rounded-2xl bg-white p-4 shadow-sm border border-zinc-100 space-y-2.5">
                    <h3 className="text-[9px] font-bold uppercase tracking-widest text-zinc-400">Endereço de entrega</h3>
                    <input name="address" placeholder="Endereço e Número" required className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm focus:border-black focus:outline-none focus:ring-1 focus:ring-black" />
                    <div className="flex gap-2.5">
                      <input name="city" placeholder="Cidade" required className="flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm focus:border-black focus:outline-none focus:ring-1 focus:ring-black" />
                      <input name="state" placeholder="UF" required className="w-16 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm focus:border-black focus:outline-none focus:ring-1 focus:ring-black" />
                    </div>
                    <div className="flex gap-2.5">
                      <input name="zipCode" placeholder="CEP" required className="flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm focus:border-black focus:outline-none focus:ring-1 focus:ring-black" />
                      <input name="country" placeholder="País" defaultValue="Brasil" required className="flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm focus:border-black focus:outline-none focus:ring-1 focus:ring-black" />
                    </div>
                  </div>

                  <div className="rounded-2xl bg-white p-4 shadow-sm border border-zinc-100 space-y-2.5">
                    <h3 className="text-[9px] font-bold uppercase tracking-widest text-zinc-400">Pagamento</h3>
                    <div className="grid grid-cols-2 gap-2">
                      {PAYMENT_OPTIONS.map(({ method, label, icon: Icon, desc }) => (
                        <button key={method} type="button" onClick={() => setPaymentMethod(method)}
                          className={`rounded-xl border px-3 py-2.5 text-left transition-all ${paymentMethod === method ? "border-black bg-black text-white shadow-md" : "border-zinc-200 bg-zinc-50 text-zinc-600 hover:border-zinc-300"}`}>
                          <div className="flex items-center gap-1.5">
                            <Icon className={`h-3.5 w-3.5 ${paymentMethod === method ? "text-white" : "text-zinc-500"}`} />
                            <span className="text-[10px] font-bold">{label}</span>
                            {paymentMethod === method && <Check className="h-2.5 w-2.5 ml-auto" />}
                          </div>
                          <span className={`text-[9px] mt-0.5 block ${paymentMethod === method ? "text-zinc-300" : "text-zinc-400"}`}>{desc}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-center gap-1.5 py-1.5">
                    <Lock className="h-3 w-3 text-zinc-400" />
                    <span className="text-[9px] text-zinc-400 font-medium">Pagamento 100% seguro</span>
                    <Shield className="h-3 w-3 text-zinc-400" />
                  </div>
                </form>
              )}
            </>
          )}
        </div>

        {items.length > 0 && (
          <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-zinc-200 p-3 z-50">
            <div className="max-w-lg mx-auto flex flex-col gap-2">
              {error && step === 2 && <div className="rounded-xl bg-red-50 border border-red-100 px-3 py-2 text-[10px] font-medium text-red-600 text-center">{error}</div>}
              {step === 1 ? (
                <button type="button" onClick={() => setStep(2)} className="w-full rounded-2xl bg-black py-3.5 text-sm font-bold text-white transition-all active:scale-[0.98] shadow-lg hover:bg-zinc-900 flex items-center justify-center gap-1.5">Continuar <ChevronRight className="h-3.5 w-3.5" /></button>
              ) : (
                <button type="submit" form="checkout-form" disabled={isSubmitting} className="w-full rounded-2xl bg-black py-3.5 text-sm font-bold text-white transition-all active:scale-[0.98] shadow-lg hover:bg-zinc-900 disabled:opacity-70 flex items-center justify-center gap-1.5">
                  {isSubmitting ? <><span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Processando...</> : <><Lock className="h-3.5 w-3.5" />Pagar {formatCurrency(total)}</>}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </PageTransition>
  );
}

function ShoppingCartIcon({ className }: { className?: string }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>;
}
