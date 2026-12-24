import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useStore } from './context/Store';
import { Footer, Header, Toasts } from './components/Common';
import Home from './pages/Home';
import Auth from './pages/Auth';
import { Ico } from './components/Art';
import CartDrawer from './components/CartDrawer';
import Fx from './components/Fx';
import Splash from './components/Splash';
import LoginPrompt from './components/LoginPrompt';
import { Collections, Faq, Privacy, Terms, Track } from './pages/Extra';
import { Bestsellers, CategoryPage, NewArrivals, SearchPage } from './pages/Browse';
import { Addresses, Dashboard, Forgot, MyReviews, OrderDetails, Profile, Reset } from './pages/Account';
import { Credits, Returns, Shipping } from './pages/Policies';
import { BuildKit, Compare, Quiz, RecentPage } from './pages/Tools';
import { Blog, BlogPost, Careers } from './pages/Company';
import { About, Cart, Checkout, Contact, Deals, NotFound, OrderSuccess, Orders, ProductDetail, Products, Wishlist } from './pages/Shop';

function BackToTop() {
  const [show, setShow] = useState(false);
  useEffect(() => { const f = () => setShow(window.scrollY > 600); window.addEventListener('scroll', f); return () => window.removeEventListener('scroll', f); }, []);
  return <button className={`totop ${show ? 'show' : ''}`} onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Back to top">{Ico.up()}</button>;
}

function Guard({ children }) {
  const { user, authReady } = useStore();
  const { pathname, search } = useLocation();
  if (!authReady) return null;
  if (!user) return <Navigate to="/login" state={{ from: pathname + search, notice: true }} replace />;
  return children;
}

export default function App() {
  const [splash, setSplash] = useState(true);
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo({ top: 0 }); }, [pathname]);
  const bare = pathname === '/login' || pathname === '/signup';
  return (
    <>
      {splash && <Splash onDone={() => setSplash(false)} />}
      <Fx />
      {!bare && <Header />}
      <div key={pathname} className="route">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Auth mode="login" />} />
          <Route path="/signup" element={<Auth mode="signup" />} />
          <Route path="/products" element={<Products />} />
          <Route path="/product/:id" element={<ProductDetail />} />
          <Route path="/deals" element={<Deals />} />
          <Route path="/cart" element={<Guard><Cart /></Guard>} />
          <Route path="/checkout" element={<Guard><Checkout /></Guard>} />
          <Route path="/order-success/:id" element={<OrderSuccess />} />
          <Route path="/orders" element={<Guard><Orders /></Guard>} />
          <Route path="/wishlist" element={<Guard><Wishlist /></Guard>} />
          <Route path="/account" element={<Guard><Dashboard /></Guard>} />
          <Route path="/account/profile" element={<Guard><Profile /></Guard>} />
          <Route path="/account/addresses" element={<Guard><Addresses /></Guard>} />
          <Route path="/account/reviews" element={<Guard><MyReviews /></Guard>} />
          <Route path="/orders/:id" element={<Guard><OrderDetails /></Guard>} />
          <Route path="/category/:id" element={<CategoryPage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/new-arrivals" element={<NewArrivals />} />
          <Route path="/bestsellers" element={<Bestsellers />} />
          <Route path="/forgot-password" element={<Forgot />} />
          <Route path="/reset-password" element={<Reset />} />
          <Route path="/credits" element={<Credits />} />
          <Route path="/shipping" element={<Shipping />} />
          <Route path="/returns" element={<Returns />} />
          <Route path="/kit" element={<BuildKit />} />
          <Route path="/compare" element={<Compare />} />
          <Route path="/recently-viewed" element={<Guard><RecentPage /></Guard>} />
          <Route path="/quiz" element={<Quiz />} />
          <Route path="/collections" element={<Collections />} />
          <Route path="/faq" element={<Faq />} />
          <Route path="/track" element={<Track />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/blog/:slug" element={<BlogPost />} />
          <Route path="/careers" element={<Careers />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
      {!bare && <Footer />}
      <CartDrawer />
      <LoginPrompt />
      <BackToTop />
      <Toasts />
    </>
  );
}
