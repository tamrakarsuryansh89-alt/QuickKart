# QuickKart

A stationery marketplace front end built with React and Vite. It is frontend only: there is no backend, and all data (cart, wishlist, orders, accounts) is kept in the browser with `localStorage`.

QuickKart acts as a middleman. Products are listed and packed by partner stores, and QuickKart handles ordering, delivery and support.

## Run it

```
npm install
npm run dev
```

Open http://localhost:5173.

Build for production with `npm run build` and preview it with `npm run preview`.

## Demo account

- Email: `demo@quickkart.com`
- Password: `demo123`

Coupons: `QUICK10`, `WINTER15`, `KIT12`.

## Main features

- Landing page, product listing with filters and pagination, product pages with recommendations
- Cart drawer, checkout, order history, and a large delivery tracker
- Wishlist, compare, build-your-own kit, style quiz
- Account area with profile, address book and reviews
- Sign-in prompt, animated loading screen, and animated notifications

## Project layout

- `src/pages` - route pages
- `src/components` - shared UI (header, footer, carousel, tracker, prompts)
- `src/context/Store.jsx` - app state saved to `localStorage`
- `src/data` - products, coupons, quiz and tracking logic
- `public/assets` - logo and illustrations
- `public/products` - product photos from Wikimedia Commons (see the Image credits page in the app)
- `scripts/fetch-photos.ps1` - optional script that downloaded those photos
