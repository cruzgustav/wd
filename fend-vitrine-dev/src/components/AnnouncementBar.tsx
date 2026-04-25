import { useState, useEffect } from "react";
import Shield from "lucide-react/dist/esm/icons/shield";

interface AnnouncementBarProps {
  freeShippingMin?: number | null;
}

export function AnnouncementBar({ freeShippingMin }: AnnouncementBarProps) {
  const MESSAGES = [
    ...(freeShippingMin ? [`FRETE GRÁTIS EM COMPRAS ACIMA DE R$ ${freeShippingMin}`] : ["FRETE GRÁTIS PARA TODO BRASIL"]),
    "PARCELE EM ATÉ 12X SEM JUROS",
    "COMPRA 100% SEGURA E GARANTIDA",
  ];

  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % MESSAGES.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [MESSAGES.length]);

  return (
    <div className="bg-[var(--primary,#000)] text-white h-10 overflow-hidden relative flex items-center justify-center">
      {MESSAGES.map((msg, i) => (
        <div
          key={i}
          className={`absolute inset-0 flex items-center justify-center transition-all duration-700 ease-in-out ${
            i === index ? "translate-y-0 opacity-100" : "translate-y-full opacity-0"
          }`}
        >
          <Shield className="h-3 w-3 md:h-3.5 md:w-3.5 mr-1.5 opacity-70 shrink-0" />
          <span className="text-[9px] md:text-[10px] md:tracking-[0.2em] font-bold uppercase tracking-[0.15em] whitespace-nowrap">
            {msg}
          </span>
        </div>
      ))}
    </div>
  );
}
