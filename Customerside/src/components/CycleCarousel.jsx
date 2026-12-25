import { useEffect, useRef, useState } from 'react';
import { Icon } from './Art';

export default function CycleCarousel({ items, renderItem, gap = 28, label }) {
  const [order, setOrder] = useState(() => items.map((_, i) => i));
  const [shift, setShift] = useState({ x: 0, anim: false });
  const view = useRef(null);
  const track = useRef(null);
  const done = useRef(null);
  const timer = useRef(null);
  const touchX = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const metrics = () => {
    const first = track.current?.children[0];
    const vp = view.current;
    if (!first || !vp) return { step: 0, n: 1 };
    const step = first.getBoundingClientRect().width + gap;
    const fit = Math.max(1, Math.floor((vp.clientWidth + gap) / step));
    return { step, n: Math.min(Math.max(1, fit - 1), Math.max(1, items.length - 1)) };
  };

  const finish = () => {
    clearTimeout(timer.current);
    const f = done.current;
    done.current = null;
    if (f) f();
  };

  const go = (dir) => {
    if (done.current) return;
    const { step, n } = metrics();
    if (!step) return;
    const px = step * n;
    if (dir > 0) {
      setShift({ x: -px, anim: true });
      done.current = () => { setOrder((o) => [...o.slice(n), ...o.slice(0, n)]); setShift({ x: 0, anim: false }); };
    } else {
      setOrder((o) => [...o.slice(-n), ...o.slice(0, -n)]);
      setShift({ x: -px, anim: false });
      done.current = () => setShift({ x: 0, anim: false });
      requestAnimationFrame(() => requestAnimationFrame(() => setShift({ x: 0, anim: true })));
    }
    timer.current = setTimeout(finish, 750);
  };

  const onTouchEnd = (e) => {
    if (touchX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    touchX.current = null;
    if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
  };

  return (
    <div className="cc" role="region" aria-roledescription="carousel" aria-label={label}>
      <button className="carrow left" onClick={() => go(-1)} aria-label={`Previous ${label || 'items'}`}>{Icon.chevL}</button>
      <div className="cc-view" ref={view} onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }} onTouchEnd={onTouchEnd}>
        <div
          className="cc-track"
          ref={track}
          style={{ gap, transform: `translateX(${shift.x}px)`, transition: shift.anim ? 'transform .65s cubic-bezier(.2,.8,.2,1)' : 'none' }}
          onTransitionEnd={(e) => { if (e.target === e.currentTarget && e.propertyName === 'transform') finish(); }}
        >
          {[0, 1].flatMap((copy) => order.map((idx) => (
            <div key={`${copy}-${items[idx].id ?? idx}`} className="cc-item" aria-hidden={copy === 1 ? 'true' : undefined}>
              {renderItem(items[idx], { hidden: copy === 1 })}
            </div>
          )))}
        </div>
      </div>
      <button className="carrow" onClick={() => go(1)} aria-label={`Next ${label || 'items'}`}>{Icon.chevR}</button>
    </div>
  );
}
