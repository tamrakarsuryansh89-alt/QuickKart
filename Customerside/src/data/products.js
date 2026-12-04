export const CATEGORIES = [
  { id: 'school', label: 'School supplies', cat: 'school', kind: 'bag', bg: '#f6c445' },
  { id: 'writing', label: 'Writing', cat: 'pens', kind: 'markers', bg: '#3a3a48' },
  { id: 'art', label: 'Art & Craft', cat: 'art', kind: 'brush', bg: '#ff8f5a' },
  { id: 'planners', label: 'Planners', cat: 'notebooks', kind: 'planner', bg: '#d9d4c7' },
  { id: 'desk', label: 'Desk Accessories', cat: 'desk', kind: 'lamp', bg: '#8aa3b5' },
  { id: 'office', label: 'Office', cat: 'office', kind: 'stapler', bg: '#b9c8a6' },
  { id: 'notebooks', label: 'Notebooks', cat: 'notebooks', kind: 'notebooks', bg: '#f2c4b8' },
  { id: 'pencils', label: 'Pencils', cat: 'pens', kind: 'pencils', bg: '#f4e7c8' },
  { id: 'crayons', label: 'Crayons & Colours', cat: 'art', kind: 'crayons', bg: '#cfe9f5' },
  { id: 'geometry', label: 'Geometry', cat: 'school', kind: 'ruler', bg: '#c3e6f2' },
  { id: 'organisers', label: 'Organisers', cat: 'desk', kind: 'organiser', bg: '#d6e4f0' },
  { id: 'gifting', label: 'Gift sets', cat: 'gifting', kind: 'gift', bg: '#ffb3d9' },
];
export const FILTER_CATEGORIES = [
  ['pens', 'Pens & Pencils'],
  ['notebooks', 'Notebooks'],
  ['art', 'Art & Craft'],
  ['office', 'Office'],
  ['school', 'School'],
  ['desk', 'Desk Accessories'],
  ['gifting', 'Gifting'],
];

const PHOTO_KINDS = ['pen', 'notebooks', 'crayons', 'pencils', 'markers', 'brush', 'planner', 'stapler', 'gift', 'ruler', 'eraser', 'pencilbox'];

const SELLERS = ['Paper Trail Stores', 'Inkwell & Co.', 'Colour Corner', 'Desk Depot', 'Campus Mart'];

const p = (id, name, category, price, mrp, rating, reviews, kind, color, tags = [], desc = '') => ({
  id, name, category, price, mrp, rating, reviews, kind, color, tags,
  photo: PHOTO_KINDS.includes(kind) && id % 3 !== 0 ? `/products/${kind}.jpg` : null,
  seller: SELLERS[id % SELLERS.length],
  discount: Math.round((1 - price / mrp) * 100),
  desc: desc || `${name} from one of our partner stores. Reliable quality, great value and made for everyday school, office and home use.`,
});

export const PRODUCTS = [
  p(1, 'Cartridge pen', 'pens', 85, 100, 4, 24, 'pen', '#6aa3a6', ['sale'], 'A smooth-writing cartridge pen with a slim steel grip and fast-drying blue ink. Refills available.'),
  p(2, 'Premium notebooks', 'notebooks', 250, 300, 4.5, 200, 'notebooks', '#dfb9b4', ['bundle', 'sale'], 'Set of 4 pastel A5 notebooks with 120 gsm paper that resists ink bleed.'),
  p(3, 'Crayons set', 'art', 105, 120, 4, 24, 'crayons', '#e8e8ea', ['new'], '24 vibrant wax crayons, non-toxic and tear-free wrapped for little hands.'),
  p(4, 'Pastel pencils', 'pens', 60, 75, 4, 88, 'pencils', '#ece7df', ['new']),
  p(5, 'Desk organiser', 'desk', 349, 499, 4.5, 51, 'organiser', '#c9ddea', ['sale', 'black']),
  p(6, 'Highlighter pack', 'pens', 120, 150, 3.5, 67, 'markers', '#fff2b8', ['bundle']),
  p(7, 'Spiral planner', 'notebooks', 199, 249, 4, 133, 'planner', '#f4c7d8', ['new']),
  p(8, 'Watercolor brushes', 'art', 175, 250, 4.5, 40, 'brush', '#f6d6c2', ['sale', 'black']),
  p(9, 'Mini stapler', 'office', 99, 130, 3.5, 19, 'stapler', '#d9e6cf', []),
  p(10, 'School backpack', 'school', 799, 999, 4, 310, 'bag', '#c7d3f2', ['sale']),
  p(11, 'Gift set deluxe', 'gifting', 599, 1499, 5, 92, 'gift', '#ffd1ea', ['bundle', 'sale', 'black']),
  p(12, 'LED desk lamp', 'desk', 649, 899, 4.5, 75, 'lamp', '#cfe3f0', ['new']),
  p(13, 'Gel pen combo', 'pens', 90, 100, 4, 410, 'pen', '#b7c9f0', ['bundle']),
  p(14, 'Sketchbook A4', 'art', 140, 175, 4, 58, 'notebooks', '#e7e1d0', []),
  p(15, 'Sticky notes', 'office', 45, 60, 3.5, 140, 'planner', '#fff0a8', ['sale']),
  p(16, 'Geometry box', 'school', 110, 140, 4, 99, 'ruler', '#c3e6f2', []),
  p(17, 'Festive gift hamper', 'gifting', 399, 699, 4.5, 33, 'gift', '#ffc2e0', ['bundle', 'sale', 'new']),
  p(18, 'Fine liners', 'pens', 130, 160, 4, 77, 'markers', '#d5f0e6', ['new']),
  p(19, 'File folder', 'office', 79, 99, 3.5, 22, 'planner', '#cfd8f5', []),
  p(20, 'Desk calendar', 'desk', 160, 220, 4, 36, 'organiser', '#f2dcc8', ['sale']),
  p(21, 'Colour pencils 48', 'art', 260, 320, 5, 180, 'pencils', '#fbe0e0', ['bundle']),
  p(22, 'Pencil case', 'school', 150, 190, 4, 120, 'bag', '#e0d4f7', ['new']),
  p(23, 'Washi tape set', 'gifting', 95, 120, 4.5, 64, 'gift', '#d8f0ff', ['bundle']),
  p(25, 'Eraser pack', 'school', 40, 55, 4, 210, 'eraser', '#e4f1ff', ['new']),
  p(26, 'Pencil box', 'school', 175, 220, 4.5, 140, 'pencilbox', '#e7f6fb', ['bundle']),
  p(27, 'Steel scale 30cm', 'school', 55, 70, 4, 96, 'ruler', '#f0f4d8', []),
  p(28, 'Jumbo erasers', 'school', 70, 90, 3.5, 45, 'eraser', '#ffe3f1', ['sale']),
  p(24, 'Premium fountain pen', 'pens', 449, 599, 4.5, 28, 'pen', '#9db8c9', ['black', 'sale']),
];

export const REVIEWS = [
  { name: 'Ananya P.', role: 'Parent', stars: 3, tone: 'pink', face: 'parent', text: 'Customer support helped me swap an item in my AI collection before checkout. Very smooth' },
  { name: 'Kabir R.', role: 'Student', stars: 3, tone: 'blue', face: 'student', text: 'The bundle total was cheaper than buying items separately, and checkout was quick.' },
  { name: 'Vikram J.', role: 'Remote Worker', stars: 3, tone: 'pink', face: 'remote', text: 'Ordered desk accessories for my home office. Clean design, sturdy quality, on-time delivery.' },
];
