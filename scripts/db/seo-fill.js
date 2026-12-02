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
    .map((w) => (ACRONYMS.has(w.replace(/[^a-z]/g, '')) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ');

const BRAND = 'GuestHouse.com.pk';
const listOf = (items) => (items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

function cityText(city, areas) {
  const c = title(city.name);
  const where = areas.length ? ` — most of them in ${listOf(areas.slice(0, 5))}` : '';
  return {
    rentContent:
      `<h2>Guest houses in ${c}</h2>` +
      `<p>Looking for a place to stay in ${c}? ${BRAND} lists guest houses across the city${where}. Every listing shows the nightly price, rooms, check-in times, amenities, real photos and a map pin.</p>` +
      `<p>Filter by area, budget and what you need — family friendly, parking, WiFi, breakfast or power backup — then call or WhatsApp the guest house directly to check availability. There is no booking fee: you pay the guest house for your stay.</p>`,
  };
}

function areaText(area, city) {
  const loc = `${title(area.name)}, ${title(city.name)}`;
  return {
    rentContent:
      `<h2>Staying in ${loc}</h2>` +
      `<p>Compare guest houses in ${loc} on ${BRAND}: nightly prices, rooms, amenities and real photos, with each guest house pinned on the map.</p>` +
      `<p>Call or WhatsApp the owner from the listing to confirm your room, dates and price before you travel, and carry your CNIC or passport for check-in.</p>`,
  };
}

const empty = (v) => v == null || String(v).trim() === '';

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
    const set = {};
    for (const [k, v] of Object.entries(cityText(city, topAreas(city._id)))) if (OVERWRITE || empty(city[k])) set[k] = v;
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
    for (const [k, v] of Object.entries(areaText(area, city))) if (OVERWRITE || empty(area[k])) set[k] = v;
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
