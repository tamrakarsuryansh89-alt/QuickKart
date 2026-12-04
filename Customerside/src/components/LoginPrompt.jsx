import { useEffect } from 'react';
import { useStore } from '../context/Store';
import { Ico, ProductArt } from './Art';
import { rupee } from './Common';

const PERKS = ['Cart saved for later', 'Track every order', 'Member-only deals'];

export default function LoginPrompt() {
  const { prompt, closePrompt, goAuth } = useStore();
  useEffect(() => {
    if (!prompt) return undefined;
    const onKey = (e) => e.key === 'Escape' && closePrompt();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [prompt, closePrompt]);
  if (!prompt) return null;
  const p = prompt.product;
  const verb = prompt.pending?.type === 'wish' ? 'save it' : prompt.pending ? 'add it' : 'continue';
  return (
    <>
      <div className="lp-scrim" onClick={closePrompt} />
      <div className="lp" role="dialog" aria-modal="true" aria-labelledby="lp-title">
        <span className="lp-dot d1" /><span className="lp-dot d2" /><span className="lp-dot d3" /><span className="lp-dot d4" />
        <div className="lp-badge" aria-hidden="true"><ProductArt kind="bag" color="#ffd4f4" /></div>
        <button className="lp-close" onClick={closePrompt} aria-label="Close">{Ico.close(16)}</button>
        <h2 id="lp-title">{prompt.title}</h2>
        <p>{prompt.text}</p>
        {p && (
          <div className="lp-prod">
            <span className="lp-thumb"><ProductArt kind={p.kind} color={p.color} photo={p.photo} /></span>
            <span><b>{p.name}</b><small>{rupee(p.price)}</small></span>
          </div>
        )}
        <ul className="lp-perks">{PERKS.map((t) => <li key={t}>{Ico.check(12)} {t}</li>)}</ul>
        <button className="btn big full" autoFocus onClick={() => goAuth('/login')}>Sign in to {verb}</button>
        <button className="btn big full ghost" onClick={() => goAuth('/signup')}>Create a free account</button>
        <button className="link-btn lp-later" onClick={closePrompt}>Maybe later</button>
      </div>
    </>
  );
}
