import { useState } from 'react';
import { Link, NavLink, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useStore } from '../context/Store';
import { apiRequest } from '../lib/api';
import { Ico, Icon, ProductArt, Stars } from '../components/Art';
import { CountUp, HScroll, ProductCard, Reveal, rupee } from '../components/Common';
import { STYLES, readQuiz, recommendFromQuiz } from '../data/recommend';
import { Page } from './Shop';
import TrackingBoard from '../components/TrackingBoard';
import { STAGES, stageOf } from '../data/tracking';

const read = (k, d) => {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? d;
  } catch {
    return d;
  }
};

const STEPS = STAGES.map((s) => s.label);
export const stepOf = stageOf;

function Shell({ title, sub, children }) {
  const { user } = useStore();

  if (!user) {
    return <Navigate to="/login" state={{ from: '/account' }} replace />;
  }

  const links = [
    ['/account', 'Dashboard', true],
    ['/account/profile', 'My profile'],
    ['/account/addresses', 'Address book'],
    ['/orders', 'Order history'],
    ['/account/reviews', 'My reviews'],
    ['/wishlist', 'Wishlist'],
  ];

  return (
    <Page title={title} sub={sub}>
      <div className="acct-grid">
        <nav className="acct-nav" aria-label="Account">
          {links.map(([to, l, end]) => (
            <NavLink key={to} to={to} end={end}>{l}</NavLink>
          ))}
        </nav>
        <div>{children}</div>
      </div>
    </Page>
  );
}

const TIERS = [['Sprout', 0], ['Scholar', 100], ['Star', 300], ['Legend', 800]];
const COUPON_LIST = [
  ['QUICK10', '10% off your cart'],
  ['WINTER15', '15% off festive gift sets'],
  ['KIT12', '12% off a custom kit'],
];

export function Dashboard() {
  const { user, orders, wish, logout, toast, products } = useStore();
  const nav = useNavigate();

  const reviews = read('qk_reviews', []).length;
  const quiz = readQuiz();
  const style = quiz ? STYLES[quiz.vibe] : null;
  const last = orders[0];

  const spent = orders.reduce((s, o) => s + o.total, 0);
  const points = Math.floor(spent / 10);
  const ti = TIERS.reduce((acc, t, i) => (points >= t[1] ? i : acc), 0);
  const next = TIERS[ti + 1];
  const progress = next
    ? (points - TIERS[ti][1]) / (next[1] - TIERS[ti][1])
    : 1;

  const hour = new Date().getHours();
  const greet = hour < 12
    ? 'Good morning'
    : hour < 17
      ? 'Good afternoon'
      : 'Good evening';

  const picks = quiz
    ? recommendFromQuiz(quiz, 8, products)
    : [...products]
        .sort((a, b) =>
          Number(b.rating || 0) * Math.log(Number(b.reviews || 0) + 2) -
          Number(a.rating || 0) * Math.log(Number(a.reviews || 0) + 2)
        )
        .slice(0, 8);

  const wishItems = products
    .filter((p) => wish.some((id) => String(id) === String(p.id)))
    .slice(0, 6);

  const recent = read('qk_recent', [])
    .map((id) => products.find((p) => String(p.id) === String(id)))
    .filter(Boolean)
    .slice(0, 6);

  const copy = (code) => {
    navigator.clipboard?.writeText(code);
    toast(`Copied ${code}. Paste it in your cart`);
  };

  const stats = [
    ['/orders', 'Orders', orders.length, Ico.truck(22)],
    ['/wishlist', 'Wishlist', wish.length, Ico.heartBig(22)],
    ['/account/reviews', 'Reviews', reviews, Ico.quote(22)],
    ['/orders', 'Reward points', points, Ico.savings(22)],
  ];

  const actions = [
    ['/kit', 'Build a kit', Ico.gift(22)],
    ['/compare', 'Compare products', Ico.compare(22)],
    ['/track', 'Track an order', Ico.truck(22)],
    ['/account/addresses', 'Address book', Icon.pin],
    ['/quiz', quiz ? 'Retake style quiz' : 'Style quiz', Ico.pencil(22)],
    ['/contact', 'Get support', Icon.mail],
  ];

  return (
    <Shell title="My account" sub="">
      <Reveal className="dash-hero">
        <div className="dash-avatar" aria-hidden="true">
          <span>{(user?.name || 'U').charAt(0).toUpperCase()}</span>
        </div>

        <div className="dash-hello">
          <h2>{greet}, {user?.name}</h2>
          <p>
            {orders.length
              ? `You have ${orders.length} order${orders.length > 1 ? 's' : ''} with us.`
              : 'Welcome to your space. Your orders and picks will show up here.'}
          </p>

          <div className="tier">
            <b>{TIERS[ti][0]}</b>
            <div
              className="tier-bar"
              role="progressbar"
              aria-valuenow={Math.round(progress * 100)}
              aria-valuemin="0"
              aria-valuemax="100"
            >
              <i style={{ '--w': `${Math.round(progress * 100)}%` }} />
            </div>
            <small>
              {next ? `${next[1] - points} points to ${next[0]}` : 'Top tier reached'}
            </small>
          </div>
        </div>

        <button
          className="btn ghost sm"
          onClick={() => {
            logout();
            nav('/');
          }}
        >
          Sign out
        </button>
      </Reveal>

      <div className="dash-stats">
        {stats.map(([to, label, n, ic], i) => (
          <Reveal key={label} delay={i * 80} from="zoom">
            <Link to={to} className="dstat">
              <span className="dstat-ic">{ic}</span>
              <b><CountUp to={n} /></b>
              <small>{label}</small>
            </Link>
          </Reveal>
        ))}
      </div>

      <div className="dash-two">
        <Reveal from="left" className="dcard">
          <h3>Latest order</h3>

          {last ? (
            <Link to={`/orders/${last.id}`} className="dorder">
              <div className="dorder-top">
                <b>#{last.id}</b>
                <span>{rupee(last.total)}</span>
              </div>

              <p>{last.items.map((i) => `${i.name} x ${i.qty}`).join(', ')}</p>

              <ol className="track">
                {STEPS.map((s, i) => (
                  <li key={s} className={i <= stepOf(last) ? 'done' : ''}>
                    <span />{s}
                  </li>
                ))}
              </ol>

              <small className="more">View details</small>
            </Link>
          ) : (
            <div className="dempty">
              {Ico.emptyCart(46)}
              <p>No orders yet</p>
              <Link to="/products" className="btn">Browse products</Link>
            </div>
          )}
        </Reveal>

        <Reveal from="right" className="dcard style-card">
          <h3>Your stationery style</h3>

          {style ? (
            <>
              <div className="style-name">{style.name}</div>
              <p>{style.blurb}</p>
              <div className="chiprow">
                {style.loves.map((l) => (
                  <span key={l} className="tagchip">{l}</span>
                ))}
              </div>
              <Link to="/quiz" className="link-btn">Retake the quiz</Link>
            </>
          ) : (
            <>
              <p>
                Tell us what you like and we will tailor your picks.
                It takes about a minute and it is optional.
              </p>
              <Link to="/quiz" className="btn">Take the style quiz</Link>
            </>
          )}
        </Reveal>
      </div>

      <section className="dsec">
        <div className="dsec-head">
          <h3>{quiz ? 'Picked for you' : 'Popular right now'}</h3>
          <Link to="/products" className="viewall">Browse all</Link>
        </div>

        <HScroll label="Picks for you">
          {picks.map((p, i) => (
            <ProductCard key={p.id} p={p} delay={i * 50} />
          ))}
        </HScroll>
      </section>

      {(wishItems.length > 0 || recent.length > 0) && (
        <div className="dash-two strips">
          {wishItems.length > 0 && (
            <Reveal className="dcard">
              <div className="dsec-head">
                <h3>From your wishlist</h3>
                <Link to="/wishlist" className="viewall">Open</Link>
              </div>

              <div className="thumb-row">
                {wishItems.map((p) => (
                  <Link key={p.id} to={`/product/${p.id}`} title={p.name}>
                    <ProductArt kind={p.kind} color={p.color} photo={p.photo} />
                  </Link>
                ))}
              </div>
            </Reveal>
          )}

          {recent.length > 0 && (
            <Reveal delay={100} className="dcard">
              <div className="dsec-head">
                <h3>Recently viewed</h3>
                <Link to="/recently-viewed" className="viewall">Open</Link>
              </div>

              <div className="thumb-row">
                {recent.map((p) => (
                  <Link key={p.id} to={`/product/${p.id}`} title={p.name}>
                    <ProductArt kind={p.kind} color={p.color} photo={p.photo} />
                  </Link>
                ))}
              </div>
            </Reveal>
          )}
        </div>
      )}

      <section className="dsec">
        <div className="dsec-head">
          <h3>Quick actions</h3>
        </div>

        <div className="actions">
          {actions.map(([to, label, ic], i) => (
            <Reveal key={label} delay={i * 60} from="zoom">
              <Link to={to} className="action">
                <span>{ic}</span>{label}
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="dsec">
        <div className="dsec-head">
          <h3>Your coupons</h3>
        </div>

        <div className="coupons">
          {COUPON_LIST.map(([code, text]) => (
            <button
              key={code}
              className="coupon-card"
              onClick={() => copy(code)}
              aria-label={`Copy coupon ${code}`}
            >
              <b>{code}</b>
              <span>{text}</span>
              <em>{Ico.copy(14)} Copy</em>
            </button>
          ))}
        </div>
      </section>
    </Shell>
  );
}

export function Profile() {
  const { user, setUser, toast } = useStore();
  const [f, setF] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
  });
  const [err, setErr] = useState('');

  const save = (e) => {
    e.preventDefault();

    if (f.name.trim().length < 2) {
      return setErr('Please enter your name');
    }

    if (f.phone && !/^[6-9]\d{9}$/.test(f.phone)) {
      return setErr('Enter a valid 10-digit mobile number');
    }

    setErr('');
    setUser({ ...user, name: f.name.trim(), phone: f.phone });
    toast('Profile saved');
  };

  return (
    <Shell title="My profile" sub="Keep your details up to date.">
      <form className="form-card narrow" onSubmit={save} noValidate>
        <label className="tf">
          Sign-in ID
          <input value={user?.id || ''} disabled />
        </label>

        <label className="tf">
          Name
          <input
            value={f.name}
            onChange={(e) => setF({ ...f, name: e.target.value })}
          />
        </label>

        <label className="tf">
          Mobile number
          <input
            value={f.phone}
            onChange={(e) => setF({ ...f, phone: e.target.value })}
            placeholder="10-digit number"
          />
        </label>

        {err && <div className="form-err" role="alert">{err}</div>}
        <button className="btn big">Save changes</button>
      </form>
    </Shell>
  );
}

export function Addresses() {
  const { toast } = useStore();

  const [list, setList] = useState(() => read('qk_addresses', []));
  const [f, setF] = useState({
    label: 'Home',
    name: '',
    phone: '',
    line: '',
    pin: '',
  });
  const [err, setErr] = useState('');

  const persist = (n) => {
    setList(n);
    localStorage.setItem('qk_addresses', JSON.stringify(n));
  };

  const add = (e) => {
    e.preventDefault();

    if (f.name.trim().length < 2 || f.line.trim().length < 8) {
      return setErr('Enter a name and full address');
    }

    if (!/^\d{6}$/.test(f.pin)) {
      return setErr('Pincode must be 6 digits');
    }

    if (!/^[6-9]\d{9}$/.test(f.phone)) {
      return setErr('Enter a valid 10-digit mobile number');
    }

    setErr('');
    persist([...list, { ...f, id: Date.now(), def: list.length === 0 }]);
    setF({ label: 'Home', name: '', phone: '', line: '', pin: '' });
    toast('Address saved');
  };

  const setDef = (id) => persist(list.map((a) => ({ ...a, def: a.id === id })));

  const del = (id) => {
    const n = list.filter((a) => a.id !== id);
    if (n.length && !n.some((a) => a.def)) n[0].def = true;
    persist(n);
    toast('Address removed');
  };

  return (
    <Shell title="Address book" sub="Manage where we deliver.">
      <div className="addr-grid">
        {list.map((a) => (
          <div key={a.id} className={`addr ${a.def ? 'def' : ''}`}>
            <b>{a.label}{a.def && <em>Default</em>}</b>
            <p>
              {a.name} · {a.phone}<br />
              {a.line}<br />
              {a.pin}
            </p>

            <div className="row left">
              {!a.def && (
                <button className="link-btn" onClick={() => setDef(a.id)}>
                  Make default
                </button>
              )}
              <button className="link-btn" onClick={() => del(a.id)}>
                Delete
              </button>
            </div>
          </div>
        ))}

        {!list.length && <p>No saved addresses yet.</p>}
      </div>

      <form className="form-card narrow" onSubmit={add} noValidate>
        <h3 className="mag-h">Add a new address</h3>

        <label className="tf">
          Label
          <select
            value={f.label}
            onChange={(e) => setF({ ...f, label: e.target.value })}
          >
            <option>Home</option>
            <option>Work</option>
            <option>School</option>
            <option>Other</option>
          </select>
        </label>

        {[
          ['name', 'Full name'],
          ['phone', 'Mobile number'],
          ['line', 'Address'],
          ['pin', 'Pincode'],
        ].map(([k, l]) => (
          <label key={k} className="tf">
            {l}
            <input
              value={f[k]}
              onChange={(e) => setF({ ...f, [k]: e.target.value })}
            />
          </label>
        ))}

        {err && <div className="form-err" role="alert">{err}</div>}
        <button className="btn big">Save address</button>
      </form>
    </Shell>
  );
}

export function MyReviews() {
  const { orders, toast, products } = useStore();

  const [list, setList] = useState(() => read('qk_reviews', []));
  const bought = [
    ...new Map(
      orders
        .flatMap((o) => o.items)
        .map((i) => [String(i.id), i])
    ).values(),
  ];

  const [f, setF] = useState({ pid: '', stars: 5, text: '' });

  const persist = (n) => {
    setList(n);
    localStorage.setItem('qk_reviews', JSON.stringify(n));
  };

  const submit = (e) => {
    e.preventDefault();

    if (!f.pid) return toast('Choose a product to review');
    if (f.text.trim().length < 5) return toast('Please write a few words');

    persist([
      {
        id: Date.now(),
        pid: f.pid,
        stars: +f.stars,
        text: f.text.trim(),
        date: new Date().toISOString(),
      },
      ...list,
    ]);

    setF({ pid: '', stars: 5, text: '' });
    toast('Thanks for your review!');
  };

  return (
    <Shell title="My reviews" sub="Share what you think about products you bought.">
      {bought.length > 0 && (
        <form className="form-card narrow" onSubmit={submit}>
          <label className="tf">
            Product
            <select
              value={f.pid}
              onChange={(e) => setF({ ...f, pid: e.target.value })}
            >
              <option value="">Select a purchased product</option>
              {bought.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </label>

          <div className="starpick" role="radiogroup" aria-label="Rating">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                type="button"
                key={n}
                role="radio"
                aria-checked={f.stars === n}
                className={n <= f.stars ? 'on' : ''}
                onClick={() => setF({ ...f, stars: n })}
              >
                ★
              </button>
            ))}
          </div>

          <label className="tf">
            Your review
            <textarea
              rows="3"
              value={f.text}
              onChange={(e) => setF({ ...f, text: e.target.value })}
            />
          </label>

          <button className="btn big">Submit review</button>
        </form>
      )}

      {!bought.length && <p>Place an order to start reviewing products.</p>}

      {list.map((r) => {
        const p = products.find((x) => String(x.id) === String(r.pid));

        return (
          <Reveal key={r.id}>
            <article className="rv-card">
              <div className="dimg">
                <ProductArt kind={p?.kind} color={p?.color} photo={p?.photo} />
              </div>

              <div>
                <b>{p?.name}</b>
                <div><Stars value={r.stars} size={14} /></div>
                <p>{r.text}</p>
              </div>

              <button
                className="link-btn"
                onClick={() => persist(list.filter((x) => x.id !== r.id))}
              >
                Delete
              </button>
            </article>
          </Reveal>
        );
      })}
    </Shell>
  );
}

export function OrderDetails() {
  const { id } = useParams();
  const { orders, user, addToCart, advanceOrder, products } = useStore();
  const nav = useNavigate();

  if (!user) {
    return <Navigate to="/login" state={{ from: `/orders/${id}` }} replace />;
  }

  const o = orders.find((x) => x.id === id);

  if (!o) {
    return (
      <Page title="Order not found">
        <div className="empty">
          <Link to="/orders" className="btn big">Back to orders</Link>
        </div>
      </Page>
    );
  }

  const step = stepOf(o);

  const lines = o.items
    .map((i) => ({
      ...i,
      p: products.find((x) => String(x.id) === String(i.id)),
    }))
    .filter((l) => l.p);

  const sub = lines.reduce((s, l) => s + l.p.price * l.qty, 0);

  const reorder = () => {
    lines.forEach((l) => addToCart(l.p, l.qty));
    nav('/cart');
  };

  return (
    <Page
      title={`Order #${o.id}`}
      sub={`Placed on ${new Date(o.date).toLocaleDateString('en-IN', { dateStyle: 'long' })}`}
    >
      <TrackingBoard order={o} onAdvance={() => advanceOrder(o.id)} />

      <div className="cart-grid">
        <div>
          {lines.map((l) => (
            <article key={l.id} className="line">
              <Link to={`/product/${l.id}`} className="line-img">
                <ProductArt
                  kind={l.p.kind}
                  color={l.p.color}
                  photo={l.p.photo}
                />
              </Link>

              <div className="line-info">
                <Link to={`/product/${l.id}`}>{l.p.name}</Link>
                <small>Qty {l.qty}</small>
              </div>

              <span />
              <b className="line-total">{rupee(l.p.price * l.qty)}</b>
            </article>
          ))}
        </div>

        <aside className="summary">
          <h3>Summary</h3>

          <dl>
            <div>
              <dt>Items</dt>
              <dd>{rupee(sub)}</dd>
            </div>

            <div>
              <dt>Delivery</dt>
              <dd>{o.total - sub > 0 ? rupee(o.total - sub) : 'FREE'}</dd>
            </div>

            <div className="total">
              <dt>
                {String(o.paymentStatus || '').toUpperCase() === 'PAID'
                  ? 'Paid'
                  : 'Amount due'}
              </dt>
              <dd>{rupee(o.total)}</dd>
            </div>
          </dl>

          <p className="hint">
            Payment: {({ upi: 'UPI', card: 'Card', cod: 'Cash on delivery' })[o.pay] || o.pay}
          </p>

          {o.ship && (
            <p className="hint">
              <b>Ship to:</b> {o.ship.name}, {o.ship.address}, {o.ship.pin}
            </p>
          )}

          <button className="btn big full" onClick={reorder}>
            Reorder these items
          </button>

          <Link
            to="/returns"
            className="btn big full ghost"
            style={{ marginTop: 8 }}
          >
            Return or refund
          </Link>
        </aside>
      </div>
    </Page>
  );
}

export function Forgot() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();

    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      return setErr('Enter a valid email address');
    }

    setErr('');
    setBusy(true);

    try {
      await apiRequest('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      setSent(true);
    } catch (error) {
      setErr(error.message || 'Could not send a reset link. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page title="Forgot password" sub="We'll send you a link to reset it.">
      {!sent ? (
        <form className="form-card narrow" onSubmit={submit} noValidate>
          <label className="tf">
            Email address
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
            />
          </label>

          {err && <div className="form-err" role="alert">{err}</div>}

          <button className="btn big" disabled={busy}>
            {busy ? 'Sending...' : 'Send reset link'}
          </button>
          <Link to="/login" className="magenta">Back to sign in</Link>
        </form>
      ) : (
        <div className="empty success">
          <div className="check">
            <svg viewBox="0 0 52 52">
              <path d="M14 27l8 8 16-17" />
            </svg>
          </div>

          <h3>Check your inbox</h3>
          <p>If an account exists for that email, a reset link is on its way.</p>
          <Link to="/login" className="btn big">Back to sign in</Link>
        </div>
      )}
    </Page>
  );
}

export function Reset() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const nav = useNavigate();
  const { toast } = useStore();

  const [p1, setP1] = useState('');
  const [p2, setP2] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();

    if (!token) {
      return setErr('This reset link is missing a token. Request a new one.');
    }

    if (p1.length < 8) {
      return setErr('Password must be at least 8 characters');
    }

    if (p1 !== p2) {
      return setErr('Passwords do not match');
    }

    setErr('');
    setBusy(true);

    try {
      await apiRequest('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, password: p1 }),
      });
      localStorage.removeItem('qk_accounts');
      toast('Password updated. Please sign in');
      nav('/login');
    } catch (error) {
      setErr(error.message || 'This reset link is invalid or has expired.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page
      title="Reset password"
      sub="Choose a new password."
    >
      <form className="form-card narrow" onSubmit={submit} noValidate>
        <label className="tf">
          New password
          <input
            type="password"
            value={p1}
            onChange={(e) => setP1(e.target.value)}
            autoComplete="new-password"
          />
        </label>

        <label className="tf">
          Confirm password
          <input
            type="password"
            value={p2}
            onChange={(e) => setP2(e.target.value)}
            autoComplete="new-password"
          />
        </label>

        {err && <div className="form-err" role="alert">{err}</div>}
        <button className="btn big" disabled={busy}>
          {busy ? 'Updating...' : 'Update password'}
        </button>
      </form>
    </Page>
  );
}