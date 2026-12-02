import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { FILTER_CATEGORIES, PRODUCTS } from '../data/products';
import Catalog from '../components/Catalog';
import { ProductCard } from '../components/Common';
import { Page } from './Shop';

export function CategoryPage() {
  const { id } = useParams();
  const cat = FILTER_CATEGORIES.find((c) => c[0] === id);
  if (!cat) return <Navigate to="/404" replace />;
  return (
    <Page title={cat[1]} sub={`${PRODUCTS.filter((p) => p.category === id).length} products in ${cat[1]}`}>
      <div className="chiprow">
        {FILTER_CATEGORIES.map(([cid, l]) => <Link key={cid} to={`/category/${cid}`} className={cid === id ? 'on' : ''}>{l}</Link>)}
      </div>
      <Catalog presetCat={id} />
    </Page>
  );
}

const POPULAR = ['pen', 'notebook', 'crayons', 'planner', 'gift', 'lamp'];

export function SearchPage() {
  const [params] = useSearchParams();
  const q = (params.get('q') || '').trim().toLowerCase();
  const hits = PRODUCTS.filter((p) => !q || p.name.toLowerCase().includes(q) || p.category.includes(q));
  return (
    <Page title={q ? `Results for “${q}”` : 'Search'} sub={q ? `${hits.length} product${hits.length === 1 ? '' : 's'} found` : 'Type a product name in the search bar.'}>
      {hits.length ? <Catalog /> : (
        <div className="empty">
          <h3>No matches for “{q}”</h3>
          <p>Check the spelling, or try one of these popular searches:</p>
          <div className="chiprow center">{POPULAR.map((w) => <Link key={w} to={`/search?q=${w}`}>{w}</Link>)}</div>
        </div>
      )}
    </Page>
  );
}

export function NewArrivals() {
  const items = PRODUCTS.filter((p) => p.tags.includes('new'));
  return (
    <Page title="New arrivals" sub="Fresh on the shelf this week.">
      <div className="pgrid deals">{items.map((p, i) => <ProductCard key={p.id} p={p} delay={i * 50} />)}</div>
    </Page>
  );
}

export function Bestsellers() {
  const items = [...PRODUCTS].sort((a, b) => b.reviews - a.reviews).slice(0, 12);
  return (
    <Page title="Bestsellers" sub="What everyone is buying right now.">
      <div className="pgrid deals">{items.map((p, i) => <ProductCard key={p.id} p={p} delay={i * 50} />)}</div>
    </Page>
  );
}
