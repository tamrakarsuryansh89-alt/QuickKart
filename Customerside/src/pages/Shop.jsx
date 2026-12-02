import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../context/Store';
import { PRODUCTS } from '../data/products';
import { COUPONS } from '../data/coupons';
import { STAGES, etaDate, stageOf } from '../data/tracking';
import { Ico, Icon, ProductArt, Stars } from '../components/Art';
import { CountUp, HScroll, ProductCard, Reveal, SectionTitle, flyToCart, rupee } from '../components/Common';
import { recommendFor } from '../data/recommend';
import Catalog from '../components/Catalog';
import { Winter } from './Home';
import { ProductSections, RecentlyViewed } from './Extra';

export const Page = ({ title, sub, children }) => (
  <main className="page">
    {title && <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link> / <span>{title}</span></nav>}
    <Reveal><h1 className="page-title">{title}</h1>{sub && <p className="page-sub">{sub}</p>}</Reveal>
    {children}
  </main>
);

export function Products() {
  return <Page title="All Products" sub="Everything you need, filtered your way."><Catalog /></Page>;
}

export function Deals() {
  const deals = PRODUCTS.filter((p) => p.discount >= 20).sort((a, b) => b.discount - a.discount).slice(0, 9);
  return (
    <>
      <Winter />
      <Page title="Today's best deals" sub="Biggest discounts across stationery, updated daily.">
        <div className="pgrid deals">{deals.map((p, i) => <ProductCard key={p.id} p={p} delay={i * 60} />)}</div>
      </Page>
    </>
  );
}

export function ProductDetail() {
  const { id } = useParams();
  const p = PRODUCTS.find((x) => x.id === +id);
  const { addToCart, compare, toggleCompare, user } = useStore();
  const nav = useNavigate();
  const [qty, setQty] = useState(1);
  const [view, setView] = useState('photo');
  if (!p) return <Navigate to="/404" replace />;
  const recs = recommendFor(p, 10);
  const left = 3 + ((p.id * 7) % 14);
  const add = (e) => { if (user) flyToCart(e.currentTarget); addToCart(p, qty); };
  const buyNow = () => { addToCart(p, qty); if (user) nav('/cart'); };
  return (
    <main className="page">
      <nav className="crumbs"><Link to="/">Home</Link> / <Link to="/products">Products</Link> / {p.name}</nav>
      <div className="detail">
        <Reveal className="detail-gallery" from="left">
          <div className="detail-img">
            <ProductArt key={view} kind={p.kind} color={p.color} photo={view === 'photo' ? p.photo : null} />
            <button className={`cmp-chip ${compare.includes(p.id) ? 'on' : ''}`} onClick={() => toggleCompare(p)} aria-pressed={compare.includes(p.id)}>{Ico.compare(15)} {compare.includes(p.id) ? 'In compare' : 'Compare'}</button>
          </div>
          {p.photo && (
            <div className="thumbs">
              <button className={view === 'photo' ? 'on' : ''} onClick={() => setView('photo')} aria-label="Show photo"><ProductArt kind={p.kind} color={p.color} photo={p.photo} /></button>
              <button className={view === 'art' ? 'on' : ''} onClick={() => setView('art')} aria-label="Show illustration"><ProductArt kind={p.kind} color={p.color} /></button>
            </div>
          )}
        </Reveal>
        <Reveal delay={120} from="right" className="detail-info">
          <h1>{p.name}</h1>
          <div className="prate"><Stars value={p.rating} size={16} /><small>{p.rating} · {p.reviews} reviews</small></div>
          <div className="pprice big"><b>{rupee(p.price)}</b><s>{rupee(p.mrp)}</s><span className="badge static">{p.discount}% off</span></div>
          <div className={`stock ${left <= 8 ? 'low' : ''}`}><i />{left <= 8 ? `Only ${left} left in stock` : 'In stock'}</div>
          <p>{p.desc}</p>
          <ul className="perks col"><li>{Ico.truck()} Free delivery on orders over ₹199</li><li>{Ico.returns()} 7-day easy returns</li><li>{Ico.lock()} Secure payment</li></ul>
          <div className="buyrow">
            <div className="qty" aria-label="Quantity">
              <button onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Decrease">−</button><span>{qty}</span><button onClick={() => setQty(Math.min(10, qty + 1))} aria-label="Increase">+</button>
            </div>
            <button className="btn big" onClick={add}>+ Add to cart</button>
            <button className="btn big pinkbtn" onClick={buyNow}>Buy now</button>
          </div>
        </Reveal>
      </div>

      <ProductSections p={p} />

      <section className="section">
        <SectionTitle link="/products" linkText="View all">Recommended for you</SectionTitle>
        <HScroll label="Recommended products">{recs.map((r, i) => <ProductCard key={r.id} p={r} delay={i * 50} />)}</HScroll>
      </section>
      <RecentlyViewed id={p.id} />
    </main>
  );
}
export function useCartLines() {
  const { cart } = useStore();
  const lines = cart.map((c) => ({ ...c, p: PRODUCTS.find((x) => x.id === c.id) })).filter((l) => l.p);
  const subtotal = lines.reduce((s, l) => s + l.p.price * l.qty, 0);
  const mrp = lines.reduce((s, l) => s + l.p.mrp * l.qty, 0);
  return { lines, subtotal, savings: mrp - subtotal };
}

export function Cart() {
  const { setQty, removeFromCart, user } = useStore();
  const { lines, subtotal, savings } = useCartLines();
  const [code, setCode] = useState('');
  const [applied, setApplied] = useState(null);
  const { toast } = useStore();
  const coupon = applied ? Math.round((subtotal * COUPONS[applied]) / 100) : 0;
  const delivery = subtotal >= 199 || subtotal === 0 ? 0 : 40;
  const total = subtotal - coupon + delivery;
  const nav = useNavigate();
  const apply = () => { const k = code.trim().toUpperCase(); if (COUPONS[k]) { setApplied(k); toast(`Coupon applied: ${COUPONS[k]}% off`); } else toast('Invalid coupon. Try QUICK10, WINTER15 or KIT12'); };

  if (!lines.length) return (
    <Page title="Your cart"><div className="empty"><div className="big-icon">{Ico.emptyCart()}</div><h3>Your cart is empty</h3><p>Add a few stationery essentials to get started.</p><Link to="/products" className="btn big">Browse products</Link></div></Page>
  );
  return (
    <Page title="Your cart" sub={`${lines.length} item${lines.length > 1 ? 's' : ''}`}>
      <div className="cart-grid">
        <div className="cart-lines">
          {lines.map(({ p, qty }) => (
            <article key={p.id} className="line">
              <Link to={`/product/${p.id}`} className="line-img"><ProductArt kind={p.kind} color={p.color} photo={p.photo} /></Link>
              <div className="line-info">
                <Link to={`/product/${p.id}`}>{p.name}</Link>
                <div className="pprice"><b>{rupee(p.price)}</b><s>{rupee(p.mrp)}</s></div>
                <button className="link-btn" onClick={() => removeFromCart(p.id)}>Remove</button>
              </div>
              <div className="qty"><button onClick={() => setQty(p.id, qty - 1)} aria-label="Decrease">−</button><span>{qty}</span><button onClick={() => setQty(p.id, qty + 1)} aria-label="Increase">+</button></div>
              <b className="line-total">{rupee(p.price * qty)}</b>
            </article>
          ))}
        </div>
        <aside className="summary">
          <h3>Order summary</h3>
          <div className="coupon"><input placeholder="Coupon code" value={code} onChange={(e) => setCode(e.target.value)} aria-label="Coupon code" /><button className="btn sm" onClick={apply}>Apply</button></div>
          <dl>
            <div><dt>Subtotal</dt><dd>{rupee(subtotal)}</dd></div>
            {applied && <div className="green"><dt>Coupon ({applied})</dt><dd>−{rupee(coupon)}</dd></div>}
            <div><dt>Delivery</dt><dd>{delivery ? rupee(delivery) : 'FREE'}</dd></div>
            <div className="total"><dt>Total</dt><dd>{rupee(total)}</dd></div>
          </dl>
          {savings > 0 && <p className="save">{Ico.savings()} You are saving {rupee(savings + coupon)} on this order</p>}
          {delivery > 0 && <p className="hint">Add {rupee(199 - subtotal)} more for free delivery</p>}
          <button className="btn big full" onClick={() => nav(user ? '/checkout' : '/login', { state: { from: '/checkout' } })}>{user ? 'Proceed to checkout' : 'Sign in to checkout'}</button>
        </aside>
      </div>
    </Page>
  );
}

export function Checkout() {
  const { user, clearCart, placeOrder } = useStore();
  const { lines, subtotal } = useCartLines();
  const nav = useNavigate();
  const loc = useLocation();
  const [f, setF] = useState({ name: user?.name || '', phone: '', address: '', pin: '', pay: 'upi' });
  const [err, setErr] = useState({});
  const [busy, setBusy] = useState(false);
  if (!user) return <Navigate to="/login" state={{ from: loc.pathname }} replace />;
  if (!lines.length) return <Navigate to="/cart" replace />;
  const delivery = subtotal >= 199 ? 0 : 40;
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setErr({ ...err, [k]: '' }); };
  const submit = (e) => {
    e.preventDefault();
    const x = {};
    if (f.name.trim().length < 2) x.name = 'Enter your name';
    if (!/^[6-9]\d{9}$/.test(f.phone)) x.phone = 'Enter a 10-digit mobile number';
    if (f.address.trim().length < 8) x.address = 'Enter your full address';
    if (!/^\d{6}$/.test(f.pin)) x.pin = 'Enter a 6-digit pincode';
    setErr(x);
    if (Object.keys(x).length) return;
    setBusy(true);
    setTimeout(() => {
      const order = { id: 'QK' + Date.now().toString().slice(-7), date: new Date().toISOString(), total: subtotal + delivery, items: lines.map((l) => ({ id: l.id, qty: l.qty, name: l.p.name })), pay: f.pay, ship: { name: f.name, phone: f.phone, address: f.address, pin: f.pin } };
      placeOrder(order); clearCart();
      nav(`/order-success/${order.id}`, { replace: true });
    }, 900);
  };
  return (
    <Page title="Checkout" sub="Delivery details and payment">
      <form className="cart-grid" onSubmit={submit} noValidate>
        <div className="form-card">
          {[['name', 'Full name'], ['phone', 'Mobile number'], ['address', 'Address'], ['pin', 'Pincode']].map(([k, l]) => (
            <label key={k} className={`tf ${err[k] ? 'bad' : ''}`}>{l}<input value={f[k]} onChange={set(k)} />{err[k] && <small role="alert">{err[k]}</small>}</label>
          ))}
          <fieldset><legend>Payment method</legend>
            {[['upi', 'UPI'], ['card', 'Credit / Debit card'], ['cod', 'Cash on delivery']].map(([v, l]) => (
              <label key={v} className="radio"><input type="radio" name="pay" value={v} checked={f.pay === v} onChange={set('pay')} />{l}</label>
            ))}
          </fieldset>
        </div>
        <aside className="summary">
          <h3>Your order</h3>
          {lines.map((l) => <div key={l.id} className="mini"><span>{l.p.name} × {l.qty}</span><b>{rupee(l.p.price * l.qty)}</b></div>)}
          <dl><div><dt>Delivery</dt><dd>{delivery ? rupee(delivery) : 'FREE'}</dd></div><div className="total"><dt>Total</dt><dd>{rupee(subtotal + delivery)}</dd></div></dl>
          <button className="btn big full" disabled={busy}>{busy ? 'Placing order…' : 'Place order'}</button>
        </aside>
      </form>
    </Page>
  );
}

export function OrderSuccess() {
  const { id } = useParams();
  return (
    <Page title="">
      <div className="empty success"><div className="check"><svg viewBox="0 0 52 52"><path d="M14 27l8 8 16-17" /></svg></div><h2 className="magenta">Order placed!</h2><p>Thanks for shopping with QuickKart. Your order <b>#{id}</b> will arrive in 2–4 days.</p><div className="row"><Link to={`/orders/${id}`} className="btn big">Track order</Link><Link to="/products" className="btn big ghost">Keep shopping</Link></div></div>
    </Page>
  );
}

export function Orders() {
  const { orders, user } = useStore();
  if (!user) return <Navigate to="/login" state={{ from: '/orders' }} replace />;
  return (
    <Page title="My orders" sub="Follow every parcel from our shelf to your door.">
      {!orders.length ? <div className="empty"><div className="big-icon">{Ico.box(64)}</div><h3>No orders yet</h3><p>When you place an order, you can track it here.</p><Link to="/products" className="btn big">Start shopping</Link></div> : orders.map((o, idx) => {
        const stage = stageOf(o);
        const st = STAGES[stage];
        const lines = o.items.map((i) => ({ ...i, p: PRODUCTS.find((x) => x.id === i.id) })).filter((l) => l.p);
        const eta = etaDate(o);
        return (
          <Reveal key={o.id} delay={idx * 80}>
            <article className={`obig ${stage === 4 ? 'done' : ''}`}>
              <div className="obig-top">
                <div><small>Order</small><b>#{o.id}</b></div>
                <div><small>Placed</small><b>{new Date(o.date).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</b></div>
                <div><small>Total</small><b>{rupee(o.total)}</b></div>
                <span className={`status-pill s${stage}`}>{st.label}</span>
              </div>
              <div className="obig-body">
                <div className="obig-thumbs">
                  {lines.slice(0, 4).map((l) => <Link key={l.id} to={`/product/${l.id}`}><ProductArt kind={l.p.kind} color={l.p.color} photo={l.p.photo} />{l.qty > 1 && <i>x{l.qty}</i>}</Link>)}
                  {lines.length > 4 && <em>+{lines.length - 4}</em>}
                </div>
                <div className="obig-mid">
                  <h3>{st.label}</h3>
                  <p>{st.desc}</p>
                  <div className="seg" role="img" aria-label={`Step ${stage + 1} of ${STAGES.length}`}>{STAGES.map((s, i) => <i key={s.key} className={i <= stage ? 'on' : ''} style={{ transitionDelay: `${i * 120}ms` }} />)}</div>
                  <small>{stage === 4 ? 'Delivered' : `Arriving by ${eta.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}`}</small>
                </div>
                <div className="obig-act">
                  <Link to={`/orders/${o.id}`} className="btn big">{Ico.mapPin(18)} Track order</Link>
                  <Link to={`/orders/${o.id}`} className="btn ghost">View details</Link>
                </div>
              </div>
            </article>
          </Reveal>
        );
      })}
    </Page>
  );
}
export function Wishlist() {
  const { wish } = useStore();
  const items = PRODUCTS.filter((p) => wish.includes(p.id));
  return (
    <Page title="Your wishlist">
      {!items.length ? <div className="empty"><div className="big-icon blue">{Ico.heartBig()}</div><h3>Nothing saved yet</h3><p>Tap the heart on any product to save it.</p><Link to="/products" className="btn big">Explore products</Link></div>
        : <div className="pgrid deals">{items.map((p, i) => <ProductCard key={p.id} p={p} delay={i * 60} />)}</div>}
    </Page>
  );
}

export function About() {
  const steps = [
    [Ico.receipt(34), 'You place an order', 'Pick from thousands of stationery items listed by trusted stores and pay in one simple checkout.'],
    [Ico.box(34), 'A partner store packs it', 'The store that lists your item picks it from its own shelf, checks it and packs it for you.'],
    [Ico.truck(34), 'We deliver it fast', 'A QuickKart delivery partner collects the parcel and brings it to your door, with live tracking.'],
  ];
  const stats = [[50, '+', 'Partner stores'], [500, '+', 'Products listed'], [4, ' days', 'Usual delivery, at most'], [7, ' days', 'Easy returns']];
  return (
    <main className="page about">
      <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link> / <span>About us</span></nav>
      <section className="about-hero">
        <Reveal from="left" className="ah-copy">
          <small>About QuickKart</small>
          <h1>Stationery from stores you trust, delivered fast.</h1>
          <p>QuickKart is a marketplace for everything you write, draw, plan and organise with. We do not make or stock products ourselves. We bring the best stationery stores together in one place, so you can shop in minutes and get it at your door.</p>
          <div className="row left"><Link to="/products" className="btn big">Start shopping</Link><Link to="/contact" className="btn big ghost">Talk to us</Link></div>
        </Reveal>
        <Reveal from="right" className="ah-art"><img src="/assets/logo.png" alt="QuickKart" /></Reveal>
      </section>

      <section className="about-sec">
        <Reveal><h2>How QuickKart works</h2><p className="about-lead">Think of us as the friendly middleman between you and your favourite stationery stores.</p></Reveal>
        <div className="how">
          {steps.map(([ic, t, d], i) => (
            <Reveal key={t} delay={i * 120} from="zoom">
              <div className="how-card"><span className="how-n">{i + 1}</span><span className="how-ic">{ic}</span><h3>{t}</h3><p>{d}</p></div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="about-sec two">
        <Reveal from="left" className="is-card yes">
          <h3>What we do</h3>
          <ul>
            <li>Connect you with verified partner stores</li>
            <li>Handle ordering, payment and delivery</li>
            <li>Show the seller on every product page</li>
            <li>Keep track of your parcel at every step</li>
            <li>Look after returns, refunds and support</li>
          </ul>
        </Reveal>
        <Reveal from="right" className="is-card no">
          <h3>What we do not do</h3>
          <ul>
            <li>Manufacture or stock the products</li>
            <li>Sell products under the QuickKart name</li>
            <li>Hold items in a warehouse of our own</li>
          </ul>
          <p>Every item is sold and packed by the partner store named on its page. If something is not right, we step in and sort it out.</p>
        </Reveal>
      </section>

      <section className="about-sec">
        <Reveal><h2>Why people choose us</h2></Reveal>
        <div className="values">
          {[['One cart, many stores', 'Order from different stores in a single checkout.'], ['Fair prices', 'Compare sellers and spot real discounts.'], ['Clear tracking', 'See your parcel move from store to door.'], ['Help that answers', 'Real people to fix any order problem.']].map(([t, d], i) => (
            <Reveal key={t} delay={i * 90}><div className="value"><b>{t}</b><span>{d}</span></div></Reveal>
          ))}
        </div>
        <div className="stats about-stats">
          {stats.map(([n, suf, l]) => <div key={l}><b><CountUp to={n} />{suf}</b>{l}</div>)}
        </div>
      </section>
    </main>
  );
}
export function Contact() {
  const { toast } = useStore();
  const [f, setF] = useState({ name: '', email: '', msg: '' });
  const [err, setErr] = useState({});
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setErr({ ...err, [k]: '' }); };
  const submit = (e) => {
    e.preventDefault();
    const x = {};
    if (f.name.trim().length < 2) x.name = 'Please enter your name';
    if (!/^\S+@\S+\.\S+$/.test(f.email)) x.email = 'Enter a valid email address';
    if (f.msg.trim().length < 10) x.msg = 'Tell us a little more (at least 10 characters)';
    setErr(x);
    if (Object.keys(x).length) return;
    toast('Message sent. We will reply within 24 hours');
    setF({ name: '', email: '', msg: '' });
  };
  const info = [
    [Icon.mail, 'Email us', 'help@quickkart.example'],
    [Ico.phone(20), 'Call us', '+91 80000 00000'],
    [Ico.clock(20), 'Support hours', 'Mon to Sat, 9 am to 7 pm'],
  ];
  return (
    <Page title="Contact us" sub="Questions about an order or a product? We are happy to help.">
      <div className="contact-grid">
        <Reveal from="left">
          <form className="form-card" onSubmit={submit} noValidate>
            <label className={`tf ${err.name ? 'bad' : ''}`}>Name<input value={f.name} onChange={set('name')} autoComplete="name" />{err.name && <small role="alert">{err.name}</small>}</label>
            <label className={`tf ${err.email ? 'bad' : ''}`}>Email<input value={f.email} onChange={set('email')} autoComplete="email" />{err.email && <small role="alert">{err.email}</small>}</label>
            <label className={`tf ${err.msg ? 'bad' : ''}`}>Message<textarea rows="5" value={f.msg} onChange={set('msg')} />{err.msg && <small role="alert">{err.msg}</small>}</label>
            <button className="btn big">Send message</button>
          </form>
        </Reveal>
        <Reveal from="right" className="contact-side">
          <div className="contact-art"><img src="/assets/contact.svg" alt="" /></div>
          <ul className="contact-info">
            {info.map(([ic, label, value]) => <li key={label}><span>{ic}</span><div><small>{label}</small><b>{value}</b></div></li>)}
          </ul>
        </Reveal>
      </div>
    </Page>
  );
}
export function NotFound() {
  return <Page title="404"><div className="empty"><h3>We couldn’t find that page</h3><Link to="/" className="btn big">Back to home</Link></div></Page>;
}
