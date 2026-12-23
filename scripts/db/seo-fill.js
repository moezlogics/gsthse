#!/usr/bin/env node
/*
 * GuestHouse.com.pk — fills the intro text of every guest house archive page:
 *
 *   /guest-houses/<city>          city.rentContent
 *   /guest-houses/<city>/<area>   area.rentContent
 *
 *   node scripts/db/seo-fill.js              fill only what is empty (safe, run any time)
 *   node scripts/db/seo-fill.js --dry-run    show what would change, change nothing
 *   node scripts/db/seo-fill.js --overwrite  rewrite every generated field, even ones already set
 *
 * Meta titles and descriptions are deliberately NOT written: when they are
 * empty the website builds them itself from live numbers ("Guest Houses in
 * F-7, Islamabad from Rs 4,500/Night", "Compare 12 guest houses…"), which a
 * stored copy would freeze. Write your own in the dashboard only where you
 * want to; {count}, {price}, {city} and {area} are filled in there too.
 *
 * - Reads MONGODB_URI from apps/api/.env (the same database the API uses).
 * - Without --overwrite it never touches a field that already has text.
 * After running it on the live site:  pm2 restart guesthouse-api guesthouse-web
 */
const fs = require('fs');
const path = require('path');
const { MongoClient } = require('mongodb');

const ROOT = path.join(__dirname, '..', '..');
const args = process.argv.slice(2);
const DRY = args.includes('--dry-run');
const OVERWRITE = args.includes('--overwrite');

function readEnvUri() {
  if (process.env.MONGODB_URI) return process.env.MONGODB_URI;
  const file = path.join(ROOT, 'apps', 'api', '.env');
  const line = fs.existsSync(file) && fs.readFileSync(file, 'utf8').split(/\r?\n/).find((l) => l.startsWith('MONGODB_URI='));
  return line ? line.slice('MONGODB_URI='.length).trim() : '';
}

const ACRONYMS = new Set(['dha', 'lda', 'eme', 'paf', 'cda', 'mda', 'fda', 'wapda', 'pechs', 'kda']);
const title = (s) =>
  String(s || '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .split(' ')
    .map((w) => {
      const bare = w.replace(/[^a-z]/g, '');
      // Acronyms and Roman numerals stay capitals: "DHA Phase 5", "Gulberg III", "F-7".
      if (ACRONYMS.has(bare) || /^(i{2,3}|iv|vi{0,3}|ix|xi{0,3})$/.test(bare) || /^[a-z]-\d/.test(w)) return w.toUpperCase();
      return w.charAt(0).toUpperCase() + w.slice(1);
    })
    .join(' ');

const BRAND = 'GuestHouse.com.pk';
const listOf = (items) => (items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

const CITY_CONTENT = require('./content/cities');
/** Written by hand in apps/api/src/setup/city-guides-*.ts and loaded by the API: never touched here. */
const GUIDED = new Set(['islamabad', 'lahore', 'karachi', 'rawalpindi', 'murree', 'hunza', 'skardu', 'swat', 'naran', 'peshawar', 'multan', 'faisalabad']);
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const citySlugOf = (name) => String(name).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

/**
 * A city's text: the hand-written content in content/cities.js when there is
 * some (areas linked to their own pages when they exist), else a generic one.
 */
function cityText(city, topAreaNames, areaSlugs) {
  const c = title(city.name);
  const own = CITY_CONTENT[city.name] || CITY_CONTENT[c];
  if (!own) {
    const where = topAreaNames.length ? ` — most of them in ${listOf(topAreaNames.slice(0, 5))}` : '';
    return {
      rentContent:
        `<h2>Guest houses in ${c}</h2>` +
        `<p>Looking for a place to stay in ${c}? ${BRAND} lists guest houses across the city${where}. Every listing shows the nightly price, rooms, check-in times, amenities, real photos and a map pin.</p>` +
        `<p>Filter by area, budget and what you need — family friendly, parking, WiFi, breakfast or power backup — then call or WhatsApp the guest house directly to check availability. There is no booking fee: you pay the guest house for your stay.</p>`,
    };
  }
  const cs = citySlugOf(city.name);
  const areaItems = (own.areas || []).map(([slug, why]) => {
    const name = title(areaSlugs.get(slug) || slug.replace(/-/g, ' '));
    const label = areaSlugs.has(slug) ? `<a href="/guest-houses/${cs}/${slug}">${esc(name)}</a>` : esc(name);
    return `<li><strong>${label}</strong> — ${esc(why)}</li>`;
  });
  return {
    rentContent: [
      `<h2>Guest houses in ${c}</h2>`,
      `<p>${esc(own.intro)}</p>`,
      areaItems.length ? `<h3>Best areas to stay in ${c}</h3><ul>${areaItems.join('')}</ul>` : '',
      own.nearby ? `<h3>What is nearby</h3><p>${esc(own.nearby)}</p>` : '',
      `<h3>Booking a guest house in ${c}</h3><ul>` +
        [...(own.tips || []), 'Call or WhatsApp the guest house from its page to confirm the room, dates and total price — there is no booking fee.', 'Carry your CNIC or passport; guest houses record guest details at check-in.']
          .map((t) => `<li>${esc(t)}</li>`)
          .join('') +
        '</ul>',
    ]
      .filter(Boolean)
      .join(''),
  };
}

function areaText(area, city) {
  const loc = `${title(area.name)}, ${title(city.name)}`;
  return {
    rentContent:
      `<h2>Staying in ${loc}</h2>` +
      `<p>Compare guest houses in ${loc} on ${BRAND}: nightly prices, rooms, amenities and real photos, with each guest house pinned on the map.</p>` +
      `<p>Call or WhatsApp the owner from the listing to confirm your room, dates and price before you travel, and carry your CNIC or passport for check-in.</p>` +
      `<p>Looking further afield? See <a href="/guest-houses/${citySlugOf(city.name)}">all guest houses in ${title(city.name)}</a>.</p>`,
  };
}

const empty = (v) => v == null || String(v).trim() === '';
/** Text this script wrote before (the generic version) may be replaced without --overwrite. */
const isGeneric = (v) => /<p>(Looking for a place to stay in|Compare guest houses in) /.test(String(v || ''));

(async () => {
  const uri = readEnvUri();
  if (!uri) {
    console.error('MONGODB_URI is not set (apps/api/.env).');
    process.exit(1);
  }
  const client = await MongoClient.connect(uri);
  const db = client.db();
  console.log(`${DRY ? '[dry run] ' : ''}${OVERWRITE ? '[overwrite] ' : ''}database: ${db.databaseName}\n`);

  const cities = await db.collection('cities').find({}).toArray();
  const areas = await db.collection('areas').find({ mergedIntoSlug: { $in: [null, ''] } }).toArray();

  // Guest houses per area (property.area may be a string or an ObjectId).
  const counts = await db.collection('properties').aggregate([{ $group: { _id: { $toString: '$area' }, n: { $sum: 1 } } }]).toArray();
  const byArea = new Map(counts.filter((c) => c._id).map((c) => [c._id, c.n]));
  const topAreas = (cityId) =>
    areas
      .filter((a) => String(a.city) === String(cityId))
      .map((a) => ({ name: title(a.name), n: byArea.get(String(a._id)) || 0 }))
      .filter((x) => x.n > 0)
      .sort((x, y) => y.n - x.n)
      .map((x) => x.name);

  let cityFields = 0;
  for (const city of cities) {
    if (GUIDED.has(String(city.name).trim().toLowerCase())) continue;
    const set = {};
    const slugs = new Map(areas.filter((a) => String(a.city) === String(city._id) && a.areaSlug && !a.hidden).map((a) => [a.areaSlug, a.name]));
    for (const [k, v] of Object.entries(cityText(city, topAreas(city._id), slugs))) if (OVERWRITE || empty(city[k]) || isGeneric(city[k])) set[k] = v;
    if (!Object.keys(set).length) continue;
    cityFields += Object.keys(set).length;
    console.log(`city  ${title(city.name).padEnd(16)} ${Object.keys(set).join(', ')}`);
    if (!DRY) await db.collection('cities').updateOne({ _id: city._id }, { $set: { ...set, updatedAt: new Date() } });
  }

  const cityById = new Map(cities.map((c) => [String(c._id), c]));
  let areasTouched = 0;
  for (const area of areas) {
    const city = cityById.get(String(area.city));
    if (!city) continue;
    const set = {};
    for (const [k, v] of Object.entries(areaText(area, city))) if (OVERWRITE || empty(area[k]) || isGeneric(area[k])) set[k] = v;
    if (!Object.keys(set).length) continue;
    areasTouched++;
    if (!DRY) await db.collection('areas').updateOne({ _id: area._id }, { $set: { ...set, updatedAt: new Date() } });
  }

  console.log(`\n${DRY ? 'Would update' : 'Updated'}: ${cityFields} city fields, ${areasTouched} areas.`);
  await client.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
