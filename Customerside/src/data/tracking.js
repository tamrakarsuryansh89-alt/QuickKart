export const STAGES = [
  { key: 'placed', label: 'Order placed', desc: 'We have received your order and passed it to the partner store.' },
  { key: 'packed', label: 'Packed', desc: 'The partner store has packed your items and a delivery partner is collecting them.' },
  { key: 'shipped', label: 'Shipped', desc: 'Your parcel has left the partner store and is on its way to you.' },
  { key: 'out', label: 'Out for delivery', desc: 'The delivery partner is nearby and will reach you today.' },
  { key: 'delivered', label: 'Delivered', desc: 'Your parcel has been delivered. We hope you enjoy it.' },
];

const HOURS = [0, 1, 6, 30, 48];
const HOUR = 36e5;

export function stageOf(o) {
  const h = (Date.now() - new Date(o.date).getTime()) / HOUR;
  const byTime = h > HOURS[4] ? 4 : h > HOURS[3] ? 3 : h > HOURS[2] ? 2 : h > 0.03 ? 1 : 0;
  return Math.max(byTime, o.demoStep || 0);
}

export function stageTimes(o, stage = stageOf(o)) {
  const base = new Date(o.date).getTime();
  return STAGES.map((_, i) => (i <= stage ? Math.min(base + HOURS[i] * HOUR, Date.now()) : null));
}

export const etaDate = (o) => new Date(new Date(o.date).getTime() + 72 * HOUR);

export const trackingNo = (o) => `QKX${String(o.id).replace(/\D/g, '').padStart(7, '0')}IN`;

const AGENTS = ['Ravi Kumar', 'Suresh Patel', 'Meena Devi'];
export function agentFor(o) {
  const n = [...String(o.id)].reduce((s, ch) => s + ch.charCodeAt(0), 0);
  return { name: AGENTS[n % AGENTS.length], phone: `+91 98765 ${String(40000 + (n * 37) % 9999).slice(-5)}` };
}

export function untilText(date) {
  const ms = date.getTime() - Date.now();
  if (ms <= 0) return 'any moment now';
  const d = Math.floor(ms / (24 * HOUR));
  const h = Math.floor((ms % (24 * HOUR)) / HOUR);
  return d > 0 ? `in ${d} day${d > 1 ? 's' : ''} ${h} hr` : `in ${h} hr`;
}
