import Phone from "lucide-react/dist/esm/icons/phone";
import MapPin from "lucide-react/dist/esm/icons/map-pin";
import Instagram from "lucide-react/dist/esm/icons/instagram";
import Globe from "lucide-react/dist/esm/icons/globe";
import MessageCircle from "lucide-react/dist/esm/icons/message-circle";

interface StoreInfoProps {
  storeName: string;
  description?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  instagram?: string | null;
  website?: string | null;
  addressLine?: string | null;
}

export function StoreInfo({ storeName, description, phone, whatsapp, instagram, website, addressLine }: StoreInfoProps) {
  const hasAnyContact = phone || whatsapp || instagram || website || addressLine;
  if (!hasAnyContact) return null;

  const normalizedInstagram = instagram
    ? instagram.startsWith("http")
      ? instagram
      : `https://instagram.com/${instagram.replace("@", "")}`
    : null;

  const mapsUrl = addressLine
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addressLine)}`
    : null;

  return (
    <section className="mt-10 px-4">
      <div className="mx-auto max-w-md rounded-3xl border border-zinc-100 bg-white/80 px-5 py-5 shadow-sm backdrop-blur-md">
        <div className="mb-4">
          <h2 className="text-xs font-black uppercase tracking-[0.25em] text-zinc-400">Sobre a loja</h2>
          <p className="mt-1 text-sm font-semibold text-zinc-900">{storeName}</p>
          {description && <p className="mt-1 text-xs text-zinc-500 line-clamp-2">{description}</p>}
        </div>

        {addressLine && (
          <div className="mb-3 flex items-start gap-2 text-xs text-zinc-500">
            <MapPin className="mt-[2px] h-4 w-4 text-zinc-400" />
            <div>
              <span className="font-semibold text-zinc-700">Endereço</span>
              <p>{addressLine}</p>
            </div>
          </div>
        )}

        <div className="mt-3 flex flex-wrap gap-2">
          {phone && (
            <a href={`tel:${phone}`} className="inline-flex items-center gap-1 rounded-full bg-zinc-900 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-white">
              <Phone className="h-3 w-3" /> Ligar
            </a>
          )}
          {whatsapp && (
            <a
              href={`https://wa.me/${whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent("Olá! Acabei de ver sua vitrine online e gostaria de saber mais sobre os produtos.")}`}
              target="_blank" rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-white"
            >
              <MessageCircle className="h-3 w-3" /> WhatsApp
            </a>
          )}
          {normalizedInstagram && (
            <a href={normalizedInstagram} target="_blank" rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-fuchsia-500 to-amber-400 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-white"
            >
              <Instagram className="h-3 w-3" /> Instagram
            </a>
          )}
          {website && (
            <a href={website} target="_blank" rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-900 border border-zinc-200"
            >
              <Globe className="h-3 w-3" /> Site
            </a>
          )}
          {mapsUrl && (
            <a href={mapsUrl} target="_blank" rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-700"
            >
              <MapPin className="h-3 w-3" /> Ver no mapa
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
