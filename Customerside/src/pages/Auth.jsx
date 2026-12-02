import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { readPending, useStore } from '../context/Store';
import { PRODUCTS } from '../data/products';

const getAccounts = () => { try { return JSON.parse(localStorage.getItem('qk_accounts')) || []; } catch { return []; } };
const DEMO = { id: 'demo@quickkart.com', password: 'demo123', name: 'Demo' };

const UserIcon = <svg viewBox="0 0 24 24" width="30" height="30" fill="#b9cbd6"><circle cx="12" cy="8" r="4.5" /><path d="M3.5 21c0-4.5 4-7 8.5-7s8.5 2.5 8.5 7z" /></svg>;
const LockIcon = <svg viewBox="0 0 24 24" width="30" height="30" fill="#5f8396"><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 018 0v3" fill="none" stroke="#5f8396" strokeWidth="2.4" /><circle cx="12" cy="15.5" r="1.6" fill="#fff" /></svg>;

export default function Auth({ mode }) {
  const signup = mode === 'signup';
  const { login } = useStore();
  const nav = useNavigate();
  const loc = useLocation();
  const [form, setForm] = useState({ name: '', id: '', password: '' });
  const [err, setErr] = useState({});
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const pend = readPending();
  const pendProduct = pend && PRODUCTS.find((x) => x.id === pend.id);
  const set = (k) => (e) => { setForm({ ...form, [k]: e.target.value }); setErr({ ...err, [k]: '', form: '' }); };

  const validate = () => {
    const e = {};
    if (signup && form.name.trim().length < 2) e.name = 'Please enter your name';
    if (!/^\S+@\S+\.\S+$/.test(form.id) && !/^[6-9]\d{9}$/.test(form.id)) e.id = 'Enter a valid email or 10-digit phone number';
    if (form.password.length < 6) e.password = 'Password must be at least 6 characters';
    return e;
  };

  const submit = (ev) => {
    ev.preventDefault();
    const e = validate();
    setErr(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    setTimeout(() => {
      const accounts = [DEMO, ...getAccounts()];
      if (signup) {
        if (accounts.some((a) => a.id === form.id)) { setBusy(false); return setErr({ form: 'An account with this email/phone already exists. Try signing in.' }); }
        localStorage.setItem('qk_accounts', JSON.stringify([...getAccounts(), { id: form.id, password: form.password, name: form.name.trim() }]));
        login({ id: form.id, name: form.name.trim().split(' ')[0] });
      } else {
        const a = accounts.find((x) => x.id === form.id && x.password === form.password);
        if (!a) { setBusy(false); return setErr({ form: 'Incorrect details. Try demo@quickkart.com / demo123, or create an account.' }); }
        login({ id: a.id, name: a.name });
      }
      if (signup) nav('/quiz', { replace: true, state: { welcome: true } });
      else nav(loc.state?.from || '/', { replace: true });
    }, 600);
  };

  return (
    <main className="auth">
      <div className="auth-art"><img src="/assets/login.png" alt="Stationery and a shopping bag" /></div>
      <form className="auth-form" onSubmit={submit} noValidate>
        <Link to="/"><img src="/assets/logo.png" alt="QuickKart" className="auth-logo" /></Link>
        <h1>{signup ? 'Create your account' : 'Welcome back'}</h1>
        <p>{signup ? 'Join QuickKart and get everything you need for the grade' : 'Sign in to your QuickKart account and continue shopping'}</p>
        {(loc.state?.from || pendProduct) && <div className="notice" role="status">{pendProduct ? `${signup ? 'Create an account' : 'Sign in'} and we will ${pend.type === 'wish' ? 'save' : 'add'} ${pendProduct.name} ${pend.type === 'wish' ? 'to your wishlist' : 'to your cart'} for you.` : 'Please sign in to continue.'}</div>}
        {signup && (
          <div className={`field ${err.name ? 'bad' : ''}`}>
            {UserIcon}<input placeholder="Full name" value={form.name} onChange={set('name')} aria-label="Full name" autoComplete="name" />
            {err.name && <small role="alert">{err.name}</small>}
          </div>
        )}
        <div className={`field ${err.id ? 'bad' : ''}`}>
          {UserIcon}<input placeholder="Email or phone number" value={form.id} onChange={set('id')} aria-label="Email or phone number" autoComplete="username" />
          {err.id && <small role="alert">{err.id}</small>}
        </div>
        <div className={`field ${err.password ? 'bad' : ''}`}>
          {LockIcon}<input type={show ? 'text' : 'password'} placeholder="Password" value={form.password} onChange={set('password')} aria-label="Password" autoComplete={signup ? 'new-password' : 'current-password'} />
          <button type="button" className="eye" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button>
          {err.password && <small role="alert">{err.password}</small>}
        </div>
        {!signup && <Link to="/forgot-password" className="forgot">Forget Password</Link>}
        {err.form && <div className="form-err" role="alert">{err.form}</div>}
        <button className="btn big" disabled={busy}>{busy ? 'Please wait…' : signup ? 'Sign up' : 'Sign in'}</button>
        <p className="switch">
          {signup ? <>Already have an account? <Link to="/login" state={loc.state}>Sign in</Link></> : <>New to QuickKart? <Link to="/signup" state={loc.state}>Create an account</Link></>}
        </p>
      </form>
    </main>
  );
}
