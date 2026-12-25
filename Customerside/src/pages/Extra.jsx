import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/Store';
import { Ico, ProductArt, Stars } from '../components/Art';
import { HScroll, ProductCard, Reveal, SectionTitle } from '../components/Common';
import { Page } from './Shop';
import TrackingBoard, { TruckArt } from '../components/TrackingBoard';

const SAMPLE_REVIEWS = [
  ['Meera S.', 5, 'Great quality for the price. Arrived well packed and on time.', '2 weeks ago'],
  ['Arjun K.', 4, 'Does exactly what it should. Would happily buy again.', '1 month ago'],
  ['Divya R.', 4, 'Good value, my kids love it and it has lasted all term.', '1 month ago'],
  ['Rohit M.', 5, 'Better than the one I bought from a local shop. Smooth and sturdy.', '2 months ago'],
  ['Sana A.', 3, 'Nice, though I wish there were more colour options.', '3 months ago'],
];

const MATERIAL = { pen: 'Metal and ABS plastic', notebooks: 'Recycled paper, 120 gsm', crayons: 'Non-toxic wax', pencils: 'Cedar wood and graphite', markers: 'Water-based ink', brush: 'Synthetic bristle, wood handle', planner: 'Hard cover, ring bound', lamp: 'Aluminium and ABS', stapler: 'Steel and plastic', bag: 'Water-resistant polyester', gift: 'Card and satin ribbon', organiser: 'Powder-coated steel', ruler: 'Stainless steel', eraser: 'Dust-free vinyl', pencilbox: 'Polyester with zip' };

const NAV = [['desc', 'Description'], ['details', 'Details'], ['reviews', 'Reviews']];

export function ProductSections({ p }) {
  const [active, setActive] = useState('desc');
  useEffect(() => {
    const ids = NAV.map(([id]) => `sec-${id}`);
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) setActive(e.target.id.replace('sec-', '')); });
    }, { rootMargin: '-35% 0px -55% 0px' });
    ids.forEach((id) => { const el = document.getElementById(id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, []);
  const jump = (id) => document.getElementById(`sec-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  let mine = [];
  try { mine = (JSON.parse(localStorage.getItem('qk_reviews')) || []).filter((r) => r.pid === p.id); } catch {  }

  const raw = [5, 4, 3, 2, 1].map((s) => Math.exp(-((s - (p.rating + 0.35)) ** 2) / 1.1));
  const total = raw.reduce((a, b) => a + b, 0);
  const dist = raw.map((v, i) => ({ star: 5 - i, pct: Math.round((v / total) * 100) }));

  const highlights = [
    [Ico.check(16), 'Tested for everyday school, office and home use'],
    [Ico.truck(16), 'Free delivery on orders over \u20B9199'],
    [Ico.returns(16), '7-day easy returns on unused items'],
  ];
  const specs = [
    ['Category', p.category], ['Sold by', p.seller], ['Material', MATERIAL[p.kind] || 'Premium materials'],
    ['SKU', `QK-${String(p.id).padStart(4, '0')}`], ['Delivery', '2 to 4 working days'], ['Returns', '7 days, unused items'],
    ['Offers', p.tags.length ? p.tags.join(', ') : 'None right now'], ['Warranty', '6 months against defects'],
  ];

  return (
    <section className="psections">
      <nav className="psec-nav" aria-label="Product sections">
        {NAV.map(([id, l]) => <button key={id} className={active === id ? 'on' : ''} onClick={() => jump(id)}>{l}</button>)}
      </nav>

      <Reveal as="section" className="psec" id="sec-desc">
        <h2>Description</h2>
        <p className="lead">{p.desc}</p>
        <p>Made for students, parents and professionals who want stationery that feels good to use. This {p.name.toLowerCase()} is sold and packed by {p.seller}, one of our verified partner stores. QuickKart handles your order, payment, delivery and support.</p>
        <ul className="highlights">{highlights.map(([ic, t]) => <li key={t}>{ic}{t}</li>)}</ul>
      </Reveal>

      <Reveal as="section" className="psec" id="sec-details">
        <h2>Details</h2>
        <dl className="specs">{specs.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      </Reveal>

      <Reveal as="section" className="psec" id="sec-reviews">
        <h2>Reviews</h2>
        <div className="rv-summary">
          <div className="rv-score"><b>{p.rating}</b><Stars value={p.rating} size={20} /><small>{p.reviews} ratings</small></div>
          <div className="rv-bars">
            {dist.map((d) => (
              <div key={d.star} className="rv-bar"><span>{d.star} star</span><em><i style={{ '--w': `${d.pct}%` }} /></em><span>{d.pct}%</span></div>
            ))}
          </div>
        </div>
        <div className="rv-list">
          {mine.map((r) => <div className="rv mine" key={r.id}><div><b>You</b> <Stars value={r.stars} size={13} /></div><p>{r.text}</p></div>)}
          {SAMPLE_REVIEWS.map(([n, s, t, when]) => (
            <div className="rv" key={n}><div><b>{n}</b> <Stars value={s} size={13} /> <small>{when}</small></div><p>{t}</p></div>
          ))}
        </div>
      </Reveal>
    </section>
  );
}

export function RecentlyViewed({ id }) {
  const { user, products } = useStore();
  const [ids, setIds] = useState([]);

  useEffect(() => {
    if (!user) {
      setIds([]);
      return;
    }

    let list = [];

    try {
      list = JSON.parse(localStorage.getItem('qk_recent')) || [];
    } catch {
      list = [];
    }

    const next = [
      id,
      ...list.filter((x) => String(x) !== String(id)),
    ].slice(0, 8);

    localStorage.setItem('qk_recent', JSON.stringify(next));

    setIds(
      list
        .filter((x) => String(x) !== String(id))
        .slice(0, 8)
    );
  }, [id, user]);

  const items = !user
    ? []
    : ids
        .map((i) =>
          products.find((p) => String(p.id) === String(i))
        )
        .filter(Boolean);

  if (!items.length) return null;

  return (
    <section className="section">
      <SectionTitle
        link="/recently-viewed"
        linkText="See all"
      >
        Recently viewed
      </SectionTitle>

      <HScroll label="Recently viewed">
        {items.map((p, i) => (
          <ProductCard
            key={p.id}
            p={p}
            delay={i * 60}
          />
        ))}
      </HScroll>
    </section>
  );
}
const COLLECTIONS = [
  { t: 'Back to School', d: 'Bags, geometry boxes and notebooks', to: '/products?cat=school', kind: 'bag', c: '#f6c445' },
  { t: 'Art Studio', d: 'Brushes, crayons and sketchbooks', to: '/products?cat=art', kind: 'brush', c: '#ff9b6b' },
  { t: 'Work From Home', d: 'Desk organisers, lamps and planners', to: '/products?cat=desk', kind: 'lamp', c: '#9fc0d6' },
  { t: 'Festive Gifting', d: 'Hampers and gift sets', to: '/products?cat=gifting', kind: 'gift', c: '#ffb3d9' },
  { t: 'New Arrivals', d: 'Fresh in this week', to: '/products?offer=new', kind: 'markers', c: '#b9e9f8' },
  { t: 'Bundle Offers', d: 'Save more when you buy together', to: '/products?offer=bundle', kind: 'notebooks', c: '#d8ecd2' },
];

export function Collections() {
  return (
    <Page title="Collections" sub="Hand-picked sets for every occasion.">
      <div className="coll-grid">
        {COLLECTIONS.map((c, i) => (
          <Reveal key={c.t} delay={i * 70}>
            <Link to={c.to} className="coll">
              <div><ProductArt kind={c.kind} color={c.c} /></div>
              <h3>{c.t}</h3><p>{c.d}</p><span>Explore →</span>
            </Link>
          </Reveal>
        ))}
      </div>
    </Page>
  );
}

export function Track() {
  const { orders, advanceOrder } = useStore();
  const [id, setId] = useState('');
  const [res, setRes] = useState(null);
  const find = (value) => {
    const key = value.trim().replace('#', '').toLowerCase();
    setRes(orders.find((x) => x.id.toLowerCase() === key) || 'none');
  };
  const submit = (e) => { e.preventDefault(); find(id); };
  const live = res && res !== 'none' ? orders.find((o) => o.id === res.id) || res : res;
  return (
    <Page title="Track your order" sub="">
      <div className="track-hero">
        <div className="th-copy">
          <h2>Where is my parcel?</h2>
          <p>Enter your order ID to see exactly where your stationery is right now.</p>
          <form className="track-input" onSubmit={submit}>
            <input placeholder="Order ID, e.g. QK1234567" value={id} onChange={(e) => setId(e.target.value)} aria-label="Order ID" />
            <button className="btn big">Track</button>
          </form>
          {orders.length > 0 && (
            <div className="chiprow th-recent"><small>Your recent orders:</small>{orders.slice(0, 4).map((o) => <button key={o.id} onClick={() => { setId(o.id); find(o.id); }}>#{o.id}</button>)}</div>
          )}
        </div>
        <div className="th-scene" aria-hidden="true">
          <span className="cloud c1" /><span className="cloud c2" />
          <div className="th-truck"><TruckArt size={230} /></div>
          <div className="th-road" />
        </div>
      </div>
      {live === 'none' && <div className="track-miss" role="alert"><b>We could not find that order.</b> Check the ID from your confirmation and try again. Orders placed on other devices will not show up here.</div>}
      {live && live !== 'none' && <Reveal><TrackingBoard order={live} onAdvance={() => advanceOrder(live.id)} /></Reveal>}
    </Page>
  );
}

const FAQS = [
  ['Does QuickKart make or stock the products?', 'No. QuickKart is a marketplace. Products are listed, packed and sold by our partner stores, and we take care of ordering, payment, delivery and support for you.'],
  ['How long does delivery take?', 'Most orders arrive in 2–4 working days. Delivery is free on orders of ₹199 and above; otherwise a ₹40 fee applies.'],
  ['Can I return or exchange an item?', 'Yes. Unused items in original packaging can be returned within 7 days of delivery.'],
  ['Which payment methods do you accept?', 'UPI, credit and debit cards, and cash on delivery.'],
  ['How do I use a coupon?', 'Enter the code in the cart summary and tap Apply. Try QUICK10 for 10% off.'],
  ['How can I track my order?', 'Use the Track Your Order page with your order ID, or open My orders after signing in.'],
];

export function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <Page title="Frequently asked questions" sub="Quick answers to common questions.">
      <div className="faq">
        {FAQS.map(([q, a], i) => (
          <div key={q} className={`faq-item ${open === i ? 'open' : ''}`}>
            <button aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>{q}<span>{Ico.plus(18)}</span></button>
            <div className="faq-body"><p>{a}</p></div>
          </div>
        ))}
      </div>
      <p className="page-sub">Still stuck? <Link to="/contact" className="magenta">Contact us</Link></p>
    </Page>
  );
}

export function Privacy() {
  return (
    <Page title="Privacy Policy" sub="Last updated this year.">
      <div className="prose">
        <h3>What we collect</h3><p>Name, contact details and delivery address you provide, plus basic usage data to improve the site.</p>
        <h3>How we use it</h3><p>To process orders, provide support and send updates you asked for. We never sell your data.</p>
        <h3>Your choices</h3><p>You can edit your details in My account or ask us to delete them via the Contact page.</p>
      </div>
    </Page>
  );
}
export function Terms() {
  return (
    <Page title="Terms & Conditions">
      <div className="prose">
        <h3>Orders & pricing</h3><p>Prices are in INR and include applicable taxes. We may cancel an order if an item is out of stock.</p>
        <h3>Returns</h3><p>Unused items can be returned within 7 days of delivery in original packaging.</p>
        <h3>Liability</h3><p>QuickKart is not liable for delays caused by events beyond our control.</p>
      </div>
    </Page>
  );
}
