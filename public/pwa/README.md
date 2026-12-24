# QuickKart — Campus Essentials (PWA)

Student-focused quick-commerce for stationery and campus essentials, Blinkit-style.
**Motto:** Last moment? One kit, sab kuch ready!

This is a Progressive Web App (PWA): it installs on the home screen from the
browser — no Play Store needed — and works offline after the first visit.

> **Note:** This is the app-interface/demo build. Catalogue, cart, kit builder
> and checkout run in the browser with demo data; no real orders or payments
> are processed here. Real orders happen on https://quickkart.cv/

## Features

- Home, Products, Deals, Collections, Build Your Kit, Cart, Checkout,
  Track Order, About, Contact, FAQ
- Search, category/price/rating/discount filters, sorting, wishlist
- Build Your Kit with code **KIT12** (12% off); coupons QUICK10, WINTER15
- Prominent **Install App** button (header + floating bar on mobile)
- Offline support with a branded offline page

## Upload to GitHub + publish with GitHub Pages (free)

1. Go to https://github.com and sign in (create a free account if needed).
2. Click **+ → New repository**. Name it e.g. `quickkart-pwa`. Keep it
   **Public**, do **not** tick "Add a README file". Click **Create repository**.
3. On the empty repo page, click **uploading an existing file**.
4. Drag in **all the contents of this folder** (`index.html`, `sw.js`,
   `manifest.webmanifest`, `offline.html`, `README.md`, `.gitignore`,
   `.nojekyll`, and the whole `icons/` folder).
   - Important: upload the *contents*, not the outer folder, so `index.html`
     sits at the root of the repository.
5. Scroll down and click **Commit changes**.
6. Go to **Settings → Pages** (left sidebar).
7. Under **Build and deployment → Source**, choose **Deploy from a branch**.
   Branch: **main**, folder: **/ (root)**. Click **Save**.
8. Wait 1–2 minutes, refresh the Pages settings page. Your live URL appears:
   `https://YOUR-USERNAME.github.io/quickkart-pwa/`
9. Open that URL on your phone → tap **Install App**.

All paths in this project are relative, so it works correctly from the
`username.github.io/repo-name/` subpath.

## How installing works

- **Android (Chrome):** tap **Install App** → confirm **Install**. QuickKart
  icon appears on the home screen and opens full-screen like a native app.
- **iPhone (Safari):** tap **Install App** → follow the popup: **Share →
  Add to Home Screen → Add**.
- **Desktop (Chrome/Edge):** click **Install App** in the header, or the
  install icon in the address bar.

Once installed, the Install button hides itself automatically.

## Run locally (for testing)

Service workers need `http://` or `https://` — opening `index.html` as a
`file://` page will show the site but install/offline will not work.

```bash
cd quickkart-pwa-github
python3 -m http.server 8000
# open http://localhost:8000
```

## Updating the app later

1. Edit files, then upload/commit the changed files to GitHub again
   (**Add file → Upload files**, or use git).
2. If you change `index.html`, bump `CACHE_VERSION` in `sw.js`
   (e.g. `quickkart-v1` → `quickkart-v2`) so phones fetch the new version.
3. GitHub Pages redeploys automatically in 1–2 minutes.

## Project structure

```
index.html             App interface (single-file SPA) + install button
manifest.webmanifest   PWA manifest (name, icons, shortcuts)
sw.js                  Service worker (offline cache)
offline.html           Offline fallback page
icons/                 App icons generated from the QuickKart logo
.nojekyll              Tells GitHub Pages to serve files as-is
```

## Tech

Vanilla HTML/CSS/JavaScript, no build step. Just static files — host anywhere
(GitHub Pages, Netlify, Vercel, any web server).
