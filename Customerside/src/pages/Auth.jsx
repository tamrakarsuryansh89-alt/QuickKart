import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { readPending, useStore } from '../context/Store';
import { apiRequest, setAccessToken, storeRefreshToken } from '../lib/api';

const UserIcon = (
  <svg viewBox="0 0 24 24" width="30" height="30" fill="#b9cbd6">
    <circle cx="12" cy="8" r="4.5" />
    <path d="M3.5 21c0-4.5 4-7 8.5-7s8.5 2.5 8.5 7z" />
  </svg>
);

const LockIcon = (
  <svg viewBox="0 0 24 24" width="30" height="30" fill="#5f8396">
    <rect x="4" y="10" width="16" height="11" rx="2" />
    <path d="M8 10V7a4 4 0 018 0v3" fill="none" stroke="#5f8396" strokeWidth="2.4" />
    <circle cx="12" cy="15.5" r="1.6" fill="#fff" />
  </svg>
);

export default function Auth({ mode }) {
  const signup = mode === 'signup';
  const { login, products } = useStore();
  const nav = useNavigate();
  const loc = useLocation();

  const [form, setForm] = useState({
    name: '',
    id: '',
    password: '',
  });

  const [err, setErr] = useState({});
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  const pend = readPending();

  const pendProduct = pend
    ? products.find((x) => String(x.id) === String(pend.id))
    : null;

  const set = (k) => (e) => {
    setForm({ ...form, [k]: e.target.value });
    setErr({ ...err, [k]: '', form: '' });
  };

  const validate = () => {
    const e = {};

    if (signup && form.name.trim().length < 2) {
      e.name = 'Please enter your name';
    }

    if (!/^\S+@\S+\.\S+$/.test(form.id.trim())) {
      e.id = 'Enter a valid email address';
    }

    if (signup && form.password.length < 8) {
      e.password = 'Password must be at least 8 characters';
    }

    if (!signup && !form.password) {
      e.password = 'Please enter your password';
    }

    return e;
  };

  const submit = async (ev) => {
    ev.preventDefault();

    const errors = validate();
    setErr(errors);

    if (Object.keys(errors).length) return;

    setBusy(true);

    try {
      const endpoint = signup ? '/auth/register' : '/auth/login';

      const payload = signup
        ? {
            name: form.name.trim(),
            email: form.id.trim().toLowerCase(),
            password: form.password,
          }
        : {
            email: form.id.trim().toLowerCase(),
            password: form.password,
          };

      const response = await apiRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (!response?.token || !response?.refreshToken) {
        throw new Error('Authentication failed. Please try again.');
      }

      setAccessToken(response.token);
      storeRefreshToken(response.refreshToken);

      login({
        id: response.id,
        email: response.email,
        name: response.name,
        role: response.role,
      });

      if (signup) {
        nav('/quiz', {
          replace: true,
          state: { welcome: true },
        });
      } else {
        nav(loc.state?.from || '/', { replace: true });
      }
    } catch (error) {
      setErr({
        form: error.message || 'Something went wrong. Please try again.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth">
      <div className="auth-art">
        <img src="/assets/login.png" alt="Stationery and a shopping bag" />
      </div>

      <form className="auth-form" onSubmit={submit} noValidate>
        <Link to="/">
          <img src="/assets/logo.png" alt="QuickKart" className="auth-logo" />
        </Link>

        <h1>{signup ? 'Create your account' : 'Welcome back'}</h1>

        <p>
          {signup
            ? 'Join QuickKart and get everything you need for the grade'
            : 'Sign in to your QuickKart account and continue shopping'}
        </p>

        {(loc.state?.from || pendProduct) && (
          <div className="notice" role="status">
            {pendProduct
              ? `${signup ? 'Create an account' : 'Sign in'} and we will ${
                  pend.type === 'wish' ? 'save' : 'add'
                } ${pendProduct.name} ${
                  pend.type === 'wish' ? 'to your wishlist' : 'to your cart'
                } for you.`
              : 'Please sign in to continue.'}
          </div>
        )}

        {signup && (
          <div className={`field ${err.name ? 'bad' : ''}`}>
            {UserIcon}
            <input
              placeholder="Full name"
              value={form.name}
              onChange={set('name')}
              aria-label="Full name"
              autoComplete="name"
            />
            {err.name && <small role="alert">{err.name}</small>}
          </div>
        )}

        <div className={`field ${err.id ? 'bad' : ''}`}>
          {UserIcon}
          <input
            placeholder="Email address"
            value={form.id}
            onChange={set('id')}
            aria-label="Email address"
            autoComplete="username"
            type="email"
          />
          {err.id && <small role="alert">{err.id}</small>}
        </div>

        <div className={`field ${err.password ? 'bad' : ''}`}>
          {LockIcon}
          <input
            type={show ? 'text' : 'password'}
            placeholder="Password"
            value={form.password}
            onChange={set('password')}
            aria-label="Password"
            autoComplete={signup ? 'new-password' : 'current-password'}
          />

          <button
            type="button"
            className="eye"
            onClick={() => setShow(!show)}
          >
            {show ? 'Hide' : 'Show'}
          </button>

          {err.password && <small role="alert">{err.password}</small>}
        </div>

        {!signup && (
          <Link to="/forgot-password" className="forgot">
            Forget Password
          </Link>
        )}

        {err.form && (
          <div className="form-err" role="alert">
            {err.form}
          </div>
        )}

        <button className="btn big" disabled={busy}>
          {busy
            ? 'Please wait...'
            : signup
              ? 'Sign up'
              : 'Sign in'}
        </button>

        <p className="switch">
          {signup ? (
            <>
              Already have an account?{' '}
              <Link to="/login" state={loc.state}>
                Sign in
              </Link>
            </>
          ) : (
            <>
              New to QuickKart?{' '}
              <Link to="/signup" state={loc.state}>
                Create an account
              </Link>
            </>
          )}
        </p>
      </form>
    </main>
  );
}