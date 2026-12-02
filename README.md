# GuestHouse.com.pk

Pakistan's guest house directory: guest houses only — by city and area, with
nightly prices, rooms, check-in times, amenities and direct call / WhatsApp to
the owner. Built from the Rent Ghar codebase.

A Turborepo monorepo:

| Path | What |
| --- | --- |
| `apps/web` | Next.js 16 site + admin dashboard (`/dashboard`) |
| `apps/api` | NestJS + Mongoose API (mounted under `/api`) |
| `packages/db` | Shared Mongoose schemas (`src/*.ts`) |
| `packages/dtos` | Shared DTOs for cities and areas |
| `scripts/seed-local.js` | Local admin + starter cities/areas (incl. Murree, Swat, Hunza…) |

## What a listing is

Every listing is `propertyType: "guest-house"`, `listingType: "rent"` (the API
forces both). `price` is the starting price **per night**, `bedrooms` is the
number of rooms, `bathrooms` the rooms with an attached bath, plus
`maxGuests`, `checkInTime`, `checkOutTime`. Amenities are `features`, picked
from `apps/web/lib/property-features.ts`; the results pages filter on them
(`?amenities=Free WiFi,Free parking`).

## Run it locally

Needs Node 20+ and a local MongoDB (the Windows "MongoDB" service, or
`docker run -d -p 27017:27017 mongo:7`).

```bash
npm ci
npm run seed:local                      # local admin + cities/areas (refuses non-local DBs)
NODE_OPTIONS=--max-old-space-size=6144 npm run build   # always from the root
npm run start --workspace=apps/api      # API on http://localhost:3305
npm run start --workspace=apps/web -- -p 3300           # site on http://localhost:3300
```

Or in development mode: `npm run dev` (API 3305 with watch, web 3300).

The local admin's email and password are in `scripts/seed-local.js`
(`LOCAL_ADMIN`). After signing in once, seed the plans from the dashboard
session or with `npm run seed:packages` while signed in as admin.

## Configuration

- `apps/api/.env` — see `apps/api/.env.example`. Local default:
  `MONGODB_URI=mongodb://localhost:27017/guesthouse`, `PORT=3305`.
- `apps/web/.env.local` — see `apps/web/.env.example`. Local default:
  `NEXT_PUBLIC_API_URL=http://localhost:3305`, `NEXT_PUBLIC_BASE_URL=http://localhost:3300`.
- `apps/web/.env.production` — public production values (`https://guesthouse.com.pk`).

Optional features stay off until their keys are added: Google sign-in,
OpenAI (image alt text, listing checker's AI opinion, site assistant),
Discord alerts, Redis cache, IndexNow, AdSense, Google Analytics.

## Production (PM2)

`ecosystem.config.js` runs the API on port 3135 and the web on 3134, so it can
share a server with other sites. Point Nginx at the web port and proxy `/api`,
`/uploads` and `/img` to the API, or let Next's rewrites do it.

## SEO

- Archives: `/guest-houses`, `/guest-houses/<city>`, `/guest-houses/<city>/<area>`.
  Title/description are built from live numbers ("Guest Houses in F-7, Islamabad
  from Rs 4,500/Night", "Compare 12 guest houses…"); a city's / area's own meta
  fields win and may use `{count}`, `{price}`, `{city}`, `{area}`. Empty archives
  are `noindex,follow`; filtered URLs (`?priceMin=…`) canonicalise to the clean path.
  Each archive carries CollectionPage + ItemList + FAQPage data and links to
  its areas and to other cities.
- Listing pages: `/guest-house/<slug>` with `LodgingBusiness` data (priceRange,
  rooms, amenities, check-in/out, geo) and breadcrumbs.
- Sitemaps: `/sitemap.xml` → pages + cities, areas, guest houses, blogs.
