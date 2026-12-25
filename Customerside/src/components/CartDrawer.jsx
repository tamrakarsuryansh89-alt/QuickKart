import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../context/Store';
import { Ico, ProductArt } from './Art';
import { rupee } from './Common';
import { useCartLines } from '../pages/Shop';

export default function CartDrawer() {
  const { drawer, setDrawer, setQty, removeFromCart } = useStore();
  const { lines, subtotal } = useCartLines();
  const nav = useNavigate();
  useEffect(() => {
    if (!drawer) return;
    const k = (e) => e.key === 'Escape' && setDrawer(false);
    window.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [drawer, setDrawer]);
  const go = (to) => { setDrawer(false); nav(to); };
  return (
    <>
      <div className={`scrim ${drawer ? 'show' : ''}`} onClick={() => setDrawer(false)} />
      <aside className={`drawer ${drawer ? 'open' : ''}`} aria-hidden={!drawer} aria-label="Shopping cart">
        <header><h3>Your cart</h3><button onClick={() => setDrawer(false)} aria-label="Close cart">{Ico.close(18)}</button></header>
        {!lines.length ? (
          <div className="empty"><div className="big-icon">{Ico.emptyCart()}</div><p>Your cart is empty</p><button className="btn" onClick={() => go('/products')}>Start shopping</button></div>
        ) : (
          <>
            <div className="drawer-lines">
              {lines.map(({ p, qty }) => (
                <div key={p.id} className="dline">
                  <div className="dimg"><ProductArt kind={p.kind} color={p.color} photo={p.photo} /></div>
                  <div>
                    <Link to={`/product/${p.id}`} onClick={() => setDrawer(false)}>{p.name}</Link>
                    <div className="pprice"><b>{rupee(p.price)}</b></div>
                    <div className="qty sm"><button onClick={() => setQty(p.id, qty - 1)} aria-label="Decrease">−</button><span>{qty}</span><button onClick={() => setQty(p.id, qty + 1)} aria-label="Increase">+</button></div>
                  </div>
                  <button className="link-btn" onClick={() => removeFromCart(p.id)}>Remove</button>
                </div>
              ))}
            </div>
            <footer>
              <div className="dtotal"><span>Subtotal</span><b>{rupee(subtotal)}</b></div>
              <p className="hint">{subtotal >= 199 ? <span className="ok">{Ico.savings()} You get free delivery</span> : `Add ${rupee(199 - subtotal)} more for free delivery`}</p>
              <button className="btn big full" onClick={() => go('/checkout')}>Checkout</button>
              <button className="btn big full ghost" onClick={() => go('/cart')}>View full cart</button>
            </footer>
          </>
        )}
      </aside>
    </>
  );
}
