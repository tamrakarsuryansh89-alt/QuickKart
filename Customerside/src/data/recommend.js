import { PRODUCTS } from './products';

export const QUIZ = [
  { q: 'Who are you shopping for?', k: 'who', o: [['student', 'A student'], ['pro', 'Work or office'], ['creative', 'A creative soul'], ['gift', 'A gift for someone']] },
  { q: 'Pick your vibe', k: 'vibe', o: [['pastel', 'Soft pastels'], ['bold', 'Bold and bright'], ['minimal', 'Clean and minimal'], ['color', 'All the colours']] },
  { q: 'What do you reach for first?', k: 'tool', o: [['pen', 'A smooth pen'], ['pencil', 'A sharp pencil'], ['marker', 'Markers and highlighters'], ['book', 'A fresh notebook']] },
  { q: 'Your budget per item', k: 'budget', o: [['low', 'Under \u20B9100'], ['mid', '\u20B9100 to \u20B9300'], ['high', '\u20B9300 and above']] },
];

export const STYLES = {
  pastel: { name: 'Pastel Planner', blurb: 'You like things calm, soft and organised. A planner, a pastel pen and a tidy desk make your day.', loves: ['Planners', 'Notebooks', 'Soft colours'] },
  bold: { name: 'Bold Achiever', blurb: 'You go for strong colours and tools that make a statement. Goals are written big and underlined twice.', loves: ['Markers', 'Bright pens', 'Big goals'] },
  minimal: { name: 'Clean Minimalist', blurb: 'Fewer things, better made. You want simple lines, neutral tones and tools that just work.', loves: ['Fine pens', 'Plain notebooks', 'Tidy desks'] },
  color: { name: 'Colour Explorer', blurb: 'The more colours the better. You doodle, sketch and brighten every page you touch.', loves: ['Crayons', 'Brushes', 'Colour pencils'] },
};

const WHO = { student: ['school', 'pens', 'notebooks'], pro: ['office', 'desk', 'pens'], creative: ['art', 'notebooks'], gift: ['gifting'] };
const TOOL_KINDS = { pen: ['pen'], pencil: ['pencils'], marker: ['markers'], book: ['notebooks', 'planner'] };
const VIBE_KINDS = {
  pastel: ['planner', 'notebooks', 'pencils'],
  bold: ['markers', 'pen', 'stapler'],
  minimal: ['pen', 'organiser', 'lamp', 'notebooks'],
  color: ['crayons', 'brush', 'markers', 'pencils'],
};
const RANGE = { low: [0, 100], mid: [100, 300], high: [300, 1e9] };

export function readQuiz() {
  try {
    const q = JSON.parse(localStorage.getItem('qk_quiz'));
    return q && q.who && q.vibe && q.tool && q.budget ? q : null;
  } catch { return null; }
}

export function recommendFromQuiz(ans, n = 8) {
  const [lo, hi] = RANGE[ans.budget] || [0, 1e9];
  const score = (p) =>
    (WHO[ans.who]?.includes(p.category) ? 3 : 0) +
    (p.price >= lo && p.price <= hi ? 2 : 0) +
    (TOOL_KINDS[ans.tool]?.includes(p.kind) ? 2 : 0) +
    (VIBE_KINDS[ans.vibe]?.includes(p.kind) ? 1.5 : 0) +
    p.rating / 5;
  return [...PRODUCTS].sort((a, b) => score(b) - score(a)).slice(0, n);
}

export function recommendFor(p, n = 10) {
  const score = (x) =>
    (x.category === p.category ? 4 : 0) +
    (x.kind === p.kind ? 1.5 : 0) +
    x.tags.filter((t) => p.tags.includes(t)).length +
    (1 - Math.min(1, Math.abs(x.price - p.price) / Math.max(p.price, 1))) * 2 +
    x.rating / 5;
  return PRODUCTS.filter((x) => x.id !== p.id).sort((a, b) => score(b) - score(a)).slice(0, n);
}
