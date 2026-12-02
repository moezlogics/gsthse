#!/usr/bin/env node
/*
 * GuestHouse.com.pk — push the content you added on your PC to the LIVE site.
 * Safe to run as often as you like.
 *
 *   On your PC:     npm run db:export          → deploy/guesthouse-db.json.gz
 *   Upload:         that file to the same path on the server, and any new photos
 *                   in uploads/ (upload the folder again; existing files are skipped)
 *   On the server:  npm run db:sync            (as the site user, from the project folder)
 *
 * What it does
 *   - Content (guest houses, cities, areas, static pages, blog posts and
 *     categories, media library, plans): every document in the file is written
 *     to the live database by its id — new ones are added, ones you edited
 *     locally replace the live copy.
 *   - Anything that exists only on the live site is LEFT ALONE: guest houses
 *     owners listed on the live site, live sign-ups, subscriptions, reports.
 *   - Accounts: a local account the live site does not have is added (so the
 *     guest houses it owns have an owner); live accounts are never changed —
 *     passwords and roles stay as they are on the live site.
 *   - Settings and payment methods are NOT copied (the live dashboard owns
 *     them) unless you add --with-settings.
 *   - Afterwards it asks the website to refresh its cached pages straight away.
 *
 * Options
 *   --dry-run        show what would change, change nothing
 *   --file <path>    another export file (default deploy/guesthouse-db.json.gz)
 *   --with-settings  also copy site settings and payment methods from your PC
 *   --keep           keep the export file afterwards (it is deleted by default:
 *                    it holds every local account)
 */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { MongoClient, BSON } = require('mongodb');

const ROOT = path.join(__dirname, '..', '..');
const args = process.argv.slice(2);
const flag = (n) => args.includes(`--${n}`);
const opt = (n) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const DRY = flag('dry-run');

/** Written by id from the file: the PC is where this content is made. */
const CONTENT = ['properties', 'cities', 'areas', 'pages', 'blogs', 'categories', 'media', 'packages'];
const SETTINGS = ['site_settings', 'paymentmethods'];

/*
 * The same thing can exist on both sides under different ids (a page the live
 * site created itself, a city an admin added there). Matched by these keys:
 *   replace → the live copy is removed and yours written (nothing points at it)
 *   skip    → yours is left out and named, so live references stay intact
 */
const NATURAL = {
  pages: { key: (d) => ({ slug: d.slug }), onConflict: 'replace' },
  blogs: { key: (d) => ({ slug: d.slug }), onConflict: 'replace' },
  categories: { key: (d) => ({ slug: d.slug }), onConflict: 'replace' },
  packages: { key: (d) => ({ name: d.name }), onConflict: 'skip' },
  cities: { key: (d) => ({ name: d.name }), onConflict: 'skip' },
  areas: { key: (d) => ({ areaSlug: d.areaSlug, city: d.city }), onConflict: 'skip' },
  properties: { key: (d) => ({ slug: d.slug }), onConflict: 'skip' },
};

function readEnv(file, key) {
  const f = path.join(ROOT, file);
  if (!fs.existsSync(f)) return '';
  const line = fs.readFileSync(f, 'utf8').split(/\r?\n/).find((l) => l.startsWith(`${key}=`));
  return line ? line.slice(key.length + 1).trim() : '';
}

(async () => {
  const file = path.resolve(ROOT, opt('file') || 'deploy/guesthouse-db.json.gz');
  const uri = process.env.MONGODB_URI || readEnv('apps/api/.env', 'MONGODB_URI');
  if (!uri) throw new Error('MONGODB_URI not found in apps/api/.env');
  if (!fs.existsSync(file)) throw new Error(`Not found: ${path.relative(ROOT, file)} — upload the export from your PC first.`);

  const dump = BSON.EJSON.parse(zlib.gunzipSync(fs.readFileSync(file)).toString('utf8'), { relaxed: false });
  console.log(`${DRY ? '[dry run] ' : ''}Export from ${dump.exportedAt} → ${uri.replace(/\/\/[^@]*@/, '//***@')}\n`);

  const client = await MongoClient.connect(uri);
  const db = client.db();
  const names = [...CONTENT, ...(flag('with-settings') ? SETTINGS : [])];

  for (const name of names) {
    const docs = dump.collections[name] || [];
    if (!docs.length) continue;
    const col = db.collection(name);
    const rule = NATURAL[name];
    const skipped = [];
    if (rule) {
      const keep = [];
      for (const d of docs) {
        const twin = await col.findOne({ ...rule.key(d), _id: { $ne: d._id } }, { projection: { _id: 1 } });
        if (!twin) keep.push(d);
        else if (rule.onConflict === 'replace') {
          if (!DRY) await col.deleteOne({ _id: twin._id });
          keep.push(d);
        } else skipped.push(d.slug || d.name || d.areaSlug || String(d._id));
      }
      docs.splice(0, docs.length, ...keep);
      if (!docs.length) {
        if (skipped.length) console.log(`${name.padEnd(16)} skipped (already on the live site under another id): ${skipped.join(', ')}`);
        continue;
      }
    }
    const ids = docs.map((d) => d._id);
    const existing = new Set((await col.find({ _id: { $in: ids } }, { projection: { _id: 1 } }).toArray()).map((d) => String(d._id)));
    const added = docs.filter((d) => !existing.has(String(d._id))).length;
    const replaced = docs.length - added;
    if (!DRY) {
      await col.bulkWrite(
        docs.map((d) => ({ replaceOne: { filter: { _id: d._id }, replacement: d, upsert: true } })),
        { ordered: false },
      );
    }
    console.log(`${name.padEnd(16)} ${String(added).padStart(4)} added  ${String(replaced).padStart(4)} updated`);
    if (skipped.length) console.log(`${''.padEnd(16)} skipped (already on the live site under another id): ${skipped.join(', ')}`);
  }

  // Accounts: add the local ones the live site lacks; never touch live accounts.
  const users = dump.collections.users || [];
  if (users.length) {
    const col = db.collection('users');
    const have = new Set((await col.find({ _id: { $in: users.map((u) => u._id) } }, { projection: { _id: 1 } }).toArray()).map((u) => String(u._id)));
    const missing = users.filter((u) => !have.has(String(u._id)));
    // A local account whose email a live account already uses is skipped (emails are unique).
    const taken = new Set((await col.find({ email: { $in: missing.map((u) => u.email).filter(Boolean) } }, { projection: { email: 1 } }).toArray()).map((u) => u.email));
    const toAdd = missing.filter((u) => !taken.has(u.email));
    if (toAdd.length && !DRY) await col.insertMany(toAdd, { ordered: false });
    console.log(`${'users'.padEnd(16)} ${String(toAdd.length).padStart(4)} added  (live accounts unchanged)`);
  }

  const live = await db.collection('properties').countDocuments({ status: 'approved' });
  await client.close();
  console.log(`\nLive guest houses now: ${live}`);
  if (DRY) return;

  // Ask the website to drop its cached pages, so the changes show at once.
  const secret = readEnv('apps/web/.env', 'REVALIDATE_SECRET') || readEnv('apps/api/.env', 'REVALIDATE_SECRET');
  const port = process.env.WEB_PORT || 3134;
  try {
    const r = await fetch(`http://127.0.0.1:${port}/api/revalidate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-revalidate-secret': secret },
      body: JSON.stringify({ tags: ['properties', 'cities', 'areas', 'pages', 'blogs', 'packages', 'property-types'], paths: ['/', '/guest-houses', '/blog', '/packages'] }),
    });
    console.log(r.ok ? 'Website cache refreshed.' : `Website cache refresh answered ${r.status} — pages refresh by themselves within a few minutes.`);
  } catch {
    console.log('Website not reachable for the cache refresh — pages refresh by themselves within a few minutes.');
  }
  console.log('The API keeps lists in memory for up to 10 minutes; to see changes at once:  pm2 restart guesthouse-api');

  if (!flag('keep')) {
    fs.unlinkSync(file);
    console.log(`Deleted ${path.relative(ROOT, file)} (it holds every local account).`);
  }
})().catch((e) => {
  console.error(e.message || e);
  process.exit(1);
});
