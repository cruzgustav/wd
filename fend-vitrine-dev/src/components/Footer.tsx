import MessageCircle from "lucide-react/dist/esm/icons/message-circle";
import Instagram from "lucide-react/dist/esm/icons/instagram";
import Facebook from "lucide-react/dist/esm/icons/facebook";
import Twitter from "lucide-react/dist/esm/icons/twitter";
import Music2 from "lucide-react/dist/esm/icons/music-2";
import Globe from "lucide-react/dist/esm/icons/globe";
import Mail from "lucide-react/dist/esm/icons/mail";
import MapPin from "lucide-react/dist/esm/icons/map-pin";
import Phone from "lucide-react/dist/esm/icons/phone";

interface FooterProps {
  storeName: string;
  logoUrl?: string | null;
  storeDescription?: string | null;
  whatsapp?: string | null;
  instagram?: string | null;
  facebook?: string | null;
  twitter?: string | null;
  tiktok?: string | null;
  website?: string | null;
  email?: string | null;
  addressLine?: string | null;
}

export function Footer({
  storeName, logoUrl, storeDescription, whatsapp, instagram, facebook, twitter, tiktok, website, email, addressLine,
}: FooterProps) {
  const normalizedInstagram = instagram ? (instagram.startsWith("http") ? instagram : `https://instagram.com/${instagram.replace("@", "")}`) : null;
  const normalizedFacebook = facebook ? (facebook.startsWith("http") ? facebook : `https://facebook.com/${facebook}`) : null;
  const normalizedTiktok = tiktok ? (tiktok.startsWith("http") ? tiktok : `https://tiktok.com/@${tiktok.replace("@", "")}`) : null;
  const normalizedTwitter = twitter ? (twitter.startsWith("http") ? twitter : `https://x.com/${twitter.replace("@", "")}`) : null;
  const normalizedWebsite = website && !website.startsWith("http") ? `https://${website}` : website;

  const socials = [
    whatsapp ? { href: `https://wa.me/${whatsapp.replace(/\D/g, "")}`, icon: MessageCircle, label: "WhatsApp" } : null,
    instagram ? { href: normalizedInstagram!, icon: Instagram, label: "Instagram" } : null,
    facebook ? { href: normalizedFacebook!, icon: Facebook, label: "Facebook" } : null,
    tiktok ? { href: normalizedTiktok!, icon: Music2, label: "TikTok" } : null,
    twitter ? { href: normalizedTwitter!, icon: Twitter, label: "X" } : null,
    normalizedWebsite ? { href: normalizedWebsite!, icon: Globe, label: "Site" } : null,
  ].filter(Boolean) as { href: string; icon: any; label: string }[];

  return (
    <footer className="bg-zinc-950 text-white">
      {/* Mobile layout — centered, minimal */}
      <div className="md:hidden px-6 pt-8 pb-6 flex flex-col items-center gap-4">
        {/* Logo + Nome da loja centralizado */}
        <div className="flex items-center gap-2.5">
          {logoUrl && (
            <img src={logoUrl} alt={storeName} className="h-8 w-8 rounded-full object-cover" />
          )}
          <h3 className="text-sm font-black uppercase tracking-tight text-center">{storeName}</h3>
        </div>
        {storeDescription && (
          <p className="text-[11px] text-zinc-500 text-center leading-relaxed max-w-[260px]">{storeDescription}</p>
        )}

        {/* Ícones de redes sociais */}
        {socials.length > 0 && (
          <div className="flex items-center justify-center gap-3">
            {socials.map((social) => {
              const Icon = social.icon;
              return (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noreferrer"
                  className="h-9 w-9 rounded-full bg-zinc-800 hover:bg-zinc-700 flex items-center justify-center transition-colors active:scale-95"
                  title={social.label}
                  aria-label={social.label}
                >
                  <Icon className="h-4 w-4 text-zinc-400" />
                </a>
              );
            })}
          </div>
        )}
      </div>

      {/* Desktop layout — 3-column with store-container */}
      <div className="hidden md:block">
        <div className="store-container py-12">
          <div className="grid grid-cols-3 gap-8">
            {/* Column 1: Store info */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2.5">
                {logoUrl && (
                  <img src={logoUrl} alt={storeName} className="h-8 w-8 rounded-full object-cover" />
                )}
                <h3 className="text-lg font-black uppercase tracking-tight">{storeName}</h3>
              </div>
              {storeDescription && (
                <p className="text-sm text-zinc-400 leading-relaxed max-w-xs">{storeDescription}</p>
              )}
              {/* Social icons — larger on desktop */}
              {socials.length > 0 && (
                <div className="flex items-center gap-3 mt-2">
                  {socials.map((social) => {
                    const Icon = social.icon;
                    return (
                      <a
                        key={social.label}
                        href={social.href}
                        target="_blank"
                        rel="noreferrer"
                        className="h-10 w-10 rounded-full bg-zinc-800 hover:bg-zinc-700 flex items-center justify-center transition-colors"
                        title={social.label}
                        aria-label={social.label}
                      >
                        <Icon className="h-5 w-5 text-zinc-400" />
                      </a>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Column 2: Contact */}
            <div className="flex flex-col gap-3">
              <h4 className="text-xs font-bold uppercase tracking-widest text-zinc-500">Contato</h4>
              {whatsapp && (
                <a href={`https://wa.me/${whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors">
                  <Phone className="h-4 w-4 shrink-0" />
                  <span>{whatsapp}</span>
                </a>
              )}
              {email && (
                <a href={`mailto:${email}`} className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors">
                  <Mail className="h-4 w-4 shrink-0" />
                  <span>{email}</span>
                </a>
              )}
              {addressLine && (
                <div className="flex items-start gap-2 text-sm text-zinc-400">
                  <MapPin className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{addressLine}</span>
                </div>
              )}
            </div>

            {/* Column 3: Links */}
            <div className="flex flex-col gap-3">
              <h4 className="text-xs font-bold uppercase tracking-widest text-zinc-500">Links</h4>
              {normalizedWebsite && (
                <a href={normalizedWebsite} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors">
                  <Globe className="h-4 w-4 shrink-0" />
                  <span>Site oficial</span>
                </a>
              )}
              {normalizedInstagram && (
                <a href={normalizedInstagram} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors">
                  <Instagram className="h-4 w-4 shrink-0" />
                  <span>Instagram</span>
                </a>
              )}
              {normalizedFacebook && (
                <a href={normalizedFacebook} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors">
                  <Facebook className="h-4 w-4 shrink-0" />
                  <span>Facebook</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-zinc-800/60 px-4 py-2.5 flex items-center justify-center gap-1.5">
        <span className="text-[9px] md:text-[10px] text-zinc-700">&copy;{new Date().getFullYear()}</span>
        <span className="text-[9px] md:text-[10px] font-black text-zinc-600 tracking-wider uppercase">{storeName}</span>
      </div>
    </footer>
  );
}
