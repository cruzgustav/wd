import { useCart } from "../store/useCart";
import type { CartItem } from "../store/useCart";
import ShoppingCart from "lucide-react/dist/esm/icons/shopping-cart";

interface AddToCartButtonProps {
  item: Omit<CartItem, "quantity">;
  quantity?: number;
  className?: string;
  iconOnly?: boolean;
  onAdded?: () => void;
  accentColor?: string;
  variant?: "filled" | "outlined";
}

export function AddToCartButton({ item, quantity = 1, className, iconOnly = false, onAdded, accentColor, variant = "filled" }: AddToCartButtonProps) {
  const addItem = useCart((state) => state.addItem);
  const handleAdd = () => { addItem({ ...item, quantity }); if (onAdded) onAdded(); };
  const color = accentColor || "var(--primary, #000)";

  if (iconOnly) {
    return (
      <button onClick={handleAdd} className={`flex items-center justify-center gap-2 rounded-lg bg-white text-black border border-black px-3 py-3 transition-opacity hover:opacity-90 active:scale-95 ${className ?? ""}`}>
        <ShoppingCart className="h-5 w-5" />
      </button>
    );
  }

  if (variant === "outlined") {
    return (
      <button onClick={handleAdd}
        className={`flex items-center justify-center gap-2 rounded-lg px-6 py-3 font-semibold border-2 transition-all hover:opacity-90 active:scale-95 bg-transparent ${className ?? ""}`}
        style={{ borderColor: color, color }}>
        <ShoppingCart className="h-5 w-5" />
        Adicionar ao Carrinho
      </button>
    );
  }

  return (
    <button onClick={handleAdd}
      className={`flex items-center justify-center gap-2 rounded-lg px-6 py-3 font-semibold text-white transition-opacity hover:opacity-90 active:scale-95 ${className ?? ""}`}
      style={{ backgroundColor: color }}>
      <ShoppingCart className="h-5 w-5" />
      Adicionar ao Carrinho
    </button>
  );
}
