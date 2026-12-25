import { useEffect, useRef, useState } from 'react';

const QUICK = ['Q', 'u', 'i', 'c', 'k'];
const KART = ['K', 'a', 'r', 't'];
const STEP = 0.18;

export default function Splash({ onDone }) {
  const [leaving, setLeaving] = useState(false);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const t1 = setTimeout(() => setLeaving(true), reduce ? 500 : 2900);
    const t2 = setTimeout(() => done.current(), reduce ? 800 : 3400);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  const letter = (ch, i, cls) => {
    const d = 0.25 + i * STEP;
    return <span key={cls + i} className={`sl ${cls}`} style={{ animationDelay: `${d}s, ${d + 0.9}s` }}>{ch}</span>;
  };

  return (
    <div className={`splash ${leaving ? 'leave' : ''}`} role="status" aria-label="Loading QuickKart">
      <span className="sp-blob b1" /><span className="sp-blob b2" />
      <div className="splash-word" aria-hidden="true">
        <span className="sp-quick">{QUICK.map((ch, i) => letter(ch, i, 'quick'))}</span>
        <span className="sp-kart">{KART.map((ch, i) => letter(ch, i + QUICK.length, 'kart'))}</span>
      </div>
      <div className="splash-lane" aria-hidden="true">
        <svg className="splash-cart" viewBox="0 0 90 60" width="90" height="60">
          <g stroke="#0b9fcf" strokeWidth="4" strokeLinecap="round" opacity=".7"><path d="M2 20h14M6 32h10M0 44h12" /></g>
          <path d="M22 10h8l7 28h30l8-22H34" fill="#ffd0ee" stroke="#ff3fae" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <circle className="sp-wheel" cx="42" cy="50" r="5" fill="#0b9fcf" /><circle className="sp-wheel" cx="64" cy="50" r="5" fill="#0b9fcf" />
        </svg>
      </div>
      <div className="splash-bar" aria-hidden="true"><i /></div>
      <p className="splash-text">Getting your stationery ready</p>
    </div>
  );
}
