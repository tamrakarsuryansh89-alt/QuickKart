
export const STAGES = [
  {
    key: 'placed',
    label: 'Order placed',
    desc: 'We have received your order.'
  },
  {
    key: 'packed',
    label: 'Packed',
    desc: 'Your order has been confirmed and prepared by the store.'
  },
  {
    key: 'shipped',
    label: 'Shipped',
    desc: 'Your order is on its way.'
  },
  {
    key: 'out',
    label: 'Out for delivery',
    desc: 'Your order is out for delivery.'
  },
  {
    key: 'delivered',
    label: 'Delivered',
    desc: 'Your order has been delivered.'
  },
];

const STATUS_STAGE = {
  PLACED: 0,
  CONFIRMED: 1,
  PROCESSING: 1,
  PACKED: 1,
  SHIPPED: 2,
  OUT_FOR_DELIVERY: 3,
  DELIVERED: 4,
};

export function isCancelled(order) {
  const status = String(
    order?.backendStatus || order?.status || ''
  ).toUpperCase();

  return status === 'CANCELLED';
}

export function stageOf(order) {
  if (isCancelled(order)) return -1;

  const status = String(
    order?.backendStatus || order?.status || ''
  ).toUpperCase();

  return STATUS_STAGE[status] ?? 0;
}

export function stageTimes(order, stage = stageOf(order)) {
  const times = STAGES.map(() => null);

  if (stage < 0) return times;

  const createdAt = order?.createdAt || order?.date;

  if (createdAt && !Number.isNaN(new Date(createdAt).getTime())) {
    times[0] = new Date(createdAt).getTime();
  }

  return times;
}

export function etaDate() {
  return null;
}

export const trackingNo = (order) =>
  `QKX${String(order?.id || '').replace(/\D/g, '').padStart(7, '0')}IN`;

export function agentFor() {
  return {
    name: 'QuickKart delivery team',
    phone: null,
  };
}

export function untilText(date) {
  if (!date) return 'Awaiting delivery update';

  const ms = date.getTime() - Date.now();

  if (ms <= 0) return 'Due';

  const days = Math.floor(ms / 86400000);
  const hours = Math.floor((ms % 86400000) / 3600000);

  return days > 0
    ? `in ${days} day${days > 1 ? 's' : ''} ${hours} hr`
    : `in ${hours} hr`;
}
