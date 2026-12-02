import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { PRODUCTS } from '../data/products';
import { stageOf } from '../data/tracking';

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

const PENDING_KEY = 'qk_pending';
const PENDING_TTL = 30 * 60 * 1000;

function usePersisted(key, initial) {
  const [v, setV] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      if (saved === null || saved === undefined) return initial;
      if (Array.isArray(initial) !== Array.isArray(saved)) return initial;
      if (Array.isArray(saved) && key === 'qk_cart' && !saved.every((i) => i && typeof i.id === 'number' && typeof i.qty === 'number')) return initial;
      if (initial === null && saved !== null && (typeof saved !== 'object' || Array.isArray(saved) || typeof saved.name !== 'string')) return initial;
      return saved;
    } catch { return initial; }
  });
  useEffect(() => { localStorage.setItem(key, JSON.stringify(v)); }, [key, v]);
  return [v, setV];
}

const guessType = (msg) => (/invalid|incorrect|please|couldn|can compare up to|not found|choose|enter|fill|already/i.test(msg) ? 'warn' : 'success');

export function readPending() {
  try {
    const p = JSON.parse(localStorage.getItem(PENDING_KEY));
    return p && Date.now() - p.t < PENDING_TTL ? p : null;
  } catch { return null; }
}

export function StoreProvider({ children }) {
  const [user, setUser] = usePersisted('qk_user', null);
  const [cart, setCart] = usePersisted('qk_cart', []);
  const [wish, setWish] = usePersisted('qk_wish', []);
  const [orders, setOrders] = usePersisted('qk_orders', []);
  const [compare, setCompare] = usePersisted('qk_compare', []);
  const [toasts, setToasts] = useState([]);
  const [bump, setBump] = useState(0);
  const [drawer, setDrawer] = useState(false);
  const [prompt, setPrompt] = useState(null);
  const nav = useNavigate();
  const loc = useLocation();

  const dismissToast = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const toast = useCallback((msg, type) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-3), { id, msg, type: type || guessType(msg) }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800);
  }, []);

  const needLogin = useCallback((opts) => {
    if (user) return false;
    setPrompt(opts || { title: 'Sign in to continue', text: 'It only takes a moment.' });
    return true;
  }, [user]);

  const closePrompt = useCallback(() => setPrompt(null), []);

  const goAuth = useCallback((path) => {
    if (prompt?.pending) localStorage.setItem(PENDING_KEY, JSON.stringify({ ...prompt.pending, t: Date.now() }));
    const from = loc.pathname + loc.search;
    setPrompt(null);
    nav(path, { state: { from } });
  }, [prompt, nav, loc.pathname, loc.search]);

  const mergeCart = (c, id, qty) => {
    const found = c.find((i) => i.id === id);
    return found ? c.map((i) => (i.id === id ? { ...i, qty: Math.min(10, i.qty + qty) } : i)) : [...c, { id, qty }];
  };

  const addToCart = useCallback((product, qty = 1) => {
    if (needLogin({ title: 'Sign in to add this to your cart', text: 'Your cart is saved to your account, so it will be here next time.', product, pending: { type: 'cart', id: product.id, qty } })) return;
    setCart((c) => mergeCart(c, product.id, qty));
    setBump((b) => b + 1);
    toast(`${product.name} added to cart`);
  }, [setCart, toast, needLogin]);

  const setQty = (id, qty) => setCart((c) => (qty <= 0 ? c.filter((i) => i.id !== id) : c.map((i) => (i.id === id ? { ...i, qty: Math.min(10, qty) } : i))));
  const removeFromCart = (id) => setCart((c) => c.filter((i) => i.id !== id));
  const clearCart = () => setCart([]);

  const toggleWish = (product) => {
    if (needLogin({ title: 'Sign in to save this to your wishlist', text: 'Keep the things you love in one place.', product, pending: { type: 'wish', id: product.id } })) return;
    const has = wish.includes(product.id);
    setWish((w) => (has ? w.filter((i) => i !== product.id) : [...w, product.id]));
    toast(has ? 'Removed from wishlist' : 'Saved to wishlist');
  };

  const toggleCompare = (product) => {
    if (compare.includes(product.id)) { setCompare((c) => c.filter((i) => i !== product.id)); return toast('Removed from compare'); }
    if (compare.length >= 3) return toast('You can compare up to 3 products');
    setCompare((c) => [...c, product.id]); toast('Added to compare');
  };

  const login = (u) => {
    setUser(u);
    let msg = `Welcome, ${u.name}!`;
    const pend = readPending();
    localStorage.removeItem(PENDING_KEY);
    const product = pend && PRODUCTS.find((x) => x.id === pend.id);
    if (product && pend.type === 'cart') {
      setCart((c) => mergeCart(c, product.id, pend.qty || 1));
      setBump((b) => b + 1);
      msg = `Welcome, ${u.name}! ${product.name} is in your cart`;
    } else if (product && pend.type === 'wish') {
      setWish((w) => (w.includes(product.id) ? w : [...w, product.id]));
      msg = `Welcome, ${u.name}! ${product.name} is saved to your wishlist`;
    }
    toast(msg, 'success');
  };
  const logout = () => { setUser(null); toast('Signed out', 'info'); };
  const placeOrder = (order) => { setOrders((o) => [order, ...o]); };
  const advanceOrder = (id) => setOrders((os) => os.map((o) => (o.id === id ? { ...o, demoStep: Math.min(4, stageOf(o) + 1) } : o)));

  const value = useMemo(
    () => ({ user, login, logout, cart, addToCart, setQty, removeFromCart, clearCart, wish, toggleWish, orders, placeOrder, toasts, toast, dismissToast, bump, drawer, setDrawer, setUser, compare, setCompare, toggleCompare, needLogin, prompt, closePrompt, goAuth, advanceOrder }),
    [user, cart, wish, orders, toasts, bump, drawer, compare, prompt, loc.pathname, loc.search]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
