"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import type { CartItemLocal, Product } from "@/types/database";

const CART_KEY = "vk_for_men_cart_v1";
const WISHLIST_KEY = "vk_for_men_wishlist_v1";
const RECENT_VIEWS_KEY = "vk_for_men_recent_views_v1";
const RECENT_SEARCHES_KEY = "vk_for_men_recent_searches_v1";

const EMPTY_CART: CartItemLocal[] = [];
const EMPTY_STRINGS: string[] = [];

const listeners = new Set<() => void>();

function makeCachedReader<T>(key: string, emptyVal: T) {
  let lastRaw: string | null = null;
  let lastParsed: T = emptyVal;
  return {
    get: (): T => {
      try {
        const raw = localStorage.getItem(key);
        if (raw === lastRaw) return lastParsed;
        lastRaw = raw;
        if (!raw) {
          lastParsed = emptyVal;
          return lastParsed;
        }
        const parsed = JSON.parse(raw);
        lastParsed = Array.isArray(parsed) ? (parsed as T) : emptyVal;
        return lastParsed;
      } catch {
        return emptyVal;
      }
    },
    set: (next: T) => {
      try {
        const serialized = JSON.stringify(next);
        lastRaw = serialized;
        lastParsed = next;
        localStorage.setItem(key, serialized);
      } catch {
        // Ignore storage errors
      }
      listeners.forEach((l) => l());
    },
  };
}

const cartStore = makeCachedReader<CartItemLocal[]>(CART_KEY, EMPTY_CART);
const wishlistStore = makeCachedReader<string[]>(WISHLIST_KEY, EMPTY_STRINGS);
const recentViewsStore = makeCachedReader<string[]>(RECENT_VIEWS_KEY, EMPTY_STRINGS);
const recentSearchStore = makeCachedReader<string[]>(RECENT_SEARCHES_KEY, EMPTY_STRINGS);

function noopSubscribe() {
  return () => {};
}

function subscribeStore(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (
      e.key === CART_KEY ||
      e.key === WISHLIST_KEY ||
      e.key === RECENT_VIEWS_KEY ||
      e.key === RECENT_SEARCHES_KEY
    ) {
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

const getServerEmptyCart = () => EMPTY_CART;
const getServerEmptyStrings = () => EMPTY_STRINGS;

interface StoreContextValue {
  cart: CartItemLocal[];
  wishlistIds: string[];
  recentlyViewedIds: string[];
  recentSearches: string[];
  isCartOpen: boolean;
  isWishlistOpen: boolean;
  isSearchOpen: boolean;
  quickViewProduct: Product | null;
  cartCount: number;
  cartSubtotal: number;
  openCart: () => void;
  closeCart: () => void;
  openWishlist: () => void;
  closeWishlist: () => void;
  openSearch: () => void;
  closeSearch: () => void;
  openQuickView: (product: Product) => void;
  closeQuickView: () => void;
  addToCart: (item: CartItemLocal, openDrawer?: boolean) => void;
  updateCartQuantity: (variantId: string, quantity: number) => void;
  updateCartVariant: (oldVariantId: string, nextVariant: CartItemLocal) => void;
  removeFromCart: (variantId: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
  trackProductView: (productId: string) => void;
  addRecentSearch: (term: string) => void;
  clearRecentSearches: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);
const neverWishlisted = () => false;

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const cart = useSyncExternalStore(subscribeStore, cartStore.get, getServerEmptyCart);
  const wishlistIds = useSyncExternalStore(
    subscribeStore,
    wishlistStore.get,
    getServerEmptyStrings
  );
  const recentlyViewedIds = useSyncExternalStore(
    subscribeStore,
    recentViewsStore.get,
    getServerEmptyStrings
  );
  const recentSearches = useSyncExternalStore(
    subscribeStore,
    recentSearchStore.get,
    getServerEmptyStrings
  );

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  const addToCart = useCallback((item: CartItemLocal, openDrawer = true) => {
    const prev = cartStore.get();
    const existing = prev.find((c) => c.variantId === item.variantId);
    const next = existing
      ? prev.map((c) =>
          c.variantId === item.variantId
            ? { ...c, quantity: Math.min(c.maxStock, c.quantity + item.quantity) }
            : c
        )
      : [...prev, item];
    cartStore.set(next);
    if (openDrawer) {
      setIsWishlistOpen(false);
      setIsCartOpen(true);
    }
  }, []);

  const updateCartQuantity = useCallback((variantId: string, quantity: number) => {
    const prev = cartStore.get();
    const next =
      quantity <= 0
        ? prev.filter((c) => c.variantId !== variantId)
        : prev.map((c) =>
            c.variantId === variantId
              ? { ...c, quantity: Math.min(c.maxStock, Math.max(1, quantity)) }
              : c
          );
    cartStore.set(next);
  }, []);

  const updateCartVariant = useCallback(
    (oldVariantId: string, nextVariant: CartItemLocal) => {
      const prev = cartStore.get();
      if (oldVariantId === nextVariant.variantId) return;
      const oldItem = prev.find((c) => c.variantId === oldVariantId);
      if (!oldItem) return;
      const duplicateTarget = prev.find(
        (c) => c.variantId === nextVariant.variantId
      );
      if (duplicateTarget) {
        const merged = prev
          .filter((c) => c.variantId !== oldVariantId)
          .map((c) =>
            c.variantId === nextVariant.variantId
              ? {
                  ...c,
                  quantity: Math.min(c.maxStock, c.quantity + oldItem.quantity),
                }
              : c
          );
        cartStore.set(merged);
      } else {
        const replaced = prev.map((c) =>
          c.variantId === oldVariantId
            ? {
                ...nextVariant,
                quantity: Math.min(nextVariant.maxStock, oldItem.quantity),
              }
            : c
        );
        cartStore.set(replaced);
      }
    },
    []
  );

  const removeFromCart = useCallback((variantId: string) => {
    cartStore.set(cartStore.get().filter((c) => c.variantId !== variantId));
  }, []);

  const clearCart = useCallback(() => {
    cartStore.set([]);
  }, []);

  const toggleWishlist = useCallback((productId: string) => {
    const prev = wishlistStore.get();
    const next = prev.includes(productId)
      ? prev.filter((id) => id !== productId)
      : [...prev, productId];
    wishlistStore.set(next);
  }, []);

  const isWishlisted = useCallback(
    (productId: string) => wishlistIds.includes(productId),
    [wishlistIds]
  );

  const trackProductView = useCallback((productId: string) => {
    const prev = recentViewsStore.get();
    if (prev[0] === productId) return;
    const next = [productId, ...prev.filter((id) => id !== productId)].slice(0, 8);
    recentViewsStore.set(next);
  }, []);

  const addRecentSearch = useCallback((term: string) => {
    const cleaned = term.trim();
    if (cleaned.length < 2) return;
    const prev = recentSearchStore.get();
    const next = [
      cleaned,
      ...prev.filter((t) => t.toLowerCase() !== cleaned.toLowerCase()),
    ].slice(0, 6);
    recentSearchStore.set(next);
  }, []);

  const clearRecentSearches = useCallback(() => {
    recentSearchStore.set([]);
  }, []);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [cart]
  );

  const value = useMemo(
    () => ({
      cart,
      wishlistIds,
      recentlyViewedIds,
      recentSearches,
      isCartOpen,
      isWishlistOpen,
      isSearchOpen,
      quickViewProduct,
      cartCount,
      cartSubtotal,
      openCart: () => setIsCartOpen(true),
      closeCart: () => setIsCartOpen(false),
      openWishlist: () => setIsWishlistOpen(true),
      closeWishlist: () => setIsWishlistOpen(false),
      openSearch: () => setIsSearchOpen(true),
      closeSearch: () => setIsSearchOpen(false),
      openQuickView: (p: Product) => setQuickViewProduct(p),
      closeQuickView: () => setQuickViewProduct(null),
      addToCart,
      updateCartQuantity,
      updateCartVariant,
      removeFromCart,
      clearCart,
      toggleWishlist,
      isWishlisted,
      trackProductView,
      addRecentSearch,
      clearRecentSearches,
    }),
    [
      cart,
      wishlistIds,
      recentlyViewedIds,
      recentSearches,
      isCartOpen,
      isWishlistOpen,
      isSearchOpen,
      quickViewProduct,
      cartCount,
      cartSubtotal,
      addToCart,
      updateCartQuantity,
      updateCartVariant,
      removeFromCart,
      clearCart,
      toggleWishlist,
      isWishlisted,
      trackProductView,
      addRecentSearch,
      clearRecentSearches,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");

  const isHydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );

  return useMemo(() => {
    if (isHydrated) return ctx;
    return {
      ...ctx,
      cart: EMPTY_CART,
      wishlistIds: EMPTY_STRINGS,
      recentlyViewedIds: EMPTY_STRINGS,
      recentSearches: EMPTY_STRINGS,
      cartCount: 0,
      cartSubtotal: 0,
      isWishlisted: neverWishlisted,
    };
  }, [ctx, isHydrated]);
}
