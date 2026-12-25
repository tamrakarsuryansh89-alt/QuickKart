import { Link } from 'react-router-dom';
import { useStore } from '../context/Store';
import {
  STAGES,
  agentFor,
  stageOf,
  stageTimes,
  trackingNo,
  isCancelled,
} from '../data/tracking';
import { Ico, Icon, ProductArt } from './Art';
import { rupee } from './Common';

const STAGE_ICONS = [
  Ico.receipt,
  Ico.box,
  Ico.truck,
  Ico.mapPin,
  Ico.home,
];

const fmt = (t) => {
  if (!t || Number.isNaN(new Date(t).getTime())) return null;

  return new Date(t).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
};

const fmtDay = (t) => {
  if (!t || Number.isNaN(new Date(t).getTime())) return null;

  return new Date(t).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
};

function paymentLabel(order) {
  const method = String(
    order.paymentMethod || order.pay || ''
  ).toUpperCase();

  const status = String(
    order.paymentStatus || ''
  ).toUpperCase();

  let methodName = 'Payment';

  if (method === 'COD') methodName = 'Cash on delivery';
  else if (method === 'RAZORPAY') methodName = 'Razorpay';
  else if (method === 'UPI') methodName = 'UPI';
  else if (method === 'CARD') methodName = 'Card';

  if (status === 'PAID') return `${methodName} · Paid`;
  if (status === 'PENDING') return `${methodName} · Payment pending`;
  if (status === 'CANCELLED') return `${methodName} · Cancelled`;

  return methodName;
}

function OrderItems({ items, products }) {
  const orderProducts = (items || [])
    .map((item) => ({
      ...item,
      p: products.find(
        (product) => String(product.id) === String(item.id)
      ),
    }))
    .filter((item) => item.p);

  if (!orderProducts.length) return null;

  return (
    <div className="tb-items">
      {orderProducts.slice(0, 5).map((item, index) => (
        <Link
          key={`${item.id}-${index}`}
          to={`/product/${item.id}`}
          title={`${item.p.name} x ${item.qty}`}
        >
          <ProductArt
            kind={item.p.kind}
            color={item.p.color}
            photo={item.p.photo}
          />
          {item.qty > 1 && <i>x{item.qty}</i>}
        </Link>
      ))}
    </div>
  );
}

export function TruckArt({ size = 80 }) {
  return (
    <svg
      viewBox="0 0 130 74"
      width={size}
      height={(size * 74) / 130}
      aria-hidden="true"
      className="truck-art"
    >
      <g
        stroke="#fff"
        strokeWidth="3"
        strokeLinecap="round"
        opacity=".8"
      >
        <path d="M2 22h14M6 34h10M0 46h12" />
      </g>

      <rect x="20" y="8" width="66" height="44" rx="7" fill="#ff8fd8" />
      <rect x="20" y="8" width="66" height="13" rx="7" fill="#ffb3e6" />

      <path
        d="M44 28h6l3 10h14l3-8"
        fill="none"
        stroke="#fff"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      <circle cx="56" cy="43" r="2.6" fill="#fff" />
      <circle cx="65" cy="43" r="2.6" fill="#fff" />

      <path d="M86 20h20l16 16v16H86z" fill="#0b9fcf" />
      <path d="M93 26h11l10 10H93z" fill="#cdf6fd" />
      <rect x="20" y="50" width="102" height="6" rx="3" fill="#0883ab" />

      {[40, 104].map((cx) => (
        <g key={cx} transform={`translate(${cx} 58)`}>
          <g className="wheel">
            <circle r="10" fill="#26566a" />
            <circle r="4.5" fill="#fff" />
            <path
              d="M-10 0h20M0 -10v20"
              stroke="#8fd3ee"
              strokeWidth="1.6"
            />
          </g>
        </g>
      ))}
    </svg>
  );
}

export default function TrackingBoard({ order, onAdvance }) {
  const { toast, products } = useStore();

  const cancelled = isCancelled(order);
  const stage = stageOf(order);
  const done = stage === STAGES.length - 1;
  const times = stageTimes(order, stage);
  const no = trackingNo(order);
  const agent = agentFor(order);

  const items = order.items || [];

  const copy = () => {
    navigator.clipboard?.writeText(no);
    toast('Tracking number copied');
  };

  const address =
    order.ship?.address ||
    order.address ||
    'Delivery address unavailable';

  const customerName =
    order.ship?.name ||
    order.customer ||
    '';

  const pincode =
    order.ship?.pin ||
    order.pincode ||
    '';

  const fullAddress = [
    customerName,
    address,
    pincode,
  ].filter(Boolean).join(', ');

  if (cancelled) {
    return (
      <section
        className="tb"
        aria-label={`Cancelled order ${order.id}`}
      >
        <div className="tb-head">
          <div className="tb-badge">
            {Ico.receipt(40)}
          </div>

          <div className="tb-title">
            <small>Order #{order.id}</small>
            <h2>Order cancelled</h2>
            <p>
              This order has been cancelled. It will not move
              through the delivery stages.
            </p>
          </div>
        </div>

        <div className="tb-grid">
          <div className="tb-card">
            <h3>Order details</h3>

            <dl className="tb-dl">
              <div>
                <dt>Order status</dt>
                <dd>Cancelled</dd>
              </div>

              <div>
                <dt>Tracking number</dt>
                <dd>
                  {no}{' '}
                  <button className="link-btn" onClick={copy}>
                    {Ico.copy(13)} Copy
                  </button>
                </dd>
              </div>

              <div>
                <dt>Payment</dt>
                <dd>{paymentLabel(order)}</dd>
              </div>

              <div>
                <dt>Order total</dt>
                <dd>{rupee(order.total)}</dd>
              </div>
            </dl>
          </div>

          <div className="tb-card">
            <h3>Order items</h3>

            <OrderItems items={items} products={products} />

            <div className="tb-actions">
              <Link to="/shop" className="btn">
                Continue shopping
              </Link>

              <Link to="/contact" className="btn ghost">
                {Icon.mail} Need help?
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const pct = (stage / (STAGES.length - 1)) * 100;
  const currentStage = STAGES[stage];

  const deliveredDate = fmtDay(
    order.deliveredAt || order.updatedAt
  );

  return (
    <section
      className={`tb ${done ? 'is-done' : ''}`}
      aria-label={`Tracking for order ${order.id}`}
    >
      <div className="tb-head">
        {done &&
          Array.from({ length: 16 }).map((_, i) => (
            <span
              key={i}
              className="confetti"
              style={{
                left: `${(i * 6.4) % 100}%`,
                animationDelay: `${(i % 6) * 0.25}s`,
                background: [
                  '#ff8fd8',
                  '#ffd34d',
                  '#4dc3ff',
                  '#6ee7a8',
                ][i % 4],
              }}
            />
          ))}

        <div className="tb-badge">
          {STAGE_ICONS[stage](40)}
        </div>

        <div className="tb-title">
          <small>Order #{order.id}</small>
          <h2>{currentStage.label}</h2>
          <p>{currentStage.desc}</p>
        </div>

        <div className="tb-eta">
          <small>
            {done ? 'Delivered on' : 'Delivery estimate'}
          </small>

          <b>
            {done
              ? deliveredDate || 'Date unavailable'
              : 'Awaiting delivery update'}
          </b>
        </div>
      </div>

      <div className="tb-road">
        <div className="tb-line">
          <i style={{ width: `${pct}%` }} />

          {!done && (
            <span
              className="tb-truck"
              style={{ left: `${pct}%` }}
            >
              <TruckArt size={92} />
            </span>
          )}
        </div>

        <ol className="tb-steps">
          {STAGES.map((item, index) => {
            const Ic = STAGE_ICONS[index];
            const completed = index < stage;
            const current = index === stage;
            const timestamp = fmt(times[index]);

            return (
              <li
                key={item.key}
                className={
                  completed
                    ? 'done'
                    : current
                      ? 'now'
                      : ''
                }
              >
                <span className="tb-node">
                  {completed || (done && current)
                    ? Ico.check(30)
                    : Ic(30)}
                </span>

                <b>{item.label}</b>

                <small>
                  {timestamp ||
                    (completed
                      ? 'Completed'
                      : current
                        ? 'Current status'
                        : 'Pending')}
                </small>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="tb-grid">
        <div className="tb-card">
          <h3>Tracking history</h3>

          <ol className="tb-time">
            {STAGES.map((item, index) => ({
              item,
              index,
            }))
              .filter(({ index }) => index <= stage)
              .reverse()
              .map(({ item, index }) => (
                <li
                  key={item.key}
                  className={index === stage ? 'now' : ''}
                >
                  <span className="dot">
                    {Ico.check(12)}
                  </span>

                  <div>
                    <b>{item.label}</b>
                    <p>{item.desc}</p>

                    <small>
                      {fmt(times[index]) ||
                        (index === stage
                          ? 'Current status'
                          : 'Completed')}
                    </small>
                  </div>
                </li>
              ))}
          </ol>

          {!done && (
            <p className="tb-next">
              Next:{' '}
              <b>{STAGES[stage + 1]?.label || 'Awaiting update'}</b>
            </p>
          )}
        </div>

        <div className="tb-card">
          <h3>Delivery details</h3>

          <dl className="tb-dl">
            <div>
              <dt>Tracking number</dt>
              <dd>
                {no}{' '}
                <button className="link-btn" onClick={copy}>
                  {Ico.copy(13)} Copy
                </button>
              </dd>
            </div>

            <div>
              <dt>Delivery partner</dt>
              <dd>QuickKart delivery team</dd>
            </div>

            <div>
              <dt>Ship to</dt>
              <dd>{fullAddress}</dd>
            </div>

            <div>
              <dt>Payment</dt>
              <dd>
                {paymentLabel(order)} · {rupee(order.total)}
              </dd>
            </div>
          </dl>

          {stage === 3 && agent.phone && (
            <a
              className="tb-agent"
              href={`tel:${agent.phone.replace(/\s/g, '')}`}
            >
              <span>{Ico.phone(20)}</span>

              <div>
                <b>{agent.name}</b>
                <small>
                  Your delivery partner · {agent.phone}
                </small>
              </div>
            </a>
          )}

          <OrderItems items={items} products={products} />

          <div className="tb-actions">
            {done ? (
              <Link to="/account/reviews" className="btn">
                Rate your products
              </Link>
            ) : (
              <Link to="/contact" className="btn ghost">
                {Icon.mail} Need help?
              </Link>
            )}

            {onAdvance && !done && (
              <button
                className="btn demo"
                onClick={onAdvance}
                title="Demo only"
              >
                Next stage (demo)
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}