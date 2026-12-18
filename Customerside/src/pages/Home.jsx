import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../context/Store';
import { CATEGORIES, REVIEWS } from '../data/products';
import { Avatar, Ico, Icon, ProductArt, Stars } from '../components/Art';
import { ProductCard, Reveal, SectionTitle } from '../components/Common';
import Catalog from '../components/Catalog';
import CycleCarousel from '../components/CycleCarousel';

const Spark = ({ cls }) => (
  <svg className={`spark ${cls}`} viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0l2.2 9.8L24 12l-9.8 2.2L12 24l-2.2-9.8L0 12l9.8-2.2z" /></svg>
);
const HEAD1 = ['Everything', 'You', 'Need', 'to', 'Make'];

export function Hero() {
  const nav = useNavigate();
  const ref = useRef(null);
  const move = (e) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    el.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  };
  return (
    <section className="hero" ref={ref} onMouseMove={move}>
      <svg className="deco eraser" viewBox="0 0 60 50"><rect x="4" y="12" width="52" height="30" rx="6" fill="#8fd3ee" transform="rotate(-25 30 25)" /><rect x="4" y="12" width="22" height="30" rx="6" fill="#bde8f7" transform="rotate(-25 30 25)" /></svg>
      <svg className="deco ruler" viewBox="0 0 60 60"><path d="M8 52 L52 52 L52 8Z" fill="none" stroke="#8fd3ee" strokeWidth="5" strokeLinejoin="round" /><path d="M22 52 L52 52 L52 22Z" fill="#8fd3ee" opacity=".5" /></svg>
      <svg className="doodle d1" viewBox="0 0 24 24"><path d="M12 2l2.6 6.4L21 9l-5 4.4L17.5 20 12 16.6 6.5 20 8 13.4 3 9l6.4-.6z" fill="#fff" opacity=".8" /></svg>
      <svg className="doodle d2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="#fff" strokeWidth="3" opacity=".8" /></svg>
      <svg className="doodle d3" viewBox="0 0 24 24"><path d="M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z" fill="#ff8fd8" opacity=".7" /></svg>
      <div className="hero-text">
        <h1 className="sparkle-h">
          <Spark cls="s1" /><Spark cls="s2" /><Spark cls="s3" /><Spark cls="s4" /><Spark cls="s5" /><Spark cls="s6" />
          {HEAD1.map((w, i) => <span key={w} className="w" style={{ animationDelay: `${i * 90}ms, ${1400 + i * 200}ms` }}>{w} </span>)}<br />
          <span className="w" style={{ animationDelay: '480ms, 2400ms' }}>the </span>
          <span className="w grade" style={{ animationDelay: '570ms, 2600ms' }}>Grade..</span>
          <span className="pencil">{Ico.pencil(44)}</span>
        </h1>
        <p>From first-day essentials to exam-day favorites, get ready for every little milestone.</p>
        <button className="btn pinkbtn shiny" onClick={() => nav('/products')}><Spark cls="btn-spark" />Shop Now {Icon.arrow}</button>
        <ul className="perks">
          <li>{Ico.truck(26)} Free delivery at ₹199</li>
          <li>{Ico.deals(26)} Great deals</li>
          <li>{Ico.shield(26)} Secure payment</li>
        </ul>
      </div>
      <img className="hero-img" src="/assets/header.png" alt="Colourful pencils" />
      <svg className="wave" viewBox="0 0 1200 60" preserveAspectRatio="none"><path d="M0 30 Q200 0 400 28 T800 26 T1200 20 V60 H0Z" fill="#8fd3ee" opacity=".55" /><path d="M0 42 Q300 20 600 42 T1200 36 V60 H0Z" fill="#8fd3ee" opacity=".6" /></svg>
    </section>
  );
}
export function Categories() {
  const nav = useNavigate();
  return (
    <section className="section">
      <Reveal><SectionTitle link="/collections" linkText="View all">Shop by category</SectionTitle></Reveal>
      <div className="cats-wrap paper">
        <CycleCarousel
          label="categories"
          items={CATEGORIES}
          gap={28}
          renderItem={(c, { hidden }) => (
            <button className="cat" tabIndex={hidden ? -1 : 0} onClick={() => nav(`/category/${c.cat}`)}>
              <span className="circle"><ProductArt kind={c.kind} color={c.bg} /></span>
              <span className="cat-label">{c.label}</span>
            </button>
          )}
        />
      </div>
    </section>
  );
}
function useCountdown() {
  const target = () => { const n = new Date(); let t = new Date(n.getFullYear(), 11, 31, 23, 59, 59); if (t < n) t = new Date(n.getFullYear() + 1, 11, 31, 23, 59, 59); return t; };
  const calc = () => { const ms = Math.max(0, target() - new Date()); return { d: Math.floor(ms / 864e5), h: Math.floor(ms / 36e5) % 24, m: Math.floor(ms / 6e4) % 60 }; };
  const [t, setT] = useState(calc);
  useEffect(() => { const i = setInterval(() => setT(calc()), 30000); return () => clearInterval(i); }, []);
  return t;
}

const TICKER = ['Free gift wrap on gift sets', '60% OFF Winter Special', 'Free delivery over ₹199', 'Easy 7-day returns', 'Use code WINTER15 for 15% extra off', 'New festive arrivals every week'];

function Bauble({ x, len, color, delay }) {
  return (
    <svg className="bauble" style={{ left: x, animationDelay: delay }} width="44" height={len + 44} viewBox={`0 0 44 ${len + 44}`} aria-hidden="true">
      <line x1="22" y1="0" x2="22" y2={len} stroke="#6aa9c2" strokeWidth="1.5" />
      <rect x="17" y={len} width="10" height="7" rx="2" fill="#e5c35a" />
      <circle cx="22" cy={len + 24} r="17" fill={color} />
      <path d={`M10 ${len + 22} q12 -10 24 0`} stroke="#fff" strokeOpacity=".55" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="15" cy={len + 17} r="3" fill="#fff" fillOpacity=".7" />
    </svg>
  );
}

export function Winter() {
  const nav = useNavigate();
  const { toast } = useStore();
  const t = useCountdown();
  const [open, setOpen] = useState(false);
  const copy = () => { navigator.clipboard?.writeText('WINTER15'); toast('Code WINTER15 copied. Apply it in your cart'); };
  return (
    <section className="winter">
      <div className="winter-img"><img src="/assets/christmas.svg" alt="Christmas tree with gifts and candy cane" /></div>
      <Bauble x="30%" len={14} color="#e63946" delay="0s" />
      <Bauble x="36%" len={52} color="#ffd34d" delay="-1s" />
      <Bauble x="62%" len={30} color="#4dc3ff" delay="-2s" />
      <Bauble x="68%" len={8} color="#ff8fd8" delay="-.5s" />
      <div className="winter-text">
        <h2>Winter Special</h2>
        <i>Curated stationery gift sets</i>
        <strong>60% OFF</strong>
        <div className="winter-actions">
          <button className="btn" onClick={() => nav('/products?cat=gifting')}>Shop gift sets</button>
          <button className="btn ghost" onClick={() => nav('/kit')}>Build a kit</button>
        </div>
      </div>
      <div className={`winter-offer ${open ? 'open' : ''}`}>
        <span className="ribbon">Limited time</span>
        <p>Free gift wrap<br />on every gift set</p>
        <div className="timer" role="timer">
          <span><b>{String(t.d).padStart(2, '0')}</b>days</span>
          <span><b>{String(t.h).padStart(2, '0')}</b>hrs</span>
          <span><b>{String(t.m).padStart(2, '0')}</b>min</span>
        </div>
        {!open ? (
          <button className="surprise" onClick={() => setOpen(true)}>{Ico.gift(18)} Unwrap a surprise</button>
        ) : (
          <div className="reveal-code">
            <small>Your extra 15% off code</small>
            <button onClick={copy} aria-label="Copy code WINTER15"><b>WINTER15</b> {Ico.copy(14)}</button>
          </div>
        )}
      </div>
      <div className="ticker" aria-hidden="true">
        <div className="ticker-in">
          {[...TICKER, ...TICKER].map((x, i) => <span key={i}>{Ico.snow(14)} {x}</span>)}
        </div>
      </div>
      {Array.from({ length: 16 }).map((_, i) => (
        <span key={i} className="flake" aria-hidden style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 7) * -1.1}s`, animationDuration: `${6 + (i % 5)}s`, width: 10 + (i % 4) * 5 }}>{Ico.snow()}</span>
      ))}
    </section>
  );
}
export function Reviews() {
  return (
    <section className="section">
      <Reveal><h2 className="center magenta">What our customers are saying</h2></Reveal>
      <div className="reviews">
        {REVIEWS.map((r, i) => (
          <Reveal key={r.name} from="zoom" delay={i * 120}>
            <figure className={`review ${r.tone}`}>
              <span className="q">{Ico.quote(22)}</span>
              <blockquote>{r.text}</blockquote>
              <figcaption>
                <span className="face"><Avatar kind={r.face} /></span>
                <span className="who"><b>{r.name}, {r.role}</b><Stars value={r.stars} size={15} /></span>
              </figcaption>
            </figure>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function DiscoverSection() {
  return (
    <section className="section discover-section">
      <Reveal>
        <div className="discover-panel">
          <div className="discover-copy">
            <span className="discover-eyebrow">GET TO KNOW QUICKKART</span>
            <h2>Discover QuickKart</h2>
            <p>
              Your one-stop destination for stationery and exam essentials.
              Explore our vision, our idea, and how QuickKart makes student
              shopping easier.
            </p>
          </div>

          <div className="discover-video-wrap">
            <iframe
         src="https://www.youtube.com/embed/4nljvdghy9g"
         title="QuickKart Introduction Video"
         allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
         referrerPolicy="strict-origin-when-cross-origin"
         allowFullScreen
         loading="lazy"
         />
          </div>

          <div className="discover-actions">
            <a
              className="btn big discover-deck-btn"
              href="https://docs.google.com/presentation/d/1aXsouDBd-CHGh6fpOYp3zfeazCPOr_QZ/present"
              target="_blank"
              rel="noopener noreferrer"
            >
              Explore QuickKart Pitch Deck ↗
            </a>
            <span>Take a look at what we are building.</span>
          </div>
        </div>
      </Reveal>
    </section>
  );
}


export default function Home() {
  const { user, products = [], productsLoading } = useStore();

  const best = [...products]
    .sort(
      (a, b) =>
        Number(b.reviews || 0) - Number(a.reviews || 0) ||
        Number(b.rating || 0) - Number(a.rating || 0)
    )
    .slice(0, 5);

  return (
    <>
      <Hero />
      <Categories />
      {!user ? (
        <>
          <section className="section">
            <Reveal><SectionTitle>Bestsellers</SectionTitle></Reveal>
            {productsLoading ? (
              <div className="best paper">Loading products...</div>
            ) : (
              <div className="best paper">
                {best.map((p, i) => (
                  <ProductCard key={p.id} p={p} delay={i * 100} />
                ))}
              </div>
            )}
          </section>
          <Winter />
          <section className="collection">
            <Reveal from="left" className="col-title">
              <h2><span className="blue">Shop by</span> <span className="magenta">Collection</span></h2>
              <p>Your writing your choice</p>
            </Reveal>
            <Reveal from="right" delay={150} className="col-card">
              <div className="col-img"><ProductArt kind="planner" color="#f45b9d" /></div>
              <div className="col-copy">
                <h3>Christmas special kit<br />At just 399</h3>
                <Link to="/products?cat=gifting" className="btn ghost">Shop now</Link>
              </div>
            </Reveal>
          </section>
          <DiscoverSection />
          <Reviews />
        </>
      ) : (
        <>
          <Winter />
          <Catalog />
          <DiscoverSection />
          <Reviews />
        </>
      )}
    </>
  );
}
