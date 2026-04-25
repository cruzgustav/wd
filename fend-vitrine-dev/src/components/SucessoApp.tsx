import { useEffect, useState } from "react";
import { getStoreBasePath } from "../lib/backend";
import Check from "lucide-react/dist/esm/icons/check";
import Copy from "lucide-react/dist/esm/icons/copy";
import ExternalLink from "lucide-react/dist/esm/icons/external-link";
import ArrowLeft from "lucide-react/dist/esm/icons/arrow-left";
import Package from "lucide-react/dist/esm/icons/package";

type PaymentResponse = {
  payment?: {
    pixQrCode?: string | null;
    pixCode?: string | null;
    boletoUrl?: string | null;
  };
  orderNumber?: string;
  total?: number;
  [key: string]: unknown;
};

export default function SucessoApp() {
  const [data, setData] = useState<PaymentResponse | null>(null);
  const [copied, setCopied] = useState(false);
  const basePath = getStoreBasePath();

  useEffect(() => {
    const raw = sessionStorage.getItem("lastCheckoutResult");
    if (raw) {
      try { setData(JSON.parse(raw)); } catch { setData(null); }
    }
  }, []);

  const pixQrCode = data?.payment?.pixQrCode ?? null;
  const pixCode = data?.payment?.pixCode ?? null;
  const boletoUrl = data?.payment?.boletoUrl ?? null;

  const handleCopy = async () => {
    if (!pixCode) return;
    try {
      await navigator.clipboard.writeText(pixCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      alert("Não foi possível copiar o código PIX.");
    }
  };

  return (
    <div className="app-shell bg-zinc-50 flex flex-col">
      <div className="w-full px-4 py-8 flex flex-col items-center">
        {/* Ícone de sucesso */}
        <div className="h-16 w-16 rounded-full bg-emerald-100 flex items-center justify-center mb-5">
          <Check className="h-8 w-8 text-emerald-600" />
        </div>

        <h1 className="mb-1.5 text-xl font-black tracking-tight">Pedido confirmado!</h1>
        <p className="mb-6 text-xs text-zinc-500 text-center max-w-[280px]">
          Enviamos os detalhes do seu pedido para o seu e-mail.
        </p>

        {/* Order info */}
        {data?.orderNumber && (
          <div className="w-full rounded-2xl bg-white p-3.5 shadow-sm border border-zinc-100 mb-3 flex items-center gap-2.5">
            <Package className="h-4 w-4 text-zinc-400" />
            <div>
              <p className="text-[9px] text-zinc-400 font-medium">Número do pedido</p>
              <p className="text-xs font-bold text-zinc-900">#{data.orderNumber}</p>
            </div>
          </div>
        )}

        {/* PIX */}
        {pixQrCode && (
          <div className="w-full mb-3 rounded-2xl bg-white p-4 shadow-sm border border-zinc-100 space-y-3">
            <div className="flex items-center gap-2">
              <div className="h-7 w-7 rounded-lg bg-emerald-100 flex items-center justify-center">
                <span className="text-[9px] font-black text-emerald-700">PIX</span>
              </div>
              <div>
                <p className="text-xs font-bold text-zinc-900">Pague com PIX</p>
                <p className="text-[9px] text-zinc-400">Escaneie o QR code ou copie o código</p>
              </div>
            </div>
            <div className="flex justify-center">
              <img
                src={`data:image/png;base64,${pixQrCode}`}
                alt="QR Code PIX"
                className="h-48 w-48 rounded-xl border border-zinc-100 object-contain"
              />
            </div>
            {pixCode && (
              <button
                type="button"
                onClick={handleCopy}
                className={`w-full rounded-xl py-2.5 text-xs font-bold transition-all active:scale-[0.98] flex items-center justify-center gap-1.5 ${
                  copied
                    ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
                    : "bg-black text-white hover:bg-zinc-900"
                }`}
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Copiado!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copiar código PIX
                  </>
                )}
              </button>
            )}
          </div>
        )}

        {/* Boleto */}
        {boletoUrl && (
          <div className="w-full mb-3 rounded-2xl bg-white p-4 shadow-sm border border-zinc-100 space-y-2.5">
            <div className="flex items-center gap-2">
              <div className="h-7 w-7 rounded-lg bg-blue-100 flex items-center justify-center">
                <span className="text-[9px] font-black text-blue-700">BOL</span>
              </div>
              <div>
                <p className="text-xs font-bold text-zinc-900">Pague com boleto</p>
                <p className="text-[9px] text-zinc-400">1-3 dias úteis para confirmar</p>
              </div>
            </div>
            <a
              href={boletoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-black py-2.5 text-xs font-bold text-white hover:bg-zinc-900 transition-colors active:scale-[0.98]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Abrir boleto
            </a>
          </div>
        )}

        {/* Fallback */}
        {!pixQrCode && !boletoUrl && (
          <div className="w-full rounded-2xl bg-white p-5 shadow-sm border border-zinc-100 text-center mb-3">
            <p className="text-xs text-zinc-600">Em instantes você receberá as instruções por e-mail.</p>
          </div>
        )}

        {/* Back to store */}
        <a
          href={basePath || "/"}
          className="mt-3 w-full inline-flex items-center justify-center gap-1.5 rounded-2xl border-2 border-zinc-200 px-4 py-3 text-xs font-bold text-zinc-800 hover:border-zinc-300 hover:bg-zinc-100 transition-colors active:scale-[0.98]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar para a loja
        </a>
      </div>
    </div>
  );
}
