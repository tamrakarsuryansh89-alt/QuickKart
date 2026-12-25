import { PRODUCTS } from './products';

export const QUIZ = [
  { q: 'Who are you shopping for?', k: 'who', o: [['student', 'A student'], ['pro', 'Work or office'], ['creative', 'A creative soul'], ['gift', 'A gift for someone']] },
  { q: 'Pick your vibe', k: 'vibe', o: [['pastel', 'Soft pastels'], ['bold', 'Bold and bright'], ['minimal', 'Clean and minimal'], ['color', 'All the colours']] },
  { q: 'What do you reach for first?', k: 'tool', o: [['pen', 'A smooth pen'], ['pencil', 'A sharp pencil'], ['marker', 'Markers and highlighters'], ['book', 'A fresh notebook']] },
  { q: 'Your budget per item', k: 'budget', o: [['low', 'Under ₹100'], ['mid', '₹100 to ₹300'], ['high', '₹300 and above']] },
];

export const STYLES = {
  pastel: { name: 'Pastel Planner', blurb: 'You like things calm, soft and organised. A planner, a pastel pen and a tidy desk make your day.', loves: ['Planners', 'Notebooks', 'Soft colours'] },
  bold: { name: 'Bold Achiever', blurb: 'You go for strong colours and tools that make a statement. Goals are written big and underlined twice.', loves: ['Markers', 'Bright pens', 'Big goals'] },
  minimal: { name: 'Clean Minimalist', blurb: 'Fewer things, better made. You want simple lines, neutral tones and tools that just work.', loves: ['Fine pens', 'Plain notebooks', 'Tidy desks'] },
  color: { name: 'Colour Explorer', blurb: 'The more colours the better. You doodle, sketch and brighten every page you touch.', loves: ['Crayons', 'Brushes', 'Colour pencils'] },
};

const WHO = {
  student: ['school', 'pens', 'notebooks'],
  pro: ['office', 'desk', 'pens'],
  creative: ['art', 'notebooks'],
  gift: ['gifting'],
};

const TOOL_KINDS = {
  pen: ['pen'],
  pencil: ['pencils'],
  marker: ['markers'],
  book: ['notebooks', 'planner'],
};

const VIBE_KINDS = {
  pastel: ['planner', 'notebooks', 'pencils'],
  bold: ['markers', 'pen', 'stapler'],
  minimal: ['pen', 'organiser', 'lamp', 'notebooks'],
  color: ['crayons', 'brush', 'markers', 'pencils'],
};

const RANGE = {
  low: [0, 100],
  mid: [100, 300],
  high: [300, 1e9],
};

const getProducts = (products) =>
  Array.isArray(products) ? products : PRODUCTS;

const getTags = (product) =>
  Array.isArray(product?.tags) ? product.tags : [];

const getRating = (product) =>
  Number(product?.rating || 0);

const getPrice = (product) =>
  Number(product?.price || 0);

export function readQuiz() {
  try {
    const q = JSON.parse(localStorage.getItem('qk_quiz'));
    return q && q.who && q.vibe && q.tool && q.budget ? q : null;
  } catch {
    return null;
  }
}

export function recommendFromQuiz(ans, n = 8, products = PRODUCTS) {
  const catalogue = getProducts(products);
  const [lo, hi] = RANGE[ans?.budget] || [0, 1e9];

  const score = (p) => {
    const categoryMatch = WHO[ans?.who]?.includes(p.category) ? 3 : 0;
    const price = getPrice(p);
    const priceMatch = price >= lo && price <= hi ? 2 : 0;
    const toolMatch = TOOL_KINDS[ans?.tool]?.includes(p.kind) ? 2 : 0;
    const vibeMatch = VIBE_KINDS[ans?.vibe]?.includes(p.kind) ? 1.5 : 0;

    return categoryMatch + priceMatch + toolMatch + vibeMatch + getRating(p) / 5;
  };

  return [...catalogue]
    .sort((a, b) => score(b) - score(a))
    .slice(0, n);
}

export function recommendFor(p, n = 10, products = PRODUCTS) {
  const catalogue = getProducts(products);

  const score = (x) => {
    const categoryMatch = x.category === p.category ? 4 : 0;
    const kindMatch = x.kind === p.kind ? 1.5 : 0;

    const xTags = getTags(x);
    const pTags = getTags(p);

    const commonTags = xTags.filter((tag) => pTags.includes(tag)).length;

    const price = getPrice(x);
    const targetPrice = getPrice(p);

    const priceMatch =
      (1 - Math.min(1, Math.abs(price - targetPrice) / Math.max(targetPrice, 1))) * 2;

    return categoryMatch + kindMatch + commonTags + priceMatch + getRating(x) / 5;
  };

  return catalogue
    .filter((x) => String(x.id) !== String(p.id))
    .sort((a, b) => score(b) - score(a))
    .slice(0, n);
}