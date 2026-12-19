import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useStore } from '../context/Store';
import { PRODUCTS } from '../data/products';
import { Ico, ProductArt, Stars } from '../components/Art';
import { HScroll, ProductCard, Reveal, SectionTitle, rupee } from '../components/Common';
import { QUIZ, STYLES, recommendFromQuiz } from '../data/recommend';
import { Page } from './Shop';



const SLOTS = [
  { key: 'notebook', label: 'Notebook', need: 1, ids: [2, 7, 14] },
  { key: 'pen', label: 'Pens', need: 2, ids: [1, 13, 24, 6, 18] },
  { key: 'pencil', label: 'Pencils', need: 1, ids: [4, 21] },
  { key: 'eraser', label: 'Eraser', need: 1, ids: [25, 28] },
  { key: 'box', label: 'Pencil box', need: 1, ids: [26, 22] },
];

export function BuildKit() {
  const { addToCart, toast, products = [] } = useStore();
  const byId = (id) => {
    const s = PRODUCTS.find((p) => String(p.id) === String(id));
    if (!s) return null;
    return products.find((p) => p.name?.trim().toLowerCase() === s.name.trim().toLowerCase()) || null;
  };
  const nav = useNavigate();
  const [picks, setPicks] = useState({});
  const [done, setDone] = useState(false);
  const total = SLOTS.reduce((s, sl) => s + (picks[sl.key] || []).length, 0);
  const need = SLOTS.reduce((s, sl) => s + sl.need, 0);
  const all = SLOTS.flatMap((sl) => (picks[sl.key] || []).map(byId).filter(Boolean));
  const sum = all.reduce((s, p) => s + p.price, 0);
  const pick = (sl, id) => {
    const cur = picks[sl.key] || [];
    if (sl.need === 1) return setPicks({ ...picks, [sl.key]: cur[0] === id ? [] : [id] });
    if (cur.length >= sl.need) return toast(`You already picked ${sl.need} ${sl.label.toLowerCase()}. Remove one first`);
    setPicks({ ...picks, [sl.key]: [...cur, id] });
  };
  const remove = (sl, i) => setPicks({ ...picks, [sl.key]: (picks[sl.key] || []).filter((_, x) => x !== i) });
  const add = () => { all.forEach((p) => addToCart(p)); setDone(true); };
  return (
    <Page title="Build your own kit" sub="Pick 1 notebook, 2 pens, 1 pencil, 1 eraser and a pencil box. Get 12% off the whole kit.">
      <div className="kit-progress" aria-label={`${total} of ${need} chosen`}><span style={{ width: `${(total / need) * 100}%` }} /></div>
      <div className="cart-grid">
        <div>
          {SLOTS.map((sl) => {
            const cur = picks[sl.key] || [];
            return (
              <section key={sl.key} className="kit-slot">
                <h3>{sl.label} <small className={cur.length === sl.need ? 'ok' : ''}>{cur.length}/{sl.need} {cur.length === sl.need && Ico.check(12)}</small></h3>
                <div className="kit-opts">
                  {sl.ids.map((id) => { const p = byId(id); if (!p) return null; const n = cur.filter((x) => x === id).length; return (
                    <button key={id} className={`kit-opt ${n ? 'on' : ''}`} onClick={() => pick(sl, id)} aria-pressed={!!n}>
                      <ProductArt kind={p.kind} color={p.color} photo={p.photo} /><span>{p.name}</span><b>{rupee(p.price)}</b>{n > 0 && <i>{n}</i>}
                    </button>
                  ); })}
                </div>
              </section>
            );
          })}
        </div>
        <aside className="summary">
          <h3>Your kit</h3>
          {all.length === 0 ? <p className="hint">Choose items to start.</p> : SLOTS.map((sl) => (picks[sl.key] || []).map((id, i) => {
            const product = byId(id);
            return product ? (
              <div key={sl.key + i} className="mini"><span>{product.name}</span><button className="link-btn" onClick={() => remove(sl, i)}>Remove</button></div>
            ) : null;
          }))}
          <dl><div><dt>Items total</dt><dd>{rupee(sum)}</dd></div><div className="green"><dt>Kit offer (KIT12)</dt><dd>−{rupee(Math.round(sum * 0.12))}</dd></div><div className="total"><dt>Kit price</dt><dd>{rupee(sum - Math.round(sum * 0.12))}</dd></div></dl>
          {done ? (
            <>
              <p className="save">{Ico.check(14)} Kit added. Use code <b>KIT12</b> in your cart.</p>
              <button className="btn big full" onClick={() => nav('/cart')}>Go to cart</button>
            </>
          ) : <button className="btn big full" disabled={total < need || all.length !== total} onClick={add}>{total < need ? `Choose ${need - total} more` : 'Add kit to cart'}</button>}
        </aside>
      </div>
    </Page>
  );
}

export function Compare() {
  const { products = [], compare, setCompare } = useStore();
  const items = compare
    .map((id) => products.find((p) => String(p.id) === String(id)))
    .filter(Boolean);
  const free = products.filter(
    (p) => !compare.some((id) => String(id) === String(p.id))
  );
  const rows = [
    ['Price', (p) => rupee(p.price)], ['MRP', (p) => rupee(p.mrp)], ['Discount', (p) => `${Number(p.discount || 0)}%`],
    ['Rating', (p) => <><Stars value={Number(p.rating || 0)} size={13} /> {Number(p.rating || 0)}</>], ['Reviews', (p) => Number(p.reviews || 0)], ['Category', (p) => p.categoryLabel || p.category || '–'],
    ['Offers', (p) => (Array.isArray(p.tags) && p.tags.length ? p.tags.join(', ') : '–')], ['Delivery', () => '2–4 days'],
  ];
  return (
    <Page title="Compare products" sub="Side-by-side look at price, rating and offers (up to 3).">
      {compare.length < 3 && (
        <label className="tf narrow-sel">Add a product
          <select value="" onChange={(e) => {
            const id = e.target.value;
            if (id) setCompare([...compare, id]);
          }}><option value="">Choose…</option>{free.map((p) => <option key={p.id} value={p.id}>{p.name} ({rupee(p.price)})</option>)}</select>
        </label>
      )}
      {items.length === 0 ? <div className="empty"><h3>Nothing to compare yet</h3><p>Pick products above, or tap Compare on any product page.</p></div> : (
        <div className="table-wrap"><table className="cmp">
          <thead><tr><th />{items.map((p) => <th key={p.id}><div className="cmp-img"><ProductArt kind={p.kind} color={p.color} photo={p.photo} /></div><Link to={`/product/${p.id}`}>{p.name}</Link><button className="link-btn" onClick={() => setCompare(compare.filter((id) => String(id) !== String(p.id)))}>Remove</button></th>)}</tr></thead>
          <tbody>{rows.map(([l, fn]) => <tr key={l}><th scope="row">{l}</th>{items.map((p) => <td key={p.id}>{fn(p)}</td>)}</tr>)}</tbody>
        </table></div>
      )}
    </Page>
  );
}

export function RecentPage() {
  const { products = [] } = useStore();
  const [ids, setIds] = useState(() => { try { return JSON.parse(localStorage.getItem('qk_recent')) || []; } catch { return []; } });
  const items = ids
    .map((id) => products.find((p) => String(p.id) === String(id)))
    .filter(Boolean);
  return (
    <Page title="Recently viewed" sub="Pick up where you left off.">
      {items.length ? (<>
        <div className="pgrid deals">{items.map((p, i) => <ProductCard key={p.id} p={p} delay={i * 50} />)}</div>
        <button className="link-btn" style={{ marginTop: 20 }} onClick={() => { localStorage.removeItem('qk_recent'); setIds([]); }}>Clear history</button>
      </>) : <div className="empty"><h3>No history yet</h3><Link to="/products" className="btn big">Browse products</Link></div>}
    </Page>
  );
}

const HINTS = ['No wrong answers here.', 'Go with your gut.', 'Almost there.', 'Last one.'];

export function Quiz() {
  const { products = [] } = useStore();
  const loc = useLocation();
  const welcome = loc.state?.welcome;
  const [step, setStep] = useState(0);
  const [ans, setAns] = useState({});
  const finished = step >= QUIZ.length;

  useEffect(() => { if (finished) localStorage.setItem('qk_quiz', JSON.stringify(ans)); }, [finished, ans]);

  const choose = (k, v) => { setAns({ ...ans, [k]: v }); setTimeout(() => setStep((s) => s + 1), 260); };
  const style = finished ? STYLES[ans.vibe] : null;
  const recs = finished ? recommendFromQuiz(ans, 8, products) : [];

  return (
    <Page title="Find your stationery style" sub={welcome ? 'Welcome to QuickKart. Four quick questions and we will tailor the store to you. You can skip any time.' : 'Four quick questions. Your answers only shape what we show you.'}>
      {!finished ? (
        <div className="quiz-layout">
          <div className="quiz">
            <div className="kit-progress"><span style={{ width: `${(step / QUIZ.length) * 100}%` }} /></div>
            <div className="quiz-card" key={step}>
              <small>Question {step + 1} of {QUIZ.length}</small>
              <h2>{QUIZ[step].q}</h2>
              <div className="quiz-opts">{QUIZ[step].o.map(([v, l]) => <button key={v} className={ans[QUIZ[step].k] === v ? 'on' : ''} onClick={() => choose(QUIZ[step].k, v)}>{l}</button>)}</div>
              <div className="row left">{step > 0 && <button className="link-btn" onClick={() => setStep(step - 1)}>Back</button>}<Link to="/" className="link-btn">Skip quiz</Link></div>
            </div>
          </div>
          <div className="quiz-art" aria-hidden="true">
            <img src="/assets/quiz.svg" alt="" />
            <span className="bubble" key={step}>{HINTS[step]}</span>
          </div>
        </div>
      ) : (
        <Reveal>
          <div className="quiz-result">
            <div className="qr-copy">
              <small>Your stationery style</small>
              <h2>{style.name}</h2>
              <p>{style.blurb}</p>
              <div className="chiprow">{style.loves.map((l) => <span key={l} className="tagchip">{l}</span>)}</div>
              <p className="soft">We have saved this to your account. There is nothing to buy right now. Your picks will be on your dashboard whenever you want them.</p>
              <div className="row left">
                <Link to="/account" className="btn big">Go to my dashboard</Link>
                <Link to="/products" className="btn big ghost">Keep exploring</Link>
                <button className="link-btn" onClick={() => { setStep(0); setAns({}); }}>Retake quiz</button>
              </div>
            </div>
            <img src="/assets/quiz.svg" alt="" className="qr-art" />
          </div>
          <SectionTitle link={null}>A few ideas, just to browse</SectionTitle>
          <HScroll label="Ideas for you">{recs.map((p, i) => <ProductCard key={p.id} p={p} delay={i * 60} />)}</HScroll>
        </Reveal>
      )}
    </Page>
  );
}
