import { MessageCircle, Instagram, Facebook, Twitter, Music2, Globe, Mail, MapPin } from "lucide-react";

interface FooterProps {
  storeName: string;
  whatsapp?: string | null;
  instagram?: string | null;
  facebook?: string | null;
  twitter?: string | null;
  tiktok?: string | null;
  website?: string | null;
  storeDescription?: string | null;
  email?: string | null;
  addressLine?: string | null;
}

export function Footer({
  storeName, whatsapp, instagram, facebook, twitter, tiktok, website,
  storeDescription, email, addressLine,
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
      <div className="store-container">
        {/* Main footer content */}
        <div className="px-6 md:px-0 pt-10 md:pt-16 pb-8">
          <div className="md:flex md:justify-between md:items-start md:gap-12">
            {/* Store info */}
            <div className="flex flex-col items-center md:items-start mb-6 md:mb-0 md:max-w-sm">
              <h3 className="text-lg md:text-xl font-black uppercase tracking-tight text-center md:text-left">{storeName}</h3>
              {storeDescription && (
                <p className="text-xs md:text-sm text-zinc-400 mt-2 text-center md:text-left leading-relaxed">{storeDescription}</p>
              )}
              {/* Social icons */}
              {socials.length > 0 && (
                <div className="flex items-center gap-3 mt-4">
                  {socials.map((social) => {
                    const Icon = social.icon;
                    return (
                      <a
                        key={social.label}
                        href={social.href}
                        target="_blank"
                        rel="noreferrer"
                        className="h-10 w-10 md:h-11 md:w-11 rounded-full bg-zinc-800 hover:bg-zinc-700 flex items-center justify-center transition-colors active:scale-95"
                        title={social.label}
                        aria-label={social.label}
                      >
                        <Icon className="h-4 w-4 md:h-5 md:w-5 text-zinc-400" />
                      </a>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Contact info — desktop only */}
            <div className="hidden md:flex md:flex-col md:gap-3 md:text-sm">
              <h4 className="text-xs font-bold uppercase tracking-widest text-zinc-500 mb-1">Contato</h4>
              {email && (
                <a href={`mailto:${email}`} className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors">
                  <Mail className="h-4 w-4" />
                  <span>{email}</span>
                </a>
              )}
              {whatsapp && (
                <a href={`https://wa.me/${whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors">
                  <MessageCircle className="h-4 w-4" />
                  <span>{whatsapp}</span>
                </a>
              )}
              {addressLine && (
                <div className="flex items-start gap-2 text-zinc-400">
                  <MapPin className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{addressLine}</span>
                </div>
              )}
            </div>

            {/* Quick links — desktop only */}
            <div className="hidden md:flex md:flex-col md:gap-2 md:text-sm">
              <h4 className="text-xs font-bold uppercase tracking-widest text-zinc-500 mb-1">Links</h4>
              <a href="#" className="text-zinc-400 hover:text-white transition-colors">Política de Privacidade</a>
              <a href="#" className="text-zinc-400 hover:text-white transition-colors">Termos de Uso</a>
              <a href="#" className="text-zinc-400 hover:text-white transition-colors">Trocas e Devoluções</a>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-zinc-800/60">
        <div className="store-container px-6 md:px-0 py-3 md:py-4 flex items-center justify-center md:justify-between gap-1.5">
          <span className="text-[9px] md:text-[10px] text-zinc-600">&copy; {new Date().getFullYear()} {storeName}</span>
          <span className="text-[9px] md:text-[10px] font-black text-zinc-700 tracking-wider uppercase">Vortek</span>
        </div>
      </div>
    </footer>
  );
}
