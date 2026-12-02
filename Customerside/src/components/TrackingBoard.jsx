import { Link } from 'react-router-dom';
import { useStore } from '../context/Store';
import { PRODUCTS } from '../data/products';
import { STAGES, agentFor, etaDate, stageOf, stageTimes, trackingNo, untilText } from '../data/tracking';
import { Ico, Icon, ProductArt } from './Art';
import { rupee } from './Common';

const STAGE_ICONS = [Ico.receipt, Ico.box, Ico.truck, Ico.mapPin, Ico.home];
const fmt = (t) => new Date(t).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const fmtDay = (t) => new Date(t).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });

export function TruckArt({ size = 80 }) {
  return (
    <svg viewBox="0 0 130 74" width={size} height={(size * 74) / 130} aria-hidden="true" className="truck-art">
      <g stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".8"><path d="M2 22h14M6 34h10M0 46h12" /></g>
      <rect x="20" y="8" width="66" height="44" rx="7" fill="#ff8fd8" />
      <rect x="20" y="8" width="66" height="13" rx="7" fill="#ffb3e6" />
      <path d="M44 28h6l3 10h14l3-8" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="56" cy="43" r="2.6" fill="#fff" /><circle cx="65" cy="43" r="2.6" fill="#fff" />
      <path d="M86 20h20l16 16v16H86z" fill="#0b9fcf" />
      <path d="M93 26h11l10 10H93z" fill="#cdf6fd" />
      <rect x="20" y="50" width="102" height="6" rx="3" fill="#0883ab" />
      {[40, 104].map((cx) => (
        <g key={cx} transform={`translate(${cx} 58)`}><g className="wheel">
          <circle r="10" fill="#26566a" /><circle r="4.5" fill="#fff" /><path d="M-10 0h20M0 -10v20" stroke="#8fd3ee" strokeWidth="1.6" />
        </g></g>
      ))}
    </svg>
  );
}

export default function TrackingBoard({ order, onAdvance }) {
  const { toast } = useStore();
  const stage = stageOf(order);
  const done = stage === STAGES.length - 1;
  const times = stageTimes(order, stage);
  const eta = etaDate(order);
  const pct = (stage / (STAGES.length - 1)) * 100;
  const st = STAGES[stage];
  const StageIcon = STAGE_ICONS[stage];
  const agent = agentFor(order);
  const no = trackingNo(order);
  const items = (order.items || []).map((i) => ({ ...i, p: PRODUCTS.find((x) => x.id === i.id) })).filter((l) => l.p);
  const copy = () => { navigator.clipboard?.writeText(no); toast('Tracking number copied'); };

  return (
    <section className={`tb ${done ? 'is-done' : ''}`} aria-label={`Tracking for order ${order.id}`}>
      <div className="tb-head">
        {done && Array.from({ length: 16 }).map((_, i) => <span key={i} className="confetti" style={{ left: `${(i * 6.4) % 100}%`, animationDelay: `${(i % 6) * 0.25}s`, background: ['#ff8fd8', '#ffd34d', '#4dc3ff', '#6ee7a8'][i % 4] }} />)}
        <div className="tb-badge">{StageIcon(40)}</div>
        <div className="tb-title">
          <small>Order #{order.id}</small>
          <h2>{st.label}</h2>
          <p>{st.desc}</p>
        </div>
        <div className="tb-eta">
          <small>{done ? 'Delivered on' : 'Estimated delivery'}</small>
          <b>{fmtDay(done ? times[stage] : eta)}</b>
          {!done && <span>{untilText(eta)}</span>}
        </div>
      </div>

      <div className="tb-road">
        <div className="tb-line">
          <i style={{ width: `${pct}%` }} />
          <span className="tb-truck" style={{ left: `${pct}%` }}><TruckArt size={92} /></span>
        </div>
        <ol className="tb-steps">
          {STAGES.map((s, i) => {
            const Ic = STAGE_ICONS[i];
            return (
              <li key={s.key} className={i < stage ? 'done' : i === stage ? 'now' : ''}>
                <span className="tb-node">{i < stage || (done && i === stage) ? Ico.check(30) : Ic(30)}</span>
                <b>{s.label}</b>
                <small>{times[i] ? fmt(times[i]) : 'Pending'}</small>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="tb-grid">
        <div className="tb-card">
          <h3>Tracking history</h3>
          <ol className="tb-time">
            {STAGES.map((s, i) => ({ s, i })).filter(({ i }) => i <= stage).reverse().map(({ s, i }) => (
              <li key={s.key} className={i === stage ? 'now' : ''}>
                <span className="dot">{Ico.check(12)}</span>
                <div><b>{s.label}</b><p>{s.desc}</p><small>{fmt(times[i])}</small></div>
              </li>
            ))}
          </ol>
          {!done && <p className="tb-next">Next: <b>{STAGES[stage + 1].label}</b></p>}
        </div>

        <div className="tb-card">
          <h3>Delivery details</h3>
          <dl className="tb-dl">
            <div><dt>Tracking number</dt><dd>{no} <button className="link-btn" onClick={copy}>{Ico.copy(13)} Copy</button></dd></div>
            <div><dt>Delivery partner</dt><dd>QuickKart delivery partner</dd></div>
            <div><dt>Ship to</dt><dd>{order.ship ? `${order.ship.name}, ${order.ship.address}, ${order.ship.pin}` : 'Your saved address'}</dd></div>
            <div><dt>Payment</dt><dd>{({ upi: 'UPI', card: 'Card', cod: 'Cash on delivery' })[order.pay] || 'Paid'} · {rupee(order.total)}</dd></div>
          </dl>
          {stage === 3 && (
            <a className="tb-agent" href={`tel:${agent.phone.replace(/\s/g, '')}`}>
              <span>{Ico.phone(20)}</span><div><b>{agent.name}</b><small>Your delivery partner · {agent.phone}</small></div>
            </a>
          )}
          {items.length > 0 && (
            <div className="tb-items">{items.slice(0, 5).map((l) => <Link key={l.id} to={`/product/${l.id}`} title={`${l.p.name} x ${l.qty}`}><ProductArt kind={l.p.kind} color={l.p.color} photo={l.p.photo} />{l.qty > 1 && <i>x{l.qty}</i>}</Link>)}</div>
          )}
          <div className="tb-actions">
            {done ? <Link to="/account/reviews" className="btn">Rate your products</Link> : <Link to="/contact" className="btn ghost">{Icon.mail} Need help?</Link>}
            {onAdvance && !done && <button className="btn demo" onClick={onAdvance} title="Demo only">Next stage (demo)</button>}
          </div>
        </div>
      </div>
    </section>
  );
}
