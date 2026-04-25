import { useState, useEffect } from "react";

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
          <span className="text-[8px] md:text-[10px] font-bold uppercase tracking-[0.15em] md:tracking-[0.2em] whitespace-nowrap">
            {msg}
          </span>
        </div>
      ))}
    </div>
  );
}
