import { create } from "zustand";

interface AdminState {
  token: string | null;
  user: any | null;
  store: any | null;
  isLoading: boolean;
  // Actions
  setAuth: (token: string, user: any) => void;
  setStore: (store: any) => void;
  logout: () => void;
  setLoading: (v: boolean) => void;
}

export const useAdminStore = create<AdminState>((set) => ({
  token: null,
  user: null,
  store: null,
  isLoading: true,

  setAuth: (token, user) => set({ token, user }),
  setStore: (store) => set({ store }),
  logout: () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("vitrine_admin_token");
      localStorage.removeItem("vitrine_admin_user");
    }
    set({ token: null, user: null, store: null });
  },
  setLoading: (v) => set({ isLoading: v }),
}));
