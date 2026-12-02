import { useState } from 'react';

const shapes = {
  pen: () => (
    <g transform="rotate(-30 100 70)">
      <rect x="20" y="62" width="160" height="14" rx="7" fill="#1d3557" />
      <rect x="20" y="62" width="40" height="14" rx="7" fill="#12233b" />
      <rect x="120" y="62" width="4" height="14" fill="#c9d6e2" />
      <path d="M180 62 L200 69 L180 76Z" fill="#c9d6e2" />
      <rect x="60" y="60" width="3" height="18" fill="#c9d6e2" />
    </g>
  ),
  notebooks: () => (
    <g>
      <rect x="40" y="30" width="80" height="100" rx="6" fill="#a8d5ba" transform="rotate(-6 80 80)" />
      <rect x="70" y="22" width="80" height="100" rx="6" fill="#f2b8a8" transform="rotate(5 110 70)" />
      <rect x="85" y="35" width="80" height="100" rx="6" fill="#cfe6d8" />
      <rect x="85" y="35" width="10" height="100" fill="#9ccbb0" />
      <circle cx="140" cy="60" r="8" fill="#fff" opacity=".6" />
    </g>
  ),
  crayons: () => (
    <g>
      {['#e63946', '#f4a261', '#f1c40f', '#7bc96f', '#2a9d8f', '#4d7cfe', '#9b5de5', '#ff6fb5'].map((c, i) => (
        <g key={c} transform={`translate(${28 + i * 17} 25)`}>
          <rect y="14" width="13" height="95" fill={c} />
          <path d="M0 14 L6.5 0 L13 14Z" fill={c} />
          <rect y="40" width="13" height="26" fill="#fff" opacity=".55" />
        </g>
      ))}
    </g>
  ),
  pencils: () => (
    <g>
      {['#f7a8c4', '#8fd0c0', '#f7d56b', '#9bb7f2', '#ff7f7f'].map((c, i) => (
        <g key={c} transform={`rotate(${-16 + i * 8} 100 70) translate(0 ${i * 4})`}>
          <rect x="30" y="50" width="130" height="12" fill={c} />
          <path d="M160 50 L186 56 L160 62Z" fill="#f1d8b0" />
          <path d="M178 54 L186 56 L178 58Z" fill="#333" />
        </g>
      ))}
    </g>
  ),
  markers: () => (
    <g>
      {['#ff4fa3', '#33c1e6', '#ffd23f', '#6ee7a8'].map((c, i) => (
        <g key={c} transform={`translate(${40 + i * 28} 20) rotate(${-8 + i * 5} 14 60)`}>
          <rect width="22" height="95" rx="6" fill="#fff" stroke="#c8d5de" />
          <rect y="0" width="22" height="30" rx="6" fill={c} />
          <rect x="6" y="95" width="10" height="15" rx="3" fill={c} />
        </g>
      ))}
    </g>
  ),
  brush: () => (
    <g transform="rotate(-35 100 70)">
      <rect x="25" y="62" width="110" height="9" rx="4" fill="#8b5a2b" />
      <rect x="135" y="58" width="22" height="17" fill="#c9ced4" />
      <path d="M157 58 Q195 66 157 75Z" fill="#ff7a59" />
    </g>
  ),
  planner: () => (
    <g>
      <rect x="55" y="18" width="95" height="115" rx="8" fill="#ff8fb8" />
      <rect x="55" y="18" width="14" height="115" fill="#e5659a" />
      {[40, 60, 80, 100].map((y) => <rect key={y} x="82" y={y} width="55" height="5" rx="2.5" fill="#fff" opacity=".7" />)}
      <path d="M120 24 l6 -8 l6 8 l-6 4z" fill="#fff" />
    </g>
  ),
  lamp: () => (
    <g>
      <ellipse cx="100" cy="132" rx="38" ry="8" fill="#6b7f92" />
      <path d="M100 130 L82 70 L125 40" stroke="#4f6477" strokeWidth="7" fill="none" strokeLinecap="round" />
      <path d="M110 28 L155 48 L135 72Z" fill="#ffd34d" />
      <path d="M135 72 L160 110 L110 110Z" fill="#fff6bf" opacity=".6" />
    </g>
  ),
  stapler: () => (
    <g>
      <rect x="40" y="85" width="130" height="30" rx="8" fill="#3d5a80" />
      <path d="M45 85 Q100 40 172 70 L170 90 L45 90Z" fill="#ee6c4d" />
      <rect x="60" y="112" width="90" height="6" rx="3" fill="#2a3f5c" />
    </g>
  ),
  bag: () => (
    <g>
      <path d="M72 50 Q100 5 128 50" stroke="#324a9b" strokeWidth="7" fill="none" />
      <rect x="50" y="45" width="100" height="95" rx="18" fill="#4b6cf0" />
      <rect x="68" y="85" width="64" height="38" rx="9" fill="#2f4bc2" />
      <rect x="92" y="95" width="16" height="6" rx="3" fill="#ffd34d" />
    </g>
  ),
  gift: () => (
    <g>
      <rect x="45" y="65" width="110" height="70" rx="6" fill="#ff6fb5" />
      <rect x="38" y="48" width="124" height="24" rx="6" fill="#ff91c8" />
      <rect x="92" y="48" width="16" height="87" fill="#ffe27a" />
      <path d="M100 48 Q70 5 66 40 Q80 50 100 48Z M100 48 Q130 5 134 40 Q120 50 100 48Z" fill="#ffe27a" />
    </g>
  ),
  organiser: () => (
    <g>
      <rect x="40" y="70" width="55" height="60" rx="6" fill="#5aa9d6" />
      <rect x="100" y="55" width="60" height="75" rx="6" fill="#7fc4e8" />
      {[60, 75, 90].map((x, i) => <rect key={x} x={x - 20 + i * 4} y={30 - i * 4} width="7" height="48" rx="3" fill={['#ff6fb5', '#ffd23f', '#6ee7a8'][i]} transform={`rotate(${-12 + i * 10} ${x} 70)`} />)}
    </g>
  ),
  eraser: () => (
    <g transform="rotate(-18 100 75)">
      <rect x="45" y="50" width="110" height="52" rx="10" fill="#ff9ccf" />
      <rect x="45" y="50" width="48" height="52" rx="10" fill="#fff" />
      <rect x="45" y="50" width="48" height="52" rx="10" fill="#7fb7ff" opacity=".35" />
      <circle cx="130" cy="76" r="7" fill="#fff" opacity=".6" />
    </g>
  ),
  pencilbox: () => (
    <g>
      <rect x="35" y="62" width="130" height="62" rx="12" fill="#6ec6e8" />
      <rect x="35" y="62" width="130" height="24" rx="10" fill="#4fb0d6" />
      <rect x="88" y="78" width="24" height="14" rx="4" fill="#ffd34d" />
      {['#ff6fb5', '#ffd23f', '#6ee7a8'].map((c, i) => <rect key={c} x={62 + i * 28} y="30" width="12" height="40" rx="3" fill={c} transform={`rotate(${-10 + i * 10} ${68 + i * 28} 70)`} />)}
    </g>
  ),
  ruler: () => (
    <g transform="rotate(-20 100 70)">
      <rect x="25" y="52" width="150" height="34" rx="4" fill="#7fd0ee" />
      {Array.from({ length: 14 }).map((_, i) => <rect key={i} x={35 + i * 10} y="52" width="2" height={i % 2 ? 9 : 15} fill="#23809f" />)}
    </g>
  ),
};

export function ProductArt({ kind, color = '#cfe8f1', className = '', photo }) {
  const [broken, setBroken] = useState(false);
  if (photo && !broken) {
    return <img className={`photo ${className}`} src={photo} alt={kind} loading="lazy" onError={() => setBroken(true)} />;
  }
  const Shape = shapes[kind] || shapes.pen;
  return (
    <svg className={className} viewBox="0 0 200 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label={kind}>
      <rect width="200" height="150" fill={color} />
      <circle cx="170" cy="20" r="40" fill="#fff" opacity=".18" />
      <ellipse cx="100" cy="140" rx="70" ry="6" fill="#000" opacity=".08" />
      <Shape />
    </svg>
  );
}
export function Stars({ value, size = 11 }) {
  return (
    <span className="stars" style={{ fontSize: size }} aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={value >= i - 0.25 ? 'on' : ''}>★</span>
      ))}
    </span>
  );
}

export const Icon = {
  search: <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>,
  heart: <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 21s-8-5.2-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 10c0 5.8-8 11-8 11z" /></svg>,
  cart: <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 4h2l2.4 11h10l2-8H6.5" /><circle cx="9" cy="19" r="1.5" /><circle cx="17" cy="19" r="1.5" /></svg>,
  pin: <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M12 2a7 7 0 00-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 00-7-7zm0 9.5A2.5 2.5 0 1112 6a2.5 2.5 0 010 5z" /></svg>,
  user: <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><circle cx="12" cy="8" r="4.5" /><path d="M3.5 21c0-4.5 4-7 8.5-7s8.5 2.5 8.5 7z" /></svg>,
  truck: <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M2 6h12v9H2zM14 9h4l3 3v3h-7z" /><circle cx="7" cy="17" r="2" /><circle cx="17" cy="17" r="2" /></svg>,
  gift: <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M3 9h18v4H3zM4 14h16v7H4zM11 9h2v12h-2z" /></svg>,
  card: <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M2 5h20v14H2z" /><path d="M2 9h20" stroke="#fff" strokeWidth="2" /></svg>,
  mail: <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></svg>,
  arrow: <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>,
  chevR: <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M9 5l7 7-7 7" /></svg>,
  chevL: <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M15 5l-7 7 7 7" /></svg>,
};

const sv = (children, size = 18, extra = {}) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...extra}>{children}</svg>
);

export const Ico = {
  pencil: (s = 28) => sv(<><path d="M4 20l1.2-4.4L16.6 4.2a2 2 0 012.8 0l1.4 1.4a2 2 0 010 2.8L9.4 19.8z" /><path d="M14.5 6.3l3.2 3.2M4 20l4.4-1.2" /></>, s),
  truck: (s = 18) => sv(<><path d="M2 6h11v10H2zM13 9h4.5l3 3.5V16H13" /><circle cx="6.5" cy="17.5" r="1.8" fill="currentColor" /><circle cx="17" cy="17.5" r="1.8" fill="currentColor" /></>, s),
  deals: (s = 18) => sv(<><path d="M3 12.5V4h8.5L21 13.5 13.5 21z" /><circle cx="7.5" cy="8.5" r="1.4" fill="currentColor" /><path d="M10.5 15.5l3-3" /></>, s),
  shield: (s = 18) => sv(<><path d="M12 3l8 3v6c0 4.5-3.2 7.8-8 9-4.8-1.2-8-4.5-8-9V6z" /><path d="M8.5 12l2.5 2.5 4.5-5" /></>, s),
  returns: (s = 18) => sv(<><path d="M4 8h11a5 5 0 010 10H8" /><path d="M7.5 4.5L4 8l3.5 3.5" /></>, s),
  lock: (s = 18) => sv(<><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 018 0v3" /></>, s),
  emptyCart: (s = 64) => sv(<><path d="M2.5 4h3l2.3 11h10.4l2-8.5H6.4" /><circle cx="9.5" cy="19.5" r="1.5" /><circle cx="17" cy="19.5" r="1.5" /><path d="M10 9.5h6" /></>, s, { strokeWidth: 1.5 }),
  heartBig: (s = 64) => sv(<path d="M12 20.5s-8-4.9-8-10.7A4.4 4.4 0 0112 7a4.4 4.4 0 018 2.8c0 5.8-8 10.7-8 10.7z" />, s, { strokeWidth: 1.5 }),
  savings: (s = 18) => sv(<><path d="M5 11a7 6 0 0114 0c0 2-1 3.3-2.5 4.2V18h-3v-1.5h-3V18h-3v-2.8C6 14.3 5 13 5 11z" /><circle cx="15" cy="10.5" r=".8" fill="currentColor" /><path d="M9 6.2a2.6 2.6 0 014-1.5" /></>, s),
  snow: (s = 16) => sv(<><path d="M12 2v20M3.4 7l17.2 10M3.4 17L20.6 7" /><path d="M9.5 3.8L12 6l2.5-2.2M9.5 20.2L12 18l2.5 2.2" /></>, s),
  quote: (s = 22) => <svg viewBox="0 0 24 24" width={s} height={s} fill="currentColor" aria-hidden="true"><path d="M4 18v-5.5C4 8 6.5 5.6 10 5v2.4c-1.8.5-2.8 1.8-2.9 3.6H10V18zM14 18v-5.5C14 8 16.5 5.6 20 5v2.4c-1.8.5-2.8 1.8-2.9 3.6H20V18z" /></svg>,
  close: (s = 14) => sv(<path d="M6 6l12 12M18 6L6 18" />, s, { strokeWidth: 2.6 }),
  check: (s = 14) => sv(<path d="M5 12.5l4.5 4.5L19 7.5" />, s, { strokeWidth: 3 }),
  plus: (s = 14) => sv(<path d="M12 5v14M5 12h14" />, s, { strokeWidth: 2.6 }),
  gift: (s = 18) => sv(<><rect x="3" y="9" width="18" height="12" rx="1.5" /><path d="M2 6h20v3H2zM12 6v15" /><path d="M12 6C9 6 7 5 7.5 3.5S11 3 12 6zM12 6c3 0 5-1 4.5-2.5S13 3 12 6z" /></>, s),
  compare: (s = 15) => sv(<><path d="M4 7h13M13 3l4 4-4 4" /><path d="M20 17H7M11 13l-4 4 4 4" /></>, s),
  receipt: (s = 24) => sv(<><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" /><path d="M9 8h6M9 12h6" /></>, s),
  box: (s = 24) => sv(<><path d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5z" /><path d="M3 7.5L12 12l9-4.5M12 12v9" /></>, s),
  mapPin: (s = 24) => sv(<><path d="M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.800 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></>, s),
  home: (s = 24) => sv(<><path d="M3 11l9-7.5L21 11" /><path d="M5.500 9.500V20h13V9.500" /><path d="M10 20v-6h4v6" /></>, s),
  phone: (s = 20) => sv(<path d="M5 4h4l2 5-2.500 1.500a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z" />, s),
  alert: (s = 18) => sv(<><path d="M12 3.5l9.5 16.5h-19z" /><path d="M12 10v4.5M12 17.4v.1" /></>, s, { strokeWidth: 2.4 }),
  info: (s = 18) => sv(<><circle cx="12" cy="12" r="9" /><path d="M12 11v5.5M12 7.8v.1" /></>, s, { strokeWidth: 2.4 }),
  clock: (s = 20) => sv(<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" /></>, s),
  copy: (s = 14) => sv(<><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V6a2 2 0 012-2h9" /></>, s),
  up: (s = 20) => sv(<path d="M12 19V5M6 11l6-6 6 6" />, s, { strokeWidth: 2.8 }),
};

export const Avatar = ({ kind }) => {
  const faces = {
    parent: (<><circle cx="24" cy="24" r="24" fill="#ffe3a6" /><path d="M8 20a16 14 0 0132 0c-3-4-8-5-16-5s-13 1-16 5z" fill="#7a4a21" /><circle cx="24" cy="26" r="11" fill="#ffc891" /><path d="M8 20c0 6 2 10 5 12V22zM40 20c0 6-2 10-5 12V22z" fill="#7a4a21" /><circle cx="20" cy="26" r="1.4" fill="#333" /><circle cx="28" cy="26" r="1.4" fill="#333" /><path d="M20.5 31q3.5 3 7 0" stroke="#c0392b" strokeWidth="1.6" fill="none" strokeLinecap="round" /></>),
    student: (<><circle cx="24" cy="24" r="24" fill="#fff3b8" /><ellipse cx="24" cy="30" rx="13" ry="11" fill="#ffd23f" /><circle cx="24" cy="19" r="10" fill="#ffd23f" /><circle cx="20.5" cy="18" r="1.6" fill="#333" /><circle cx="27.5" cy="18" r="1.6" fill="#333" /><path d="M20 22.5l4 3 4-3z" fill="#ff8a3d" /><path d="M24 9q-2-4 1-5" stroke="#f0a500" strokeWidth="2" fill="none" strokeLinecap="round" /></>),
    remote: (<><circle cx="24" cy="24" r="24" fill="#cfe8ff" /><path d="M10 44c0-9 6-13 14-13s14 4 14 13z" fill="#4b6cf0" /><circle cx="24" cy="22" r="10" fill="#f5c9a0" /><path d="M13 20a11 11 0 0122 0c-4-3-8-4-11-4s-7 1-11 4z" fill="#2b2b33" /><rect x="14" y="19" width="9" height="7" rx="3" fill="none" stroke="#2b2b33" strokeWidth="1.6" /><rect x="25" y="19" width="9" height="7" rx="3" fill="none" stroke="#2b2b33" strokeWidth="1.6" /><path d="M23 22h2" stroke="#2b2b33" strokeWidth="1.6" /><path d="M20.5 29q3.5 2.5 7 0" stroke="#a5532c" strokeWidth="1.6" fill="none" strokeLinecap="round" /></>),
  };
  return <svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true">{faces[kind]}</svg>;
};
