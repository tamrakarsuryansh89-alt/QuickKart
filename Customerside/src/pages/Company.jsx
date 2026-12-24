import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useStore } from '../context/Store';
import { Ico } from '../components/Art';
import { Reveal } from '../components/Common';
import { Page, NotFound } from './Shop';

const POSTS = [
  {
    slug: 'back-to-school-checklist',
    cat: 'Guides',
    title: 'The back-to-school stationery checklist, grade by grade',
    date: 'June 2, 2025',
    read: '5 min read',
    tint: '#cdf6fd',
    excerpt: 'From first-grade pencils to college planners, here is what each grade really needs and what you can skip.',
    body: [
      'Every June the same question comes up: what do we actually need? Start with the basics that every grade uses: pencils, an eraser, a ruler, a few notebooks and a sturdy pencil box.',
      'For the early grades, soft pencils, thick crayons and a good sharpener matter most. Children are still building hand strength, so comfortable grips make a real difference.',
      'From middle school onwards, add a geometry set, highlighters and subject-wise notebooks. Colour coding each subject saves a lot of morning panic.',
      'For college and work, a planner, a good pen and a small desk organiser do more than any gadget. Buy the things you will use every day first, and add the extras later.'
    ]
  },
  {
    slug: 'choosing-the-right-notebook',
    cat: 'Tips',
    title: 'How to choose the right notebook for the way you write',
    date: 'May 20, 2025',
    read: '4 min read',
    tint: '#ffe8f8',
    excerpt: 'Ruled, squared, dotted or plain? Paper weight, binding and size all change how a notebook feels to use.',
    body: [
      'Ruled pages suit class notes. Squared pages are best for maths and diagrams. Dotted pages sit in the middle and work well for journals and planning.',
      'Check the paper weight if you use gel or fountain pens. Thin paper shows through on the back of the page, while thicker paper keeps both sides usable.',
      'Spiral binding lets a notebook lie flat, which is handy at a desk. Stitched binding lasts longer in a school bag.',
      'When in doubt, pick a size you will actually carry. A notebook left at home does not get written in.'
    ]
  },
  {
    slug: 'pens-vs-pencils',
    cat: 'Tips',
    title: 'Pens, pencils and markers: which one for which job?',
    date: 'May 8, 2025',
    read: '3 min read',
    tint: '#d9f2ff',
    excerpt: 'A short guide to ball, gel and fountain pens, plus when a pencil is still the better choice.',
    body: [
      'Ball pens are reliable and dry fast, so they suit everyday writing. Gel pens give smoother lines and richer colour but can smudge for left-handed writers.',
      'Pencils are best for drawing, sums and anything you may want to correct. Choose HB for general writing and softer grades for sketching.',
      'Markers and highlighters work well for revision. Use one colour per idea so your notes stay readable.'
    ]
  },
  {
    slug: 'desk-setup-for-study',
    cat: 'Lifestyle',
    title: 'A small desk setup that helps you focus',
    date: 'April 24, 2025',
    read: '4 min read',
    tint: '#fff0fb',
    excerpt: 'You do not need a big room. A lamp, an organiser and a clear surface go a long way.',
    body: [
      'Good light comes first. A desk lamp that points at your page, not your eyes, reduces strain during long study sessions.',
      'Keep only what you are using on the desk. A pen stand, a tray for small items and one notebook open at a time keeps things calm.',
      'Add one thing you enjoy, such as a small plant or a favourite mug, so the desk feels like your own space.'
    ]
  },
  {
    slug: 'art-and-craft-at-home',
    cat: 'Ideas',
    title: 'Five easy art and craft ideas to try at home',
    date: 'April 10, 2025',
    read: '5 min read',
    tint: '#ffd8f3',
    excerpt: 'Crayons, markers and a few sheets of paper are enough for a creative weekend with kids.',
    body: [
      'Make greeting cards with folded paper and markers. They are quick to finish and make good gifts.',
      'Try nature rubbings by placing a leaf under a sheet and shading over it with a crayon.',
      'Turn old notebooks into scrapbooks. Cut out pictures, stick them in and write a short caption for each one.',
      'Paint small stones with bright colours and use them as paperweights or desk decorations.',
      'Draw a comic strip about your day. It builds drawing and storytelling skills together.'
    ]
  },
  {
    slug: 'quickkart-partner-stores',
    cat: 'Company news',
    title: 'Why QuickKart works with local partner stores',
    date: 'March 28, 2025',
    read: '3 min read',
    tint: '#e6fbff',
    excerpt: 'Our marketplace brings trusted neighbourhood shops online so you get choice, fair prices and quick delivery.',
    body: [
      'QuickKart is a marketplace. Our partner stores list, pack and sell their own products, and we look after ordering, payment, delivery and support.',
      'This lets small shops reach customers beyond their street, and it lets shoppers find a wide range in one place.',
      'We will keep adding partner stores and categories. If you run a stationery shop and would like to join, get in touch through the Contact page.'
    ]
  }
];

const BLOG_CATS = ['All', ...Array.from(new Set(POSTS.map((p) => p.cat)))];

function PostThumb({ post }) {
  return (
    <div className="bl-thumb" style={{ background: post.tint }} aria-hidden="true">
      <span>{post.cat}</span>
    </div>
  );
}

export function Blog() {
  const [cat, setCat] = useState('All');
  const list = useMemo(() => POSTS.filter((p) => cat === 'All' || p.cat === cat), [cat]);
  const [featured, ...rest] = list;
  return (
    <Page title="Blog & Insights" sub="Tips, ideas and news from the QuickKart team.">
      <div className="bl-cats" role="tablist" aria-label="Blog categories">
        {BLOG_CATS.map((c) => (
          <button key={c} role="tab" aria-selected={cat === c} className={`bl-cat ${cat === c ? 'on' : ''}`} onClick={() => setCat(c)}>{c}</button>
        ))}
      </div>
      {featured && (
        <Reveal>
          <Link to={`/blog/${featured.slug}`} className="bl-feature">
            <PostThumb post={featured} />
            <div className="bl-feature-text">
              <small>{featured.date} ┬╖ {featured.read}</small>
              <h2>{featured.title}</h2>
              <p>{featured.excerpt}</p>
              <span className="bl-more">Read article</span>
            </div>
          </Link>
        </Reveal>
      )}
      <div className="bl-grid">
        {rest.map((p, i) => (
          <Reveal key={p.slug} delay={i * 60}>
            <Link to={`/blog/${p.slug}`} className="bl-card">
              <PostThumb post={p} />
              <div className="bl-card-body">
                <small>{p.date} ┬╖ {p.read}</small>
                <h3>{p.title}</h3>
                <p>{p.excerpt}</p>
                <span className="bl-more">Read article</span>
              </div>
            </Link>
          </Reveal>
        ))}
      </div>
    </Page>
  );
}

export function BlogPost() {
  const { slug } = useParams();
  const post = POSTS.find((p) => p.slug === slug);
  if (!post) return <NotFound />;
  const more = POSTS.filter((p) => p.slug !== slug).slice(0, 3);
  return (
    <Page title={post.title}>
      <article className="bl-article">
        <p className="bl-meta"><b>{post.cat}</b> ┬╖ {post.date} ┬╖ {post.read}</p>
        <PostThumb post={post} />
        <div className="prose">
          {post.body.map((t, i) => <p key={i}>{t}</p>)}
        </div>
        <p><Link to="/blog" className="magenta">Back to all articles</Link></p>
      </article>
      <h2 className="bl-more-title">Keep reading</h2>
      <div className="bl-grid">
        {more.map((p) => (
          <Link key={p.slug} to={`/blog/${p.slug}`} className="bl-card">
            <PostThumb post={p} />
            <div className="bl-card-body"><small>{p.date}</small><h3>{p.title}</h3></div>
          </Link>
        ))}
      </div>
    </Page>
  );
}

const JOBS = [
  { id: 'fe', title: 'Frontend Developer', type: 'Full-time', place: 'Remote / Hybrid', about: 'Build fast, friendly shopping experiences with React. You will work on product pages, checkout and our mobile experience.', needs: ['2+ years with React and modern JavaScript', 'An eye for clean, responsive layouts', 'Care for accessibility and speed'] },
  { id: 'be', title: 'Backend Developer', type: 'Full-time', place: 'Hybrid', about: 'Design and maintain the services behind orders, payments and inventory so they stay fast and reliable.', needs: ['2+ years with Java or a similar backend language', 'Experience with REST APIs and databases', 'Comfort debugging production issues'] },
  { id: 'pm', title: 'Partner Success Associate', type: 'Full-time', place: 'On-site', about: 'Onboard and support our partner stores, helping them list products, manage stock and grow sales.', needs: ['Good communication in English and one regional language', 'Patience and a problem-solving mindset', 'Interest in retail and e-commerce'] },
  { id: 'cs', title: 'Customer Support Executive', type: 'Full-time', place: 'Remote', about: 'Help shoppers with orders, deliveries and returns, and turn tricky situations into happy ones.', needs: ['Clear, kind written and spoken communication', 'Ability to handle several chats at once', 'Willingness to work in shifts'] },
  { id: 'in1', title: 'Marketing Intern', type: 'Internship ┬╖ 3 months', place: 'Remote', about: 'Help plan campaigns, write blog posts and social content, and learn how a growing brand finds its customers.', needs: ['Currently studying or recently graduated', 'Good writing skills', 'Curiosity about social media and design tools'] },
  { id: 'in2', title: 'Software Engineering Intern', type: 'Internship ┬╖ 6 months', place: 'Hybrid', about: 'Work with our engineers on real features, from small fixes to new pages, with regular mentoring.', needs: ['Basics of JavaScript or Java', 'Willingness to learn and ask questions', 'A small project or GitHub profile is a plus'] }
];

const PERKS = [
  ['Flexible work', 'Remote and hybrid options for most roles.'],
  ['Learn and grow', 'Mentoring, learning time and real responsibility from day one.'],
  ['Friendly team', 'Small teams, open conversations and ideas that get heard.'],
  ['Staff discount', 'Special prices on everything in the QuickKart store.']
];

export function Careers() {
  const { toast } = useStore();
  const [open, setOpen] = useState(null);
  const [filter, setFilter] = useState('All');
  const blank = { name: '', email: '', phone: '', role: '', link: '', msg: '' };
  const [f, setF] = useState(blank);
  const [err, setErr] = useState({});
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setErr({ ...err, [k]: '' }); };
  const shown = JOBS.filter((j) => filter === 'All' || (filter === 'Internships' ? j.type.startsWith('Internship') : !j.type.startsWith('Internship')));

  const apply = (job) => {
    setF((x) => ({ ...x, role: job.title }));
    document.getElementById('apply')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const submit = (e) => {
    e.preventDefault();
    const x = {};
    if (f.name.trim().length < 2) x.name = 'Please enter your name';
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) x.email = 'Enter a valid email address';
    if (f.phone && !/^[6-9]\d{9}$/.test(f.phone.trim())) x.phone = 'Enter a 10-digit mobile number';
    if (!f.role) x.role = 'Please choose a role';
    if (f.msg.trim().length < 10) x.msg = 'Tell us a little about yourself (at least 10 characters)';
    setErr(x);
    if (Object.keys(x).length) return;
    toast('Application received. We will get back to you soon');
    setF(blank);
  };

  return (
    <Page title="Careers" sub="Join us in making stationery shopping simple and fun.">
      <Reveal>
        <section className="cr-hero">
          <div>
            <h2>Build QuickKart with us</h2>
            <p>We are a small, growing team connecting local stationery stores with students, parents and offices across India. Come and help us grow.</p>
            <a href="#openings" className="btn big">See open roles</a>
          </div>
          <ul className="cr-perks">
            {PERKS.map(([t, d]) => (
              <li key={t}><span>{Ico.check(16)}</span><div><b>{t}</b><small>{d}</small></div></li>
            ))}
          </ul>
        </section>
      </Reveal>

      <h2 id="openings" className="cr-title">Open positions</h2>
      <div className="bl-cats" role="tablist" aria-label="Job type">
        {['All', 'Jobs', 'Internships'].map((c) => (
          <button key={c} role="tab" aria-selected={filter === c} className={`bl-cat ${filter === c ? 'on' : ''}`} onClick={() => setFilter(c)}>{c}</button>
        ))}
      </div>
      <div className="cr-list">
        {shown.map((j) => (
          <div key={j.id} className={`cr-job ${open === j.id ? 'open' : ''}`}>
            <button className="cr-job-head" aria-expanded={open === j.id} onClick={() => setOpen(open === j.id ? null : j.id)}>
              <span><b>{j.title}</b><small>{j.type} ┬╖ {j.place}</small></span>
              <i>{Ico.plus(18)}</i>
            </button>
            <div className="cr-job-body">
              <div>
                <p>{j.about}</p>
                <h4>What we look for</h4>
                <ul>{j.needs.map((n) => <li key={n}>{n}</li>)}</ul>
                <button className="btn" onClick={() => apply(j)}>Apply for this role</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <h2 id="apply" className="cr-title">Apply online</h2>
      <form className="form-card narrow" onSubmit={submit} noValidate>
        <label className={`tf ${err.name ? 'bad' : ''}`}>Full name
          <input value={f.name} onChange={set('name')} autoComplete="name" />
          {err.name && <small role="alert">{err.name}</small>}
        </label>
        <label className={`tf ${err.email ? 'bad' : ''}`}>Email address
          <input type="email" value={f.email} onChange={set('email')} autoComplete="email" />
          {err.email && <small role="alert">{err.email}</small>}
        </label>
        <label className={`tf ${err.phone ? 'bad' : ''}`}>Mobile number (optional)
          <input type="tel" inputMode="numeric" maxLength={10} value={f.phone} onChange={set('phone')} autoComplete="tel" />
          {err.phone && <small role="alert">{err.phone}</small>}
        </label>
        <label className={`tf ${err.role ? 'bad' : ''}`}>Role
          <select value={f.role} onChange={set('role')}>
            <option value="">Choose a role</option>
            {JOBS.map((j) => <option key={j.id} value={j.title}>{j.title} ({j.type.split(' ┬╖ ')[0]})</option>)}
          </select>
          {err.role && <small role="alert">{err.role}</small>}
        </label>
        <label className="tf">Link to your resume or portfolio (optional)
          <input value={f.link} onChange={set('link')} placeholder="https://" />
        </label>
        <label className={`tf ${err.msg ? 'bad' : ''}`}>About you
          <textarea rows="5" value={f.msg} onChange={set('msg')} />
          {err.msg && <small role="alert">{err.msg}</small>}
        </label>
        <button className="btn big">Submit application</button>
      </form>
      <p className="page-sub">Questions about a role? <Link to="/contact" className="magenta">Contact us</Link></p>
    </Page>
  );
}
