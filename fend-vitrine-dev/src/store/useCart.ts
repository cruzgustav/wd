import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CartItem {
  id: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
  variant?: Record<string, string>;
}

interface CartStore {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  removeItem: (id: string, variant?: Record<string, string>) => void;
  updateQuantity: (id: string, quantity: number, variant?: Record<string, string>) => void;
  clearCart: () => void;
  getTotal: () => number;
  getItemCount: () => number;
}

export const useCart = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      addItem: (newItem) => {
        const items = get().items;
        const existingItem = items.find(
          (item) =>
            item.id === newItem.id &&
            JSON.stringify(item.variant) === JSON.stringify(newItem.variant)
        );

        if (existingItem) {
          set({
            items: items.map((item) =>
              item.id === newItem.id &&
              JSON.stringify(item.variant) === JSON.stringify(newItem.variant)
                ? { ...item, quantity: item.quantity + newItem.quantity }
                : item
            ),
          });
        } else {
          set({ items: [...items, newItem] });
        }
      },
      removeItem: (id, variant) => {
        set({
          items: get().items.filter(
            (item) =>
              !(item.id === id && JSON.stringify(item.variant) === JSON.stringify(variant))
          ),
        });
      },
      updateQuantity: (id, quantity, variant) => {
        set({
          items: get().items.map((item) =>
            item.id === id && JSON.stringify(item.variant) === JSON.stringify(variant)
              ? { ...item, quantity }
              : item
          ),
        });
      },
      clearCart: () => set({ items: [] }),
      getTotal: () => {
        return get().items.reduce((total, item) => total + item.price * item.quantity, 0);
      },
      getItemCount: () => {
        return get().items.reduce((count, item) => count + item.quantity, 0);
      },
    }),
    {
      name: "cart-storage",
      skipHydration: true,
    }
  )
);
