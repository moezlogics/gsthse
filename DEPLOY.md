# Deploying GuestHouse.com.pk

| | |
| --- | --- |
| Domain | `https://guesthouse.com.pk` |
| Server folder | `/home/guesthouse/htdocs/guesthouse.com.pk` |
| Website (Next.js) | port **3134** — the port the domain points to |
| API (NestJS) | port **3135** — internal only, reached through the website's `/api` |
| MongoDB | database **guesthouse**, user **guesthouse** (created by the import script) |
| PM2 names | `guesthouse-web`, `guesthouse-api` |
| Repository | `https://github.com/moezlogics/gsthse` |

## 1. Files you upload yourself (never in git)

They are on your PC inside this project, already named for their place on the server:

| On your PC (`guesthouse.com.pk\…`) | On the server (`/home/guesthouse/htdocs/guesthouse.com.pk/…`) |
| --- | --- |
| `deploy/live-env/apps/api/.env` | `apps/api/.env` |
| `deploy/live-env/apps/web/.env` | `apps/web/.env` |
| `deploy/guesthouse-db.json.gz` | `deploy/guesthouse-db.json.gz` |
| `uploads/` (whole folder) | `uploads/` |

The two `.env` files are ready: database password, JWT secrets, revalidate secret, Listing API key and IndexNow key are already filled in. Nothing to edit before the first deploy.

`deploy/guesthouse-db.json.gz` holds cities, areas, plans, static pages and the admin account — **no guest houses** (the local test listings are left out on purpose). Made with `npm run db:export`; run it again if you change anything locally before deploying.

## 2. CloudPanel

1. *Add Site → Create a Node.js Site*: domain `guesthouse.com.pk`, Node.js **22**, App Port **3134**, site user `guesthouse`.
2. *SSL/TLS → Actions → New Let's Encrypt Certificate* (with `www.guesthouse.com.pk` too if you use it).
3. Nothing else: `/api`, `/uploads` and `/img` are forwarded to the API by the website itself — no extra Nginx rules.

The server needs MongoDB running locally (the other sites already use it) and PM2 (`npm i -g pm2` once, as the site user).

## 3. First deploy

As the **site user** (`guesthouse`) — SSH in, or `su - guesthouse`:

```bash
cd /home/guesthouse/htdocs/guesthouse.com.pk
ls -la                         # a new site holds only CloudPanel's placeholder files
rm -rf ./* ./.[!.]*            # empty it — git clone needs an empty folder (this deletes everything here)
git clone https://github.com/moezlogics/gsthse.git .
```

Now upload the four items from step 1 (SFTP / CloudPanel File Manager), then:

```bash
npm ci
NODE_OPTIONS=--max-old-space-size=6144 npm run build      # needs apps/web/.env in place first
which node                                                 # note the path, e.g. /home/guesthouse/.nvm/versions/node/v22.x.x/bin/node
```

As **root** (it may switch MongoDB authentication off and on, which needs root):

```bash
cd /home/guesthouse/htdocs/guesthouse.com.pk
/home/guesthouse/.nvm/versions/node/v22.x.x/bin/node scripts/db/import-live.js \
  --admin-email you@example.com --admin-password 'choose-a-strong-password'
history -c
```

Use the node path `which node` printed. The script creates the MongoDB user from `MONGODB_URI`, loads the data file, sets your dashboard login, locks both `.env` files (chmod 600), then deletes itself and the data file (`--keep` keeps them; `--dry-run` only shows what it would do). Afterwards `git status` shows `scripts/db/import-live.js` as deleted — expected; `git checkout -- scripts/db/import-live.js` brings it back.

Back as the **site user**:

```bash
cd /home/guesthouse/htdocs/guesthouse.com.pk
pm2 start ecosystem.config.js
pm2 save
pm2 startup        # once: run the command it prints, so both start after a reboot
```

## 4. Check it works

```bash
curl -s http://127.0.0.1:3135/api/cities/names | head -c 200        # API answers with cities
curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:3134/      # website: 200
pm2 logs guesthouse-api --lines 30
```

Then open `https://guesthouse.com.pk`, sign in at `/login` with the admin email and password you gave the import script.

## 5. In the dashboard, once

- **Settings → General:** your phone / WhatsApp number and email (the built-in ones are placeholders), social links, Google Search Console verification code.
- **Settings → Appearance:** logo and favicon (the built-in mark is used until you upload one).
- **Payment Methods:** the bank / JazzCash / Easypaisa accounts owners pay their plans into.
- **Packages:** Free, Starter (Rs 1,999), Business (Rs 4,999), Group (Rs 9,999) are set up — change prices and limits to yours.
- **Cities / Areas:** 25 cities with 147 areas are in; add more as owners ask.
- Add the first real guest houses (*Guest Houses → Add Guest House*).

Search engines: submit `https://guesthouse.com.pk/sitemap.xml` in Google Search Console and Bing Webmaster Tools. City and area pages appear in the sitemap — and are indexed — only once they have at least one guest house.

## Updating the code

```bash
cd /home/guesthouse/htdocs/guesthouse.com.pk
git pull
npm ci
NODE_OPTIONS=--max-old-space-size=6144 npm run build
pm2 restart guesthouse-api guesthouse-web
```

After an update the API sets up anything new by itself about 40 seconds after it starts — for example the policy pages (Cookie Policy, Disclaimer, Listing Policy, Refund Policy, Safety Tips) are created then, and the built-in pages nobody has edited get their new wording.

If the build stops with *Failed to fetch `Figtree` from Google Fonts*, the server could not reach Google for a moment — run the build again.

## Adding guest houses on your PC and sending them live

Add guest houses, cities, areas, pages or blog posts in your **local** dashboard, then:

**On your PC** (from the project folder):

```bash
npm run db:seo        # writes the city and area page text for anything new (never overwrites your own edits)
npm run db:export     # → deploy/guesthouse-db.json.gz
```

**Upload** `deploy/guesthouse-db.json.gz` to the same path on the server, and the `uploads/` folder again (new photos live there; files already on the server can be skipped).

**On the server**, as the site user:

```bash
cd /home/guesthouse/htdocs/guesthouse.com.pk
npm run db:sync -- --dry-run      # optional: shows what will be added / updated
npm run db:sync
pm2 restart guesthouse-api
```

`db:sync` is safe to run as often as you like:

- guest houses, cities, areas, pages, blog posts, media and plans from your PC are added or updated by id;
- anything that exists only on the live site — guest houses owners listed there, sign-ups, subscriptions, reports — is left alone;
- live accounts are never changed (local accounts the live site lacks are added, so their guest houses have an owner);
- settings and payment methods stay as set in the live dashboard (`--with-settings` copies yours);
- the website's cached pages are refreshed straight away, and the export file is deleted afterwards (`--keep` keeps it).

Edit a city's or page's text in one place — your PC or the live dashboard — not both: a sync writes the PC's version over the live one.

**After every `db:sync`, run the area fix again on the server** — a PC copy made before December 2026 still holds the old, wrong areas and would bring them back:

```bash
node scripts/db/fix-listing-areas.js            # shows what would change
node scripts/db/fix-listing-areas.js --apply    # writes it; safe to repeat
```

Run it on the server only, not on the PC: the areas it creates have their own ids there. If you later correct the area of one of its listings in the dashboard, change that listing in the script's `MOVES` too.

Local test listings marked `source: "sample"` are never exported.

## City and area page text

`scripts/db/content/cities.js` holds a hand-written text for each city page (introduction, best areas to stay, what is nearby, booking tips). `npm run db:seo` writes it into each city (and a shorter text into each area) wherever the text is empty or still the generic one; `npm run db:seo -- --overwrite` rewrites all of them. Edit a single city in *Dashboard → Cities* instead if you prefer — the script then leaves it alone.

Never run the first-time import again on the live site: it refuses once the database has data (unless `--replace`, which overwrites live listings and accounts with the file).

## Optional, later

- **Google sign-in:** OAuth client for `https://guesthouse.com.pk`, callback `https://guesthouse.com.pk/api/auth/google/callback`; put the ID and secret in `apps/api/.env`, then `pm2 restart guesthouse-api`.
- **OpenAI** (AI alt text for photos, smarter listing checks): `OPENAI_API_KEY` in `apps/api/.env`, `IMAGE_AI_ENABLED=true`, then `pm2 restart guesthouse-api`.
- **Discord alerts** for new listings and errors: `DISCORD_WEBHOOK_URL` in `apps/api/.env`.
- **Redis cache:** if Redis runs on the server, set `REDIS_ENABLED=true` in `apps/api/.env` and restart the API.
- **Lock MongoDB with a password:** add `security:\n  authorization: enabled` to `/etc/mongod.conf`, then `sudo systemctl restart mongod`. The `guesthouse` user already exists, so the site keeps working — but create a MongoDB admin user for yourself first.
