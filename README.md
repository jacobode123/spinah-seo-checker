# Spinah SEO Checker

A comprehensive, free SEO analysis tool built with Next.js. Enter any website URL and get a detailed audit of meta data, page quality, link structure, server configuration, and more.

## Features

- **No Paid API Required** — Uses built-in HTML parsing and analysis (Cheerio)
- **Comprehensive Checks** — Meta data, page quality, link structure, server configuration, external factors
- **Priority Tasks** — Actionable recommendations sorted by importance
- **Search Engine Preview** — See how your page appears in Google search results
- **Score Visualization** — Clear scoring breakdown for every category
- **Responsive Design** — Works on desktop, tablet, and mobile
- **One-Click Deploy** — Ready for Vercel deployment

## Tech Stack

- **Next.js 14** (App Router)
- **TypeScript**
- **Tailwind CSS**
- **Cheerio** (HTML parsing)
- **Lucide React** (Icons)

## Getting Started

### Local Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the app.

### Deploy to Vercel

1. Push this project to a GitHub repository
2. Go to [vercel.com](https://vercel.com) and import the repository
3. Click **Deploy** — no environment variables or API keys needed!

The app will work immediately after deployment.

## Project Structure

```
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   └── analyze/
│   │   │       └── route.ts      # SEO analysis API endpoint
│   │   ├── globals.css           # Global styles + animations
│   │   ├── layout.tsx            # Root layout + metadata
│   │   └── page.tsx              # Main page (UI + results)
│   └── lib/
│       └── analyzer.ts           # Core SEO analysis engine
├── tailwind.config.js
├── next.config.js
├── vercel.json
└── package.json
```

## How It Works

1. User enters a URL
2. The API route fetches the page HTML
3. Cheerio parses the HTML and runs 50+ SEO checks across 5 categories
4. Results are returned with scores, status badges, and prioritized recommendations

## License

MIT — Built by Spinah
