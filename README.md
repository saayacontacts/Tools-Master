# Tools Master – Free Online Tools

Tools Master is a privacy-first, mobile-first online utility platform built with **React, TypeScript, Vite, Tailwind CSS, and Lucide icons**. It organizes **100 free browser-side tools across 10 categories** with zero mandatory accounts, zero paid APIs, and zero external server uploads.

## Current Status: 50 Tools Live (Launching with 4 Core Suites)

The homepage launches with the **4 core everyday tool suites (40 live tools)**:
- **PDF Tools (10 live):** Merge, Split, Compress, PDF to JPG, JPG to PDF, Rotate, Extract Pages, Add Page Numbers, Remove Pages, and PDF Metadata Viewer
- **Image Tools (10 live):** Image Compressor, Resizer, Cropper, JPG↔PNG, WebP→JPG, Image↔Base64, Passport Photo Maker, and Dimension Checker
- **Calculator Tools (10 live):** Age, Percentage, GST, EMI, Simple Interest, Compound Interest, Date Difference, BMI, Salary, and Discount
- **Text Tools (10 live):** Word Counter, Character Counter, Case Converter, Remove Duplicate Lines, Remove Extra Spaces, Text Reverser, Find & Replace, Text to Slug, Text Diff Checker, and Lorem Ipsum Generator

Also live and accessible via Search and Categories:
- **Developer Tools (10 live):** JSON Formatter, JSON Validator, HTML Formatter, CSS Minifier, JavaScript Minifier, Base64 Encoder/Decoder, URL Encoder/Decoder, and UUID Generator

## Project Structure

```text
src/
  components/
    Ads/             # Reusable AdSense / Adsterra slots
    Breadcrumb/      # Accessible breadcrumb navigation
    CategoryCard/    # Category showcase card
    CookieConsent/   # Optional cookie preferences bar
    FAQ/             # Accessible accordion component
    Footer/          # Site footer
    Header/          # Responsive header + category menu + theme switcher
    Layout/          # App layout shell
    Search/          # Instant tool search with keyboard navigation
    SEO/             # Route-level meta tags, canonicals, OG, JSON-LD
    ToolCard/        # Single-elevation tool directory card
  config/
    ads.ts           # Ad network flags, publisher & slot IDs
    categories.ts    # 10 categories & SEO metadata
    site.ts          # Brand info, URLs, analytics & social config
    tools.ts         # Complete 100-tool registry
  hooks/
    useTheme.ts      # Dark / light theme state synced to html.dark
  pages/
    Categories/      # /categories/ & /categories/:slug/
    Home/            # /
    Legal/           # About, Contact, Privacy, Terms, Disclaimer, Cookie, Sitemap, 404
    Tools/           # /tools/, /popular/, /tools/:slug/
  tools/
    calculator/      # 10 live Calculator tools
    dev/             # 10 live Developer tools
    image/           # 10 live Image tools
    pdf/             # 10 live PDF tools
    text/            # 10 live Text tools
    index.ts         # Lazy-loaded registry for all live tools
  utils/
    iconMap.ts       # Tree-shakable Lucide icon registry
    search.ts        # Weighted client-side search & labels
scripts/
  prerender.ts       # Generates static HTML for all 121 routes + sitemap.xml
public/
  favicon.svg
  robots.txt
  sitemap.xml        # Auto-generated on build
```

## Installation & Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

## Production Build & Static Pre-Rendering

```bash
npm run build
```

This runs:
1. `vite build` → compiles the optimized client bundle into `dist/`.
2. `tsx scripts/prerender.ts` → writes pre-rendered SEO HTML (`<title>`, `<meta name="description">`, `<link rel="canonical">`, OpenGraph, Twitter Cards, JSON-LD structured data, and crawlable fallback markup) into `dist/` for every category, all 100 tools, all legal pages, `404.html`, and updates `public/sitemap.xml` + `dist/sitemap.xml`.

## Static Hosting Deployment

The generated `dist/` folder works on **any static web host or web server**—no vendor lock-in:
- **Build command:** `npm run build`
- **Output / publish directory:** `dist`
- Every `/tools/<slug>/` and `/categories/<slug>/` path ships its own pre-rendered `index.html`, so routes return HTTP 200 directly on hosts such as Cloudflare Pages, Vercel, GitHub Pages, Nginx, Apache, or cPanel/shared hosting.
- Configure your host to serve `dist/404.html` for missing routes if desired.

## Custom Domain Setup

1. Point your custom domain to your chosen static host or server.
2. Update `url` and `contactEmail` inside `src/config/site.ts` and the sitemap URL in `public/robots.txt`.
3. Re-run `npm run build` and upload/redeploy `dist/` so canonical links, OpenGraph URLs, JSON-LD, and `sitemap.xml` reflect your live domain.

## Advertising Configuration (AdSense & Adsterra)

Edit `src/config/ads.ts`:
- Set `activeNetwork` to `'adsense'` or `'adsterra'` once approved.
- Enter your valid `adsensePublisherId` (`ca-pub-...`) and per-placement `adsenseSlotId` values (or Adsterra zone keys).
- Toggle `enabled`, `showPlaceholdersInDev`, `desktopVisible`, and `mobileVisible` per slot.
- Ads remain cleanly separated from tool controls and never activate until valid publisher codes are provided.

## SEO & Analytics Configuration

- Optional Google Analytics 4 and Google Search Console verification fields are prepared in `src/config/site.ts` (`analytics` section). Leave empty to keep inactive.
- `public/robots.txt` points crawlers to `/sitemap.xml`.
- Update the domain inside `index.html` and `src/config/site.ts` before launch.

## Remaining Phases

- **Phase 6:** SEO, Writing & Productivity Tools (20 tools)
- **Phase 7:** Business & Student Tools (20 tools using `qrcode`, `jsbarcode`)
- **Phase 8:** Social Media Tools (10 tools)
- **Phase 9:** End-to-end QA, mobile performance optimization, and launch verification
