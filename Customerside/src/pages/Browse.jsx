
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { FILTER_CATEGORIES } from '../data/products';
import { useStore } from '../context/Store';
import Catalog from '../components/Catalog';
import { ProductCard } from '../components/Common';
import { Page } from './Shop';

const CATEGORIES = [
  ...FILTER_CATEGORIES,
  ['bundles', 'Bundles'],
  ['writing', 'Writing'],
  ['calculators', 'Calculators'],
  ['geometry', 'Geometry'],
  ['exam-gear', 'Exam Gear'],
];

const POPULAR = ['pen', 'notebook', 'crayons', 'planner', 'gift', 'lamp'];

const matchesSearch = (product, query) => {
  if (!query) return true;

  const name = (product.name || '').toLowerCase();
  const category = (product.category || '').toLowerCase();
  const categoryLabel = (product.categoryLabel || '').toLowerCase();

  return (
    name.includes(query) ||
    category.includes(query) ||
    categoryLabel.includes(query)
  );
};

export function CategoryPage() {
  const { id } = useParams();
  const { products = [], productsLoading } = useStore();

  const cat = CATEGORIES.find((c) => c[0] === id);

  if (!cat) return <Navigate to="/404" replace />;

  const count = products.filter((p) => p.category === id).length;

  return (
    <Page
      title={cat[1]}
      sub={
        productsLoading
          ? 'Loading products...'
          : `${count} products in ${cat[1]}`
      }
    >
      <div className="chiprow">
        {CATEGORIES.map(([cid, label]) => (
          <Link
            key={cid}
            to={`/category/${cid}`}
            className={cid === id ? 'on' : ''}
          >
            {label}
          </Link>
        ))}
      </div>

      <Catalog presetCat={id} />
    </Page>
  );
}

export function SearchPage() {
  const [params] = useSearchParams();
  const { products = [], productsLoading } = useStore();

  const q = (params.get('q') || '').trim().toLowerCase();

  const hits = products.filter((p) => matchesSearch(p, q));

  return (
    <Page
      title={q ? `Results for “${q}”` : 'Search'}
      sub={
        productsLoading
          ? 'Loading products...'
          : q
            ? `${hits.length} product${hits.length === 1 ? '' : 's'} found`
            : 'Type a product name in the search bar.'
      }
    >
      {productsLoading ? (
        <div className="empty">
          <h3>Loading products...</h3>
        </div>
      ) : hits.length > 0 ? (
        <Catalog />
      ) : (
        <div className="empty">
          <h3>No matches for “{q}”</h3>
          <p>
            Check the spelling, or try one of these popular searches:
          </p>

          <div className="chiprow center">
            {POPULAR.map((word) => (
              <Link key={word} to={`/search?q=${word}`}>
                {word}
              </Link>
            ))}
          </div>
        </div>
      )}
    </Page>
  );
}

export function NewArrivals() {
  const { products = [], productsLoading } = useStore();

  const items = products.filter((p) =>
    Array.isArray(p.tags) && p.tags.includes('new')
  );

  return (
    <Page
      title="New arrivals"
      sub="Fresh on the shelf this week."
    >
      {productsLoading ? (
        <div className="empty">
          <h3>Loading products...</h3>
        </div>
      ) : items.length > 0 ? (
        <div className="pgrid deals">
          {items.map((p, i) => (
            <ProductCard
              key={p.id}
              p={p}
              delay={i * 50}
            />
          ))}
        </div>
      ) : (
        <div className="empty">
          <h3>No new arrivals right now</h3>
          <p>Please check back soon.</p>
        </div>
      )}
    </Page>
  );
}

export function Bestsellers() {
  const { products = [], productsLoading } = useStore();

  const items = [...products]
    .sort(
      (a, b) =>
        Number(b.reviews || 0) - Number(a.reviews || 0) ||
        Number(b.rating || 0) - Number(a.rating || 0)
    )
    .slice(0, 12);

  return (
    <Page
      title="Bestsellers"
      sub="What everyone is buying right now."
    >
      {productsLoading ? (
        <div className="empty">
          <h3>Loading products...</h3>
        </div>
      ) : items.length > 0 ? (
        <div className="pgrid deals">
          {items.map((p, i) => (
            <ProductCard
              key={p.id}
              p={p}
              delay={i * 50}
            />
          ))}
        </div>
      ) : (
        <div className="empty">
          <h3>No products available right now</h3>
        </div>
      )}
    </Page>
  );
}
