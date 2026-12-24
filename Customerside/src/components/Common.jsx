
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useStore } from '../context/Store';
import { Ico, Icon, ProductArt, Stars } from './Art';

const reduceMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function Reveal({
  children,
  delay = 0,
  className = '',
  from = 'up',
  as: Tag = 'div',
  ...rest
}) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.12 }
    );

    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      {...rest}
      className={`reveal from-${from} ${shown ? 'in' : ''} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </Tag>
  );
}

export function CountUp({ to, prefix = '', duration = 1000 }) {
  const ref = useRef(null);
  const [n, setN] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    if (reduceMotion() || to === 0) {
      setN(to);
      return undefined;
    }

    let raf;
    let start;

    const step = (t) => {
      if (start === undefined) start = t;

      const k = Math.min(1, (t - start) / duration);
      setN(Math.round(to * (1 - (1 - k) ** 3)));

      if (k < 1) raf = requestAnimationFrame(step);
    };

    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        io.disconnect();
        raf = requestAnimationFrame(step);
      }
    });

    io.observe(el);

    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [to, duration]);

  return <span ref={ref}>{prefix}{n.toLocaleString('en-IN')}</span>;
}

export function flyToCart(fromEl) {
  const target = document.querySelector('[data-cart-icon]');

  if (!fromEl || !target || !fromEl.animate || reduceMotion()) return;

  const a = fromEl.getBoundingClientRect();
  const b = target.getBoundingClientRect();

  const dot = document.createElement('div');
  dot.className = 'fly-dot';
  dot.style.left = `${a.left + a.width / 2 - 11}px`;
  dot.style.top = `${a.top + a.height / 2 - 11}px`;

  document.body.appendChild(dot);

  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);

  const anim = dot.animate(
    [
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      {
        transform: `translate(${dx * 0.55}px, ${dy * 0.55 - 70}px) scale(.85)`,
        opacity: 1,
        offset: 0.5,
      },
      {
        transform: `translate(${dx}px, ${dy}px) scale(.3)`,
        opacity: 0.5,
      },
    ],
    { duration: 750, easing: 'cubic-bezier(.45,0,.6,1)' }
  );

  anim.onfinish = () => dot.remove();
}

export function HScroll({ children, label = 'Products' }) {
  const ref = useRef(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  const update = () => {
    const el = ref.current;

    if (el) {
      setEdge({
        start: el.scrollLeft < 8,
        end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8,
      });
    }
  };

  useEffect(() => {
    update();
    window.addEventListener('resize', update);

    return () => window.removeEventListener('resize', update);
  }, []);

  const go = (d) =>
    ref.current?.scrollBy({
      left: d * Math.max(240, ref.current.clientWidth * 0.8),
      behavior: 'smooth',
    });

  return (
    <div className="hs" role="region" aria-label={label}>
      <button
        className={`hs-arrow left ${edge.start ? 'off' : ''}`}
        onClick={() => go(-1)}
        aria-label="Scroll left"
      >
        {Icon.chevL}
      </button>

      <div className="hs-track" ref={ref} onScroll={update}>
        {children}
      </div>

      <button
        className={`hs-arrow ${edge.end ? 'off' : ''}`}
        onClick={() => go(1)}
        aria-label="Scroll right"
      >
        {Icon.chevR}
      </button>
    </div>
  );
}

export const rupee = (n) =>
  `\u20B9${Number(n || 0).toLocaleString('en-IN')}`;

export function ProductCard({ p, delay = 0 }) {
  const { addToCart, wish, toggleWish, user } = useStore();

  const [added, setAdded] = useState(false);

  // Normalize IDs because static IDs can be numbers
  // while backend MongoDB IDs are strings.
  const liked = wish.some((id) => String(id) === String(p.id));

  const discount = Number(p.discount || 0);

  const add = (e) => {
    if (user) {
      flyToCart(e.currentTarget);
      setAdded(true);
      setTimeout(() => setAdded(false), 1200);
    }

    addToCart(p);
  };

  const tilt = (e) => {
    if (reduceMotion()) return;

    const el = e.currentTarget;
    const r = el.getBoundingClientRect();

    el.style.setProperty(
      '--rx',
      `${(-((e.clientY - r.top) / r.height - 0.5) * 7).toFixed(2)}deg`
    );

    el.style.setProperty(
      '--ry',
      `${(((e.clientX - r.left) / r.width - 0.5) * 9).toFixed(2)}deg`
    );
  };

  const untilt = (e) => {
    e.currentTarget.style.setProperty('--rx', '0deg');
    e.currentTarget.style.setProperty('--ry', '0deg');
  };

  return (
    <Reveal delay={delay} className="pcard-wrap">
      <article
        className="pcard"
        onMouseMove={tilt}
        onMouseLeave={untilt}
      >
        {discount > 0 && (
          <span className="badge">-{discount}%</span>
        )}

        <button
          className={`heart ${liked ? 'liked' : ''}`}
          onClick={() => toggleWish(p)}
          aria-label="Toggle wishlist"
          aria-pressed={liked}
        >
          <svg
            viewBox="0 0 24 24"
            width="19"
            height="19"
            fill={liked ? 'currentColor' : 'none'}
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinejoin="round"
          >
            <path d="M12 21s-8-5.2-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 10c0 5.8-8 11-8 11z" />
          </svg>
        </button>

        <Link to={`/product/${p.id}`} className="pimg">
          <ProductArt
            kind={p.kind}
            color={p.color}
            photo={p.photo}
          />
        </Link>

        <Link to={`/product/${p.id}`} className="pname">
          {p.name}
        </Link>

        <div className="prate">
          <Stars value={p.rating || 0} />
          <small>({p.reviews || 0})</small>
        </div>

        <div className="pprice">
          <b>{rupee(p.price)}</b>
          <s>{rupee(p.mrp)}</s>
        </div>

        <button
          className={`btn add ${added ? 'done' : ''}`}
          onClick={add}
        >
          {added
            ? <>{Ico.check(13)} Added</>
            : <>{Ico.plus(13)} Add to cart</>}
        </button>
      </article>
    </Reveal>
  );
}

export function SectionTitle({
  children,
  link = '/products',
  linkText = 'View all',
}) {
  return (
    <div className="sec-title">
      <h2>
        <span className="quote">{Ico.quote(16)}</span>
        {children}
      </h2>

      {link && (
        <Link to={link} className="viewall">
          {linkText}
        </Link>
      )}
    </div>
  );
}

const TOAST_META = {
  success: ['Done!', Ico.check],
  warn: ['Heads up', Ico.alert],
  info: ['Note', Ico.info],
  error: ['Oops', Ico.alert],
};

export function Toasts() {
  const { toasts, dismissToast } = useStore();

  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((t) => {
        const [title, icon] = TOAST_META[t.type] || TOAST_META.success;

        return (
          <div key={t.id} className={`tcard ${t.type}`} role="status">
            <span className="tcard-ic">{icon(20)}</span>

            <div className="tcard-text">
              <b>{title}</b>
              <span>{t.msg}</span>
            </div>

            <button
              className="tcard-x"
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss"
            >
              {Ico.close(12)}
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function Footer() {
  const [email, setEmail] = useState('');
  const { toast } = useStore();

  const submit = (e) => {
    e.preventDefault();

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return toast('Please enter a valid email');
    }

    toast('Subscribed! Check your inbox');
    setEmail('');
  };

  const L = ({ to, children }) => <Link to={to}>{children}</Link>;

  return (
    <footer className="footer">
      <div className="footer-in">
        <img src="/assets/logo.png" alt="QuickKart" className="flogo" />

        <div className="fcols">
          <div>
            <h4>Shop</h4>
            <L to="/products">All Products</L>
            <L to="/new-arrivals">New arrivals</L>
            <L to="/collections">Collections</L>
            <L to="/bestsellers">Best sellers</L>
            <L to="/kit">Build your kit</L>
            <L to="/products?cat=gifting">Seasonal Gifting</L>
          </div>

          <div>
            <h4>Categories</h4>
            <L to="/products?cat=pens">Pens & Pencils</L>
            <L to="/products?cat=notebooks">Notebooks & Journals</L>
            <L to="/products?cat=art">Art & Craft</L>
            <L to="/products?cat=office">Office Supplies</L>
            <L to="/products?cat=school">School Essentials</L>
            <L to="/products?cat=desk">Desk Accessories</L>
          </div>

          <div>
            <h4>Help / Customer Service</h4>
            <L to="/contact">Contact Us</L>
            <L to="/faq">FAQs</L>
            <L to="/track">Track Your Order</L>
            <L to="/about">About Us</L><L to="/blog">Blog</L><L to="/careers">Careers</L><L to="/blog">Blog</L><L to="/careers">Careers</L>
            <L to="/shipping">Shipping Policy</L>
            <L to="/returns">Returns & Refunds</L>
            <L to="/privacy">Privacy Policy</L>
            <L to="/terms">Terms & Conditions</L>
          </div>

          <form className="news" onSubmit={submit}>
            <h4>Sign up for our newsletter</h4>

            <div className="newsbox">
              {Icon.mail}

              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your email address"
                aria-label="Email address"
              />

              <button className="btn sm">Sign up</button>
            </div>
          </form>
        </div>
      </div>

      <div className="footer-bottom footer-in">
        <span>
          QuickKart is a marketplace. Products are sold and packed by our partner stores.
        </span>

        <Link to="/credits">Image credits</Link>
      </div>
    </footer>
  );
}

const HINTS = [
  'pens',
  'notebooks',
  'crayons',
  'planners',
  'gift sets',
  'desk lamps',
];

const POPULAR = [
  'pen',
  'notebook',
  'crayons',
  'planner',
  'gift',
  'lamp',
];

export function Header() {
  const {
    user,
    cart,
    logout,
    bump,
    setDrawer,
    products = [],
  } = useStore();

  const [q, setQ] = useState('');
  const [focus, setFocus] = useState(false);
  const [menu, setMenu] = useState(false);
  const [prod, setProd] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const nav = useNavigate();
  const { pathname, search: qs } = useLocation();

  const curCat =
    pathname === '/products'
      ? new URLSearchParams(qs).get('cat')
      : null;

  const inputRef = useRef(null);
  const [hint, setHint] = useState(0);

  useEffect(() => {
    const t = setInterval(
      () => setHint((h) => (h + 1) % HINTS.length),
      2600
    );

    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== '/' || /input|textarea|select/i.test(e.target.tagName)) {
        return;
      }

      e.preventDefault();
      inputRef.current?.focus();
    };

    window.addEventListener('keydown', onKey);

    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const f = () => setScrolled(window.scrollY > 8);

    window.addEventListener('scroll', f);

    return () => window.removeEventListener('scroll', f);
  }, []);

  const count = cart.reduce((s, i) => s + i.qty, 0);
  const term = q.trim().toLowerCase();

  // Header suggestions now use the combined Store catalogue.
  const suggestions = term
    ? products
        .filter((p) => {
          const name = (p.name || '').toLowerCase();
          const category = (p.category || '').toLowerCase();
          const categoryLabel = (p.categoryLabel || '').toLowerCase();

          return (
            name.includes(term) ||
            category.includes(term) ||
            categoryLabel.includes(term)
          );
        })
        .slice(0, 5)
    : [];

  const search = (e) => {
    e.preventDefault();
    setFocus(false);
    nav(`/search?q=${encodeURIComponent(q)}`);
    setMenu(false);
  };

  const close = () => {
    setMenu(false);
    setProd(false);
    setFocus(false);
  };

  const link = (to, label) => (
    <Link to={to} onClick={close}>
      {label}
    </Link>
  );

  return (
    <header className={`header ${scrolled ? 'scrolled' : ''}`}>
      <div className="header-in">
        <Link to="/" className="logo" onClick={close}>
          <img src="/assets/logo.png" alt="QuickKart home" />
        </Link>

        <form
          className={`search ${focus ? 'focus' : ''}`}
          onSubmit={search}
          role="search"
        >
          <span className="search-ic">{Icon.search}</span>

          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onFocus={() => setFocus(true)}
            onBlur={() => setFocus(false)}
            placeholder={
              focus
                ? 'Search products and categories'
                : `Search ${HINTS[hint]}`
            }
            aria-label="Search products"
            autoComplete="off"
          />

          {q && (
            <button
              type="button"
              className="search-x"
              onClick={() => {
                setQ('');
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
            >
              {Ico.close(12)}
            </button>
          )}

          {!q && !focus && (
            <kbd className="search-key" aria-hidden="true">/</kbd>
          )}

          <button className="search-go" aria-label="Search">
            {Icon.arrow}
          </button>

          {focus && !term && (
            <div
              className="suggest"
              onMouseDown={(e) => e.preventDefault()}
            >
              <small className="s-head">Popular searches</small>

              <div className="s-chips">
                {POPULAR.map((w) => (
                  <Link
                    key={w}
                    to={`/search?q=${w}`}
                    onClick={close}
                  >
                    {w}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {focus && term && (
            <div
              className="suggest"
              onMouseDown={(e) => e.preventDefault()}
            >
              <small className="s-head">Products</small>

              {suggestions.map((p) => (
                <Link
                  key={p.id}
                  to={`/product/${p.id}`}
                  onClick={() => {
                    close();
                    setQ('');
                  }}
                >
                  <span className="s-img">
                    <ProductArt
                      kind={p.kind}
                      color={p.color}
                      photo={p.photo}
                    />
                  </span>

                  <span className="s-name">{p.name}</span>
                  <b>{rupee(p.price)}</b>
                </Link>
              ))}

              {!suggestions.length && (
                <p className="s-none">
                  No products match "{q}"
                </p>
              )}

              <Link
                to={`/search?q=${encodeURIComponent(q)}`}
                className="s-all"
                onClick={close}
              >
                See all results for "{q}"
              </Link>
            </div>
          )}
        </form>

        <button
          className="burger"
          onClick={() => setMenu(!menu)}
          aria-label="Menu"
          aria-expanded={menu}
        >
          <i />
          <i />
          <i />
        </button>

        <nav className={`nav ${menu ? 'open' : ''}`}>
          {link('/', 'Home')}

          <div
            className="dd"
            onMouseEnter={() => setProd(true)}
            onMouseLeave={() => setProd(false)}
          >
            <Link to="/products" onClick={close}>
              Products

              <svg
                className={`caret ${prod ? 'up' : ''}`}
                viewBox="0 0 24 24"
                width="14"
                height="14"
                fill="none"
                stroke="currentColor"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 9l7 7 7-7" />
              </svg>
            </Link>

            <div className={`ddm ${prod ? 'show' : ''}`}>
              <Link to="/products" onClick={close}>All products</Link>
              <Link to="/collections" onClick={close}>Collections</Link>
              <Link to="/new-arrivals" onClick={close}>New arrivals</Link>
              <Link to="/bestsellers" onClick={close}>Bestsellers</Link>
              <Link to="/kit" onClick={close}>Build your kit</Link>

              {[
                ['pens', 'Pens & Pencils'],
                ['notebooks', 'Notebooks'],
                ['art', 'Art & Craft'],
                ['office', 'Office'],
                ['school', 'School'],
                ['desk', 'Desk Accessories'],
                ['gifting', 'Gifting'],
                ['bundles', 'Bundles'],
                ['writing', 'Writing'],
                ['calculators', 'Calculators'],
                ['geometry', 'Geometry'],
                ['exam-gear', 'Exam Gear'],
              ].map(([id, label]) => (
                <Link
                  key={id}
                  to={`/products?cat=${id}`}
                  onClick={close}
                  className={curCat === id ? 'active' : ''}
                  aria-current={curCat === id ? 'page' : undefined}
                >
                  {label}
                </Link>
              ))}
            </div>
          </div>

          {link('/deals', 'Deals')}
          {link('/about', 'About us')}
          {link('/contact', 'Contact')}

          <div className="icons">
            {user && (
              <Link
                to="/orders"
                className="ico"
                aria-label="Orders & tracking"
                onClick={close}
              >
                {Icon.pin}
              </Link>
            )}

            {user && (
              <button
                key={bump}
                data-cart-icon
                className="ico cartico bump"
                aria-label={`Open cart, ${count} items`}
                onClick={() => {
                  close();
                  setDrawer(true);
                }}
              >
                {Icon.cart}
                {count > 0 && <span className="cnt">{count}</span>}
              </button>
            )}

            {user ? (
              <div className="dd">
                <button className="ico avatar" aria-label="Account menu">
                  {Icon.user}
                </button>

                <div className="ddm right">
                  <span className="hello">Hi, {user.name}</span>
                  <Link to="/account" onClick={close}>My account</Link>
                  <Link to="/account/profile" onClick={close}>My profile</Link>
                  <Link to="/account/addresses" onClick={close}>Address book</Link>
                  <Link to="/account/reviews" onClick={close}>My reviews</Link>
                  <Link to="/recently-viewed" onClick={close}>Recently viewed</Link>
                  <Link to="/wishlist" onClick={close}>Wishlist</Link>
                  <Link to="/orders" onClick={close}>My orders</Link>

                  <button
                    onClick={() => {
                      logout();
                      close();
                      nav('/');
                    }}
                  >
                    Sign out
                  </button>
                </div>
              </div>
            ) : (
              <Link to="/login" className="btn signin" onClick={close}>
                Sign in
              </Link>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
