"use client";

import React, {
  Suspense,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { MotionConfig } from "framer-motion";
import { ConfigProvider, theme as antdTheme } from "antd";
import { Toaster, toast } from "sonner";
import { ShopChatWidget } from "./ShopChatWidget";
import { NavigationProgress } from "./NavigationProgress";
import { VisitTracker } from "./VisitTracker";
import { AuthModal, type AuthModalMode } from "./AuthModal";
import { CompareFloatingDock } from "./CompareFloatingDock";
import { DEFAULT_BRAND } from "@/lib/brand-defaults";

export interface StoreBrandContext {
  storeName: string;
  shortArea: string;
  address: string;
  phone: string;
}

export interface CartUpgradeItem {
  id: string;
  label: string;
  price: number;
}

export interface CartItem {
  laptopId: string;
  title: string;
  slug: string;
  price: number;
  placeholderColor: string;
  coverImageUrl: string | null;
  quantity: number;
  selectedUpgrades?: CartUpgradeItem[];
  unitExtraPrice?: number;
}

export interface CustomerUserSummary {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  defaultAddress: string;
}

export interface CompareDockItem {
  id: string;
  slug: string;
  title: string;
  price: number;
}

interface StoreContextValue {
  cart: CartItem[];
  totalItems: number;
  totalAmount: number;
  isCheckoutOpen: boolean;
  openCheckout: () => void;
  closeCheckout: () => void;
  addToCart: (item: Omit<CartItem, "quantity">, openDrawer?: boolean) => void;
  buyNow: (item: Omit<CartItem, "quantity">) => void;
  updateQuantity: (laptopId: string, delta: number) => void;
  removeFromCart: (laptopId: string) => void;
  clearCart: () => void;
  wishlistIds: string[];
  toggleWishlist: (laptopId: string, title?: string) => void;
  clearWishlist: () => void;
  compareItems: CompareDockItem[];
  toggleCompare: (item: CompareDockItem) => void;
  removeCompare: (slug: string) => void;
  clearCompare: () => void;
  theme: "dark" | "light";
  toggleTheme: () => void;
  user: CustomerUserSummary | null;
  authLoading: boolean;
  cartSyncing: boolean;
  refreshUser: () => Promise<void>;
  brand: StoreBrandContext;
  openAuthModal: (mode?: AuthModalMode) => void;
  closeAuthModal: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);
const GUEST_CART_STORAGE_KEY = "tb_laptop_guest_cart_v1";
const LEGACY_CART_STORAGE_KEY = "tb_laptop_cart_v1";
const THEME_STORAGE_KEY = "tb_laptop_theme_v1";
const WISHLIST_STORAGE_KEY = "tb_laptop_wishlist_v1";
const COMPARE_STORAGE_KEY = "tb_laptop_compare_v1";

function readGuestCart(): CartItem[] {
  try {
    const raw =
      localStorage.getItem(GUEST_CART_STORAGE_KEY) ||
      localStorage.getItem(LEGACY_CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeGuestCart(items: CartItem[]) {
  try {
    localStorage.setItem(GUEST_CART_STORAGE_KEY, JSON.stringify(items));
    localStorage.removeItem(LEGACY_CART_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

function clearGuestCartStorage() {
  try {
    localStorage.removeItem(GUEST_CART_STORAGE_KEY);
    localStorage.removeItem(LEGACY_CART_STORAGE_KEY);
  } catch {
    // ignore
  }
}

const DEFAULT_BRAND_CONTEXT: StoreBrandContext = {
  storeName: DEFAULT_BRAND.storeName,
  shortArea: DEFAULT_BRAND.shortArea,
  address: DEFAULT_BRAND.address,
  phone: DEFAULT_BRAND.phone,
};

export function StoreProvider({
  children,
  brand = DEFAULT_BRAND_CONTEXT,
}: {
  children: React.ReactNode;
  brand?: StoreBrandContext;
}) {
  const router = useRouter();
  const [cart, setCart] = useState<CartItem[]>([]);
  const isCheckoutOpen = false;
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [user, setUser] = useState<CustomerUserSummary | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [cartSyncing, setCartSyncing] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>("login");
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const wishlistIdsRef = useRef<string[]>([]);
  wishlistIdsRef.current = wishlistIds;
  const [compareItems, setCompareItems] = useState<CompareDockItem[]>([]);
  const prevUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    try {
      const wRaw = localStorage.getItem(WISHLIST_STORAGE_KEY);
      if (wRaw) {
        const w = JSON.parse(wRaw);
        if (Array.isArray(w)) setWishlistIds(w.filter((x) => typeof x === "string"));
      }
      const cRaw = localStorage.getItem(COMPARE_STORAGE_KEY);
      if (cRaw) {
        const c = JSON.parse(cRaw);
        if (Array.isArray(c)) setCompareItems(c.slice(0, 3));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleWishlist = useCallback((laptopId: string, title?: string) => {
    const prev = wishlistIdsRef.current;
    const exists = prev.includes(laptopId);
    const next = exists ? prev.filter((id) => id !== laptopId) : [...prev, laptopId];
    wishlistIdsRef.current = next;
    setWishlistIds(next);

    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    if (prevUserIdRef.current) {
      fetch("/api/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: next }),
      }).catch(() => undefined);
    }
    toast.success(
      exists
        ? `Đã bỏ khỏi danh sách yêu thích${title ? `: ${title}` : ""}`
        : `Đã lưu vào yêu thích${title ? `: ${title}` : ""}`
    );
  }, []);

  const clearWishlist = useCallback(() => {
    wishlistIdsRef.current = [];
    setWishlistIds([]);
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, "[]");
    } catch {
      // ignore
    }
    if (prevUserIdRef.current) {
      fetch("/api/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: [] }),
      }).catch(() => undefined);
    }
    toast.success("Đã xóa toàn bộ danh sách yêu thích");
  }, []);

  const toggleCompare = useCallback((item: CompareDockItem) => {
    setCompareItems((prev) => {
      const exists = prev.some((x) => x.slug === item.slug);
      if (exists) {
        const next = prev.filter((x) => x.slug !== item.slug);
        try {
          localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      }
      if (prev.length >= 3) {
        toast.info("Chỉ so sánh tối đa 3 máy cùng lúc.");
        return prev;
      }
      const next = [...prev, item];
      try {
        localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      toast.success(`Đã thêm vào so sánh (${next.length}/3)`);
      return next;
    });
  }, []);

  const removeCompare = useCallback((slug: string) => {
    setCompareItems((prev) => {
      const next = prev.filter((x) => x.slug !== slug);
      try {
        localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const clearCompare = useCallback(() => {
    setCompareItems([]);
    try {
      localStorage.removeItem(COMPARE_STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const openAuthModal = useCallback((mode: AuthModalMode = "login") => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  const syncCartFromServer = useCallback(async () => {
    setCartSyncing(true);
    try {
      const guestItems = readGuestCart();
      let res: Response;
      if (guestItems.length > 0) {
        res = await fetch("/api/cart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mergeItems: guestItems.map((i) => ({
              laptopId: i.laptopId,
              quantity: i.quantity,
            })),
          }),
        });
        if (res.ok) clearGuestCartStorage();
      } else {
        res = await fetch("/api/cart", { cache: "no-store" });
      }
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.items)) {
          setCart(data.items);
        }
      }
    } catch {
      // ignore transient network errors
    } finally {
      setCartSyncing(false);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      const data = await res.json();
      const nextUser: CustomerUserSummary | null = data.authenticated ? data.user : null;
      setUser(nextUser);

      if (nextUser) {
        prevUserIdRef.current = nextUser.id;
        await syncCartFromServer();
        try {
          const localRaw = localStorage.getItem(WISHLIST_STORAGE_KEY);
          const localIds: string[] = localRaw ? JSON.parse(localRaw) : [];
          const wRes = await fetch(
            `/api/wishlist?ids=${encodeURIComponent(Array.isArray(localIds) ? localIds.join(",") : "")}`,
            { cache: "no-store" }
          );
          if (wRes.ok) {
            const wData = await wRes.json();
            if (Array.isArray(wData.ids)) {
              setWishlistIds(wData.ids);
              localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wData.ids));
            }
          }
        } catch {
          // ignore
        }
      } else {
        if (prevUserIdRef.current !== null) {
          // User just logged out: wipe in-memory cart so it never leaks to guest or next account
          clearGuestCartStorage();
          setCart([]);
        } else {
          setCart(readGuestCart());
        }
        prevUserIdRef.current = null;
      }
    } catch {
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, [syncCartFromServer]);

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme === "light" || savedTheme === "dark") {
        setTheme(savedTheme);
        document.documentElement.setAttribute("data-theme", savedTheme);
      }
    } catch {
      // ignore storage errors
    }
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    // Only persist to guest localStorage when no customer account is logged in
    if (!authLoading && !user) {
      writeGuestCart(cart);
    }
  }, [cart, user, authLoading]);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // ignore
      }
      return next;
    });
  };

  const addToCart = (item: Omit<CartItem, "quantity">, openDrawer = false) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.laptopId === item.laptopId);
      if (existing) {
        return prev.map((i) =>
          i.laptopId === item.laptopId
            ? {
                ...i,
                quantity: openDrawer ? i.quantity : Math.min(i.quantity + 1, 10),
                selectedUpgrades: item.selectedUpgrades ?? i.selectedUpgrades,
                unitExtraPrice: item.unitExtraPrice ?? i.unitExtraPrice,
              }
            : i
        );
      }
      return [...prev, { ...item, quantity: 1 }];
    });
    if (openDrawer) {
      router.push("/thanh-toan");
    } else {
      toast.success("Đã thêm vào giỏ hàng", {
        description: item.title,
      });
    }

    if (user) {
      fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ laptopId: item.laptopId, quantity: 1 }),
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.items) {
            setCart((prev) =>
              data.items.map((srv: CartItem) => {
                const local = prev.find((p) => p.laptopId === srv.laptopId);
                return {
                  ...srv,
                  selectedUpgrades: local?.selectedUpgrades,
                  unitExtraPrice: local?.unitExtraPrice,
                };
              })
            );
          }
        })
        .catch(() => undefined);
    }
  };

  const buyNow = (item: Omit<CartItem, "quantity">) => {
    addToCart(item, true);
  };

  const updateQuantity = (laptopId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) =>
          i.laptopId === laptopId
            ? { ...i, quantity: Math.min(i.quantity + delta, 10) }
            : i
        )
        .filter((i) => i.quantity > 0)
    );

    if (user) {
      fetch(`/api/cart/${encodeURIComponent(laptopId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ delta }),
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.items) setCart(data.items);
        })
        .catch(() => undefined);
    }
  };

  const removeFromCart = (laptopId: string) => {
    setCart((prev) => prev.filter((i) => i.laptopId !== laptopId));

    if (user) {
      fetch(`/api/cart/${encodeURIComponent(laptopId)}`, {
        method: "DELETE",
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.items) setCart(data.items);
        })
        .catch(() => undefined);
    }
  };

  const clearCart = () => {
    setCart([]);
    if (user) {
      fetch("/api/cart", { method: "DELETE" }).catch(() => undefined);
    } else {
      clearGuestCartStorage();
    }
  };

  const totalItems = cart.reduce((sum, i) => sum + i.quantity, 0);
  const totalAmount = cart.reduce(
    (sum, i) => sum + (i.price + (i.unitExtraPrice || 0)) * i.quantity,
    0
  );

  return (
    <MotionConfig reducedMotion="user">
      <ConfigProvider
        theme={{
          algorithm:
            theme === "dark"
              ? antdTheme.darkAlgorithm
              : antdTheme.defaultAlgorithm,
          token: {
            colorPrimary: theme === "dark" ? "#f2b134" : "#b86e00",
            colorBgContainer: theme === "dark" ? "#12233b" : "#ffffff",
            colorBgElevated: theme === "dark" ? "#0e1c30" : "#ffffff",
            colorBorder: theme === "dark" ? "#1d3352" : "#b7c6e1",
            colorText: theme === "dark" ? "#eef3fb" : "#0f1b33",
            colorTextPlaceholder: theme === "dark" ? "#9cb0cb" : "#64748b",
            borderRadius: 10,
            fontFamily: "var(--font-inter), Inter, system-ui, sans-serif",
          },
        }}
      >
        <StoreContext.Provider
          value={{
            cart,
            totalItems,
            totalAmount,
            isCheckoutOpen,
            openCheckout: () => router.push("/thanh-toan"),
            closeCheckout: () => undefined,
            addToCart,
            buyNow,
            updateQuantity,
            removeFromCart,
            clearCart,
            wishlistIds,
            toggleWishlist,
            clearWishlist,
            compareItems,
            toggleCompare,
            removeCompare,
            clearCompare,
            theme,
            toggleTheme,
            user,
            authLoading,
            cartSyncing,
            refreshUser,
            brand,
            openAuthModal,
            closeAuthModal,
          }}
        >
          <Toaster
            theme={theme}
            position="top-right"
            offset={{ top: 64, right: 16 }}
            mobileOffset={{ top: 64, left: 12, right: 12 }}
            richColors
            closeButton
            toastOptions={{
              className: "font-sans",
            }}
          />
          <Suspense fallback={null}>
            <NavigationProgress />
          </Suspense>
          <VisitTracker />
          {children}
          <AuthModal
            open={authModalOpen}
            initialMode={authModalMode}
            onClose={closeAuthModal}
          />
          <CompareFloatingDock />
          <ShopChatWidget />
        </StoreContext.Provider>
      </ConfigProvider>
    </MotionConfig>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used inside StoreProvider");
  }
  return ctx;
}
