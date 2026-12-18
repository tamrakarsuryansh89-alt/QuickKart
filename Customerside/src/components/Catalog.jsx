
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FILTER_CATEGORIES } from '../data/products';
import { useStore } from '../context/Store';
import { ProductCard } from './Common';
import { Ico } from './Art';

const PER_PAGE = 6;
const OFFERS = [['bundle', 'Bundle offer'], ['new', 'New arrivals'], ['sale', 'On sale'], ['black', 'Black friday']];

const empty = { cats: [], min: '', max: '', rating: 0, offers: [], discount: 0 };

export function pageList(page, total) {
  if (total <= 6) return Array.from({ length: total }, (_, i) => i + 1);
  const s = new Set([1, 2, 3, page - 1, page, page + 1, total]);
  const arr = [...s].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
  const out = [];
  arr.forEach((n, i) => {
    if (i && n - arr[i - 1] > 1) out.push('…');
    out.push(n);
  });
  return out;
}

export default function Catalog({ title, presetCat }) {
  const { products = [], productsLoading } = useStore();

  const [params] = useSearchParams();
  const q = (params.get('q') || '').toLowerCase();
  const initCat = presetCat || params.get('cat');
  const initOffer = params.get('offer');

  const [f, setF] = useState({
    ...empty,
    cats: initCat ? [initCat] : [],
    offers: initOffer ? [initOffer] : [],
  });

  const [sort, setSort] = useState(params.get('sort') || 'featured');
  const [page, setPage] = useState(1);
  const [key, setKey] = useState(0);

  const paramKey = params.toString();
  const mounted = useRef(false);

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }

    const cat = presetCat || params.get('cat');
    const offer = params.get('offer');

    setF({
      ...empty,
      cats: cat ? [cat] : [],
      offers: offer ? [offer] : [],
    });

    setSort(params.get('sort') || 'featured');
    setPage(1);
    setKey((k) => k + 1);
  }, [paramKey, presetCat]);

  const update = (patch) => {
    setF((s) => ({ ...s, ...patch }));
    setPage(1);
    setKey((k) => k + 1);
  };

  const toggle = (field, v) => {
    update({
      [field]: f[field].includes(v)
        ? f[field].filter((x) => x !== v)
        : [...f[field], v],
    });
  };

  const list = useMemo(() => {
    let r = products.filter((p) =>
      (!q || p.name.toLowerCase().includes(q) || p.category.includes(q)) &&
      (!f.cats.length || f.cats.includes(p.category)) &&
      (f.min === '' || p.price >= +f.min) &&
      (f.max === '' || p.price <= +f.max) &&
      p.rating >= f.rating &&
      (!f.offers.length || f.offers.every((o) => p.tags.includes(o))) &&
      p.discount >= f.discount
    );

    if (sort === 'low') r = [...r].sort((a, b) => a.price - b.price);
    if (sort === 'high') r = [...r].sort((a, b) => b.price - a.price);
    if (sort === 'rating') {
      r = [...r].sort(
        (a, b) => b.rating - a.rating || b.reviews - a.reviews
      );
    }

    return r;
  }, [products, f, q, sort]);

  const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
  const cur = Math.min(page, pages);
  const shown = list.slice((cur - 1) * PER_PAGE, cur * PER_PAGE);

  const chips = [
    ...f.cats.map((c) => ({
      label: FILTER_CATEGORIES.find((x) => x[0] === c)?.[1] || c,
      off: () => toggle('cats', c),
    })),
    ...(f.min !== '' || f.max !== ''
      ? [{
          label: `₹${f.min || 0} – ₹${f.max || '∞'}`,
          off: () => update({ min: '', max: '' }),
        }]
      : []),
    ...(f.rating
      ? [{
          label: `${f.rating}★ & above`,
          off: () => update({ rating: 0 }),
        }]
      : []),
    ...f.offers.map((o) => ({
      label: OFFERS.find((x) => x[0] === o)[1],
      off: () => toggle('offers', o),
    })),
    ...(f.discount
      ? [{
          label: `${f.discount}% discount`,
          off: () => update({ discount: 0 }),
        }]
      : []),
    ...(q
      ? [{
          label: `“${q}”`,
          off: () => (window.location.href = '/products'),
        }]
      : []),
  ];

  return (
    <section className="catalog" id="catalog">
      {title && <h2 className="cat-title">{title}</h2>}

      <div className="cat-grid">
        <aside className="filters" aria-label="Filters">
          <h3>Filter by Category</h3>

          {FILTER_CATEGORIES.map(([id, l]) => (
            <label key={id} className="chk">
              <input
                type="checkbox"
                checked={f.cats.includes(id)}
                onChange={() => toggle('cats', id)}
              />
              <span />
              {l}
            </label>
          ))}

          <h3 className="mt">Filter by Price</h3>
          <div className="minmax">
            <input
              type="number"
              min="0"
              placeholder="Min"
              value={f.min}
              onChange={(e) => update({ min: e.target.value })}
              aria-label="Minimum price"
            />
            <input
              type="number"
              min="0"
              placeholder="Max"
              value={f.max}
              onChange={(e) => update({ max: e.target.value })}
              aria-label="Maximum price"
            />
          </div>

          <h3 className="mt">Filter by Rating</h3>
          {[4, 3].map((r) => (
            <button
              key={r}
              className={`rate-opt ${f.rating === r ? 'active' : ''}`}
              onClick={() => update({ rating: f.rating === r ? 0 : r })}
            >
              {r}★ and above
              <span className="stars">
                {'★'.repeat(r)}
                <i>{'★'.repeat(5 - r)}</i>
              </span>
            </button>
          ))}

          <h3 className="mt">Offers</h3>
          {OFFERS.map(([id, l]) => (
            <label key={id} className="chk">
              <input
                type="checkbox"
                checked={f.offers.includes(id)}
                onChange={() => toggle('offers', id)}
              />
              <span />
              {l}
            </label>
          ))}

          <div className="disc">
            <span className="pill">
              Discount % {f.discount ? `(${f.discount}+)` : ''}
            </span>
            <input
              type="range"
              className="slider"
              style={{ '--p': `${(f.discount / 60) * 100}%` }}
              min="0"
              max="60"
              step="5"
              value={f.discount}
              onChange={(e) => update({ discount: +e.target.value })}
              aria-label="Minimum discount"
            />
          </div>
        </aside>

        <div className="results">
          <div className="active-bar">
            <span>Active Filters:</span>
            {chips.length === 0 && <em>None</em>}

            {chips.map((c) => (
              <button key={c.label} className="chip" onClick={c.off}>
                {c.label} {Ico.close(10)}
              </button>
            ))}

            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
                setKey((k) => k + 1);
              }}
              aria-label="Sort"
            >
              <option value="featured">Featured</option>
              <option value="low">Price: Low to High</option>
              <option value="high">Price: High to Low</option>
              <option value="rating">Top rated</option>
            </select>

            <button
              className="clear"
              onClick={() => {
                setF(empty);
                setPage(1);
                setKey((k) => k + 1);
              }}
            >
              Clear all
            </button>
          </div>

          {productsLoading ? (
            <div className="empty">
              <h3>Loading products...</h3>
            </div>
          ) : shown.length === 0 ? (
            <div className="empty">
              <h3>No products match these filters</h3>
              <p>Try removing a filter to see more.</p>
            </div>
          ) : (
            <div className="pgrid" key={key}>
              {shown.map((p, i) => (
                <ProductCard key={p.id} p={p} delay={i * 60} />
              ))}
            </div>
          )}

          {pages > 1 && (
            <nav className="pager" aria-label="Pagination">
              {pageList(cur, pages).map((n, i) =>
                n === '…' ? (
                  <span key={i}>…</span>
                ) : (
                  <button
                    key={n}
                    className={n === cur ? 'on' : ''}
                    onClick={() => {
                      setPage(n);
                      document
                        .getElementById('catalog')
                        ?.scrollIntoView({ behavior: 'smooth' });
                    }}
                  >
                    {n}
                  </button>
                )
              )}
            </nav>
          )}
        </div>
      </div>
    </section>
  );
}
