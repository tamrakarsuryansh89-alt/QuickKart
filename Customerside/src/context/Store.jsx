
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { PRODUCTS } from '../data/products';
import { stageOf } from '../data/tracking';
import { apiRequest, getAccessToken, getApiItems, logoutSession, refreshSession, setAccessToken } from '../lib/api';

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

const PENDING_KEY = 'qk_pending';
const PENDING_TTL = 30 * 60 * 1000;

const BACKEND_CATEGORY_MAP = {
  Bundles: 'bundles',
  Writing: 'writing',
  Calculators: 'calculators',
  Geometry: 'geometry',
  'Exam Gear': 'exam-gear',
};

function usePersisted(key, initial) {
  const [v, setV] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      if (saved === null || saved === undefined) return initial;
      if (Array.isArray(initial) !== Array.isArray(saved)) return initial;

      if (
        Array.isArray(saved) &&
        key === 'qk_cart' &&
        !saved.every((i) =>
          i &&
          (typeof i.id === 'string' || typeof i.id === 'number') &&
          typeof i.qty === 'number'
        )
      ) return initial;

      if (
        initial === null &&
        saved !== null &&
        (typeof saved !== 'object' || Array.isArray(saved) || typeof saved.name !== 'string')
      ) return initial;

      return saved;
    } catch {
      return initial;
    }
  });

  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(v));
  }, [key, v]);

  return [v, setV];
}

const guessType = (msg) =>
  (/invalid|incorrect|please|couldn|can compare up to|not found|choose|enter|fill|already|out of stock/i.test(msg)
    ? 'warn'
    : 'success');

export function readPending() {
  try {
    const p = JSON.parse(localStorage.getItem(PENDING_KEY));
    return p && Date.now() - p.t < PENDING_TTL ? p : null;
  } catch {
    return null;
  }
}

function mapBackendProduct(item) {
  const match = PRODUCTS.find(
    (p) => p.name?.trim().toLowerCase() === item.name?.trim().toLowerCase()
  );

  const backendCategory = item.category || 'Other';

  return {
    ...(match || {}),
    id: item.id,
    name: item.name,
    desc: item.desc || match?.desc || '',
    price: Number(item.price ?? 0),
    mrp: match?.mrp && match.mrp > Number(item.price)
      ? match.mrp
      : Number(item.price ?? 0),
    category: BACKEND_CATEGORY_MAP[backendCategory] || backendCategory.toLowerCase().replace(/\s+/g, '-'),
    categoryLabel: backendCategory,
    backendCategory,
    icon: item.icon || match?.icon || 'Package',
    time: item.time || match?.time || '10 mins',
    stockQuantity: Number(item.stockQuantity ?? 0),
    lowStockThreshold: Number(item.lowStockThreshold ?? 5),
    rating: match?.rating ?? 4.5,
    reviews: match?.reviews ?? 0,
    kind: match?.kind || 'product',
    color: match?.color || 'blue',
    tags: match?.tags || [],
    photo: match?.photo || '',
    seller: match?.seller || 'QuickKart',
    discount: match?.discount || 0,
  };
}

function profileFromUser(value) {
  if (!value || typeof value !== 'object') return null;
  const { token, refreshToken, ...profile } = value;
  return profile.name ? profile : null;
}

export function StoreProvider({ children }) {
  const [user, setUser] = usePersisted('qk_user', null);
  const [cart, setCart] = usePersisted('qk_cart', []);
  const [wish, setWish] = usePersisted('qk_wish', []);
  const [orders, setOrders] = usePersisted('qk_orders', []);
  const [compare, setCompare] = usePersisted('qk_compare', []);
  const [products, setProducts] = useState(() => [...PRODUCTS]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [authReady, setAuthReady] = useState(false);

  const [toasts, setToasts] = useState([]);
  const [bump, setBump] = useState(0);
  const [drawer, setDrawer] = useState(false);
  const [prompt, setPrompt] = useState(null);

  const nav = useNavigate();
  const loc = useLocation();

  const refreshProducts = useCallback(async () => {
    try {
      setProductsLoading(true);

      const response = await apiRequest('/products');
      const backendProducts = getApiItems(response).map(mapBackendProduct);

      const backendNames = new Set(
  backendProducts.map(p => p.name?.trim().toLowerCase())
);

const staticOnlyProducts = PRODUCTS.filter(
  p => !backendNames.has(p.name?.trim().toLowerCase())
);

setProducts([...backendProducts, ...staticOnlyProducts]);
     
    } catch (error) {
      console.error('Could not load products:', error);
      setProducts([...PRODUCTS]);
    } finally {
      setProductsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProducts();
  }, [refreshProducts]);

  useEffect(() => {
    let cancelled = false;

    const restore = async () => {
      if (user?.token) {
        setUser(profileFromUser(user));
      }

      try {
        const data = await refreshSession();
        if (cancelled) return;
        setAccessToken(data.token);
        setUser({
          id: data.id,
          name: data.name,
          email: data.email,
          role: data.role,
        });
      } catch {
        if (cancelled) return;
        setAccessToken(null);
        localStorage.removeItem('qk_refresh');
        setUser(null);
      } finally {
        if (!cancelled) setAuthReady(true);
      }
    };

    restore();

    return () => {
      cancelled = true;
    };
    // Boot once: restore from refresh token, not on every user change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dismissToast = useCallback(
    (id) => setToasts((t) => t.filter((x) => x.id !== id)),
    []
  );

  const toast = useCallback((msg, type) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-3), { id, msg, type: type || guessType(msg) }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800);
  }, []);

  // Fetch the logged-in user's real orders from the backend.
  const refreshOrders = useCallback(async () => {
    if (!user || !getAccessToken()) {
      if (!user) setOrders([]);
      return;
    }

    try {
      const response = await apiRequest('/orders');

      const backendOrders = getApiItems(response).map((order) => ({
        ...order,
        id: String(order.id || order._id),
        date: order.createdAt || order.date || new Date().toISOString(),
        total: Number(order.total ?? 0),

        items: (order.items || []).map((item) => ({
          ...item,
          id: String(item.productId || item.id),
          qty: Number(item.quantity ?? item.qty ?? 1),
          price: Number(item.price ?? 0),
          subtotal: Number(item.subtotal ?? 0),
        })),

        ship: {
          name: order.customer || '',
          address: order.address || '',
          pin: order.pincode || '',
        },

        pay: String(order.paymentMethod || '').toLowerCase(),
        paymentStatus: order.paymentStatus ?? null,
        paymentMethod: order.paymentMethod || '',
        backendStatus: order.status || 'PLACED',
        isBackendOrder: true,
      }));

      setOrders(backendOrders);
    } catch (error) {
      console.error('Could not load orders:', error);
      toast('Could not refresh your orders. Please try again.', 'warn');
    }
  }, [user, setOrders, toast]);

  // Refresh orders after login and when navigating to another page.
  useEffect(() => {
    refreshOrders();
  }, [refreshOrders, loc.pathname, loc.search]);

  const needLogin = useCallback((opts) => {
    if (user) return false;
    setPrompt(opts || { title: 'Sign in to continue', text: 'It only takes a moment.' });
    return true;
  }, [user]);

  const closePrompt = useCallback(() => setPrompt(null), []);

  const goAuth = useCallback((path) => {
    if (prompt?.pending) {
      localStorage.setItem(
        PENDING_KEY,
        JSON.stringify({ ...prompt.pending, t: Date.now() })
      );
    }

    const from = loc.pathname + loc.search;
    setPrompt(null);
    nav(path, { state: { from } });
  }, [prompt, nav, loc.pathname, loc.search]);

  const mergeCart = (c, id, qty) => {
    const found = c.find((i) => String(i.id) === String(id));

    return found
      ? c.map((i) =>
          String(i.id) === String(id)
            ? { ...i, qty: Math.min(10, i.qty + qty) }
            : i
        )
      : [...c, { id, qty }];
  };

  const addToCart = useCallback((product, qty = 1) => {
    if (needLogin({
      title: 'Sign in to add this to your cart',
      text: 'Your cart is saved to your account, so it will be here next time.',
      product,
      pending: { type: 'cart', id: product.id, qty },
    })) return;

    // Enforce stock validation only when inventory is available.
    if (
      product.stockQuantity !== undefined &&
      product.stockQuantity !== null &&
      Number(product.stockQuantity) <= 0
    ) {
      toast('This product is currently out of stock', 'warn');
      return;
    }

    setCart((c) => mergeCart(c, product.id, qty));
    setBump((b) => b + 1);
    toast(`${product.name} added to cart`);
  }, [setCart, toast, needLogin]);

  const setQty = (id, qty) => {
    const product = products.find((p) => String(p.id) === String(id));

    if (
      qty > 0 &&
      product?.stockQuantity !== undefined &&
      product?.stockQuantity !== null &&
      qty > Number(product.stockQuantity)
    ) {
      toast(`Only ${product.stockQuantity} units available`, 'warn');
      return;
    }

    setCart((c) =>
      qty <= 0
        ? c.filter((i) => String(i.id) !== String(id))
        : c.map((i) =>
            String(i.id) === String(id)
              ? { ...i, qty: Math.min(10, qty) }
              : i
          )
    );
  };

  const removeFromCart = (id) =>
    setCart((c) => c.filter((i) => String(i.id) !== String(id)));

  const clearCart = () => setCart([]);

  const toggleWish = (product) => {
    if (needLogin({
      title: 'Sign in to save this to your wishlist',
      text: 'Keep the things you love in one place.',
      product,
      pending: { type: 'wish', id: product.id },
    })) return;

    const has = wish.some((id) => String(id) === String(product.id));

    setWish((w) =>
      has
        ? w.filter((id) => String(id) !== String(product.id))
        : [...w, product.id]
    );

    toast(has ? 'Removed from wishlist' : 'Saved to wishlist');
  };

  const toggleCompare = (product) => {
    const has = compare.some((id) => String(id) === String(product.id));

    if (has) {
      setCompare((c) => c.filter((id) => String(id) !== String(product.id)));
      return toast('Removed from compare');
    }

    if (compare.length >= 3) {
      return toast('You can compare up to 3 products');
    }

    setCompare((c) => [...c, product.id]);
    toast('Added to compare');
  };

  const login = (u) => {
    const profile = profileFromUser(u) || u;
    setUser(profile);

    let msg = `Welcome, ${profile.name}!`;
    const pend = readPending();

    localStorage.removeItem(PENDING_KEY);

    const product = pend && products.find(
      (x) => String(x.id) === String(pend.id)
    );

    if (product && pend.type === 'cart') {
      setCart((c) => mergeCart(c, product.id, pend.qty || 1));
      setBump((b) => b + 1);
      msg = `Welcome, ${profile.name}! ${product.name} is in your cart`;
    } else if (product && pend.type === 'wish') {
      setWish((w) =>
        w.some((id) => String(id) === String(product.id))
          ? w
          : [...w, product.id]
      );
      msg = `Welcome, ${profile.name}! ${product.name} is saved to your wishlist`;
    }

    toast(msg, 'success');
  };

  const logout = () => {
    logoutSession().finally(() => {
      setUser(null);
      toast('Signed out', 'info');
    });
  };

  const placeOrder = (order) => {
    setOrders((o) => [order, ...o]);
  };

  const advanceOrder = (id) =>
    setOrders((os) =>
      os.map((o) =>
        o.id === id && !o.isBackendOrder
          ? { ...o, demoStep: Math.min(4, stageOf(o) + 1) }
          : o
      )
    );

  const value = useMemo(
    () => ({
      user,
      authReady,
      login,
      logout,
      cart,
      addToCart,
      setQty,
      removeFromCart,
      clearCart,
      wish,
      toggleWish,
      orders,
      placeOrder,
      toasts,
      toast,
      dismissToast,
      bump,
      drawer,
      setDrawer,
      setUser,
      compare,
      setCompare,
      toggleCompare,
      needLogin,
      prompt,
      closePrompt,
      goAuth,
      advanceOrder,
      products,
      productsLoading,
      refreshProducts,
      refreshOrders,
    }),
    [
      user, authReady, cart, wish, orders, toasts, bump, drawer, compare, prompt,
      products, productsLoading, refreshProducts, refreshOrders, needLogin,
      loc.pathname, loc.search,
    ]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
