import { useEffect } from "react";
import { useCart } from "./useCart";
import { useFavorites } from "./useFavorites";

/**
 * Rehydrate Zustand persisted stores on idle.
 * Using skipHydration + manual rehydrate avoids blocking the main thread
 * during initial render / modal opening.
 */
export function useHydrateStores() {
  useEffect(() => {
    const hydrate = () => {
      useCart.persist.rehydrate();
      useFavorites.persist.rehydrate();
    };
    if ("requestIdleCallback" in window) {
      (window as any).requestIdleCallback(hydrate, { timeout: 1000 });
    } else {
      setTimeout(hydrate, 200);
    }
  }, []);
}
