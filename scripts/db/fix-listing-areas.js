#!/usr/bin/env node
/*
 * GuestHouse.com.pk — puts every imported guest house in the area (and city)
 * its own address names. Written for the December 2026 import, which filed
 * each address it did not recognise under the city's first area: Federal B
 * Area under Clifton, F-10 Islamabad under Satellite Town, Rawalpindi.
 *
 *   node scripts/db/fix-listing-areas.js            show what would change, change nothing
 *   node scripts/db/fix-listing-areas.js --apply    write it
 *
 * - MOVES was read off each listing's address (map pin where the address was
 *   unclear). "" = the address names no area we list: the city's hidden
 *   "other-areas" entry, so the listing is on the city page and in no area.
 * - Gulberg III is merged into Gulberg (its address redirects there).
 * - 8 rooms / 8 baths was the importer's default, not a fact: cleared.
 * - A few stock phrases and wrong area names in descriptions are rewritten.
 * Safe to run again. Take a mongodump first.
 */
const fs = require('fs');
const path = require('path');
const { MongoClient, ObjectId } = require('mongodb');

const ROOT = path.join(__dirname, '..', '..');
const APPLY = process.argv.includes('--apply');
const uri = process.env.MONGODB_URI || /^MONGODB_URI=["']?([^"'\r\n]+)/m.exec(fs.readFileSync(path.join(ROOT, 'apps/api/.env'), 'utf8'))[1];
const OTHER = 'other-areas';

/** city: { 'area name': [last six characters of the listing ids] } */
const MOVES = {
  Lahore: { gulberg: ['6d9740', '6d9743'], 'faisal town': ['f687cb', 'f687df'], '': ['6d9742', 'f687a8', 'f687b3', 'f687eb'] },
  Karachi: {
    'gulshan-e-jamal': ['f687a1', 'f687a3', 'f687a6', 'f687ab'],
    'federal b area': ['f687a2', 'f687ad'],
    'model colony': ['f6879e', 'f687a0', 'f687aa'],
    'gulistan-e-jauhar': ['f687ae'],
    '': ['6d9748'],
  },
  Islamabad: { 'g-10': ['6d973d'], 'f-6': ['f687c7'], 'f-10': ['6d974a'], 'i-8': ['6d974b'], '': ['6d974c', 'f687c6'] },
  Rawalpindi: {
    'bahria town phase 8': ['6d974d', 'f687bd'],
    'adiala road': ['f687b5'],
    '': ['f687b1', 'f687d7', 'f687de', 'f687f0', 'f687f4', 'f687fe', 'f68802', 'f68818'],
  },
  Faisalabad: { 'gulistan colony': ['f687f7', 'f687f8', 'f68834'], '': ['6d9751', 'f687fa', 'f687fb', 'f6882a', 'f6882b', 'f6882e', 'f68831'] },
  Peshawar: {
    'university town': ['6d9752', '6d9753', '6d9754', 'f687c0', 'f687d3', 'f687d4', 'f687d6', 'f687db', 'f687dc', 'f687dd', 'f687ec', 'f687ed', 'f687f2'],
    '': ['6d9755', 'f687d5', 'f687ff'],
  },
  Abbottabad: { '': ['6d9757', '6d9758', 'f687af', 'f687b2', 'f687b6', 'f687b7', 'f687b8', 'f687f1', 'f687f3'] },
  Murree: { '': ['6d975a', '6d975b', '6d975d', 'f687e6', 'f687e7', 'f687e8', 'f68816', 'f68837'] },
  Swat: { madyan: ['6d9761'], miandam: ['f687d8', 'f68852'] },
  Skardu: { '': ['f68825', 'f6885d'] },
  Naran: { '': ['6d976d', 'f68853', 'f68875', 'f68880'] },
  Hunza: { '': ['f68814', 'f6881a'] },
  Muzaffarabad: { '': ['6d9771', '6d9773', 'f687e4', 'f6880f', 'f68827', 'f68836', 'f6884c', 'f6884d', 'f6884e', 'f68855'] },
  Chitral: { 'kalash valley': ['6d9775', '6d9776'], '': ['f687c1', 'f68829'] },
  Gilgit: { 'gilgit city': ['6d9778', 'f68842', 'f6887a'], '': ['6d9777'] },
  Sialkot: { '': ['6d977a', '6d977b', '6d977c', 'f687b4'] },
  Sahiwal: { '': ['6d977d', '6d977e', '6d977f', 'f6888b', 'f6888f'] },
  Sukkur: { 'sindhi cooperative housing society': ['6d9782', 'f68871', 'f68873', 'f68878', 'f68887'] },
  Quetta: { '': ['6d9784', '6d9785', 'f6886e', 'f6886f', 'f68877', 'f6887d', 'f6887f', 'f6888a'] },
  Gujranwala: { '': ['6d9786', '6d9787', '6d9788', 'f68870', 'f68883', 'f68890'] },
  Sargodha: { '': ['6d978a', 'f6887b', 'f68886'] },
  Bahawalpur: { 'model town c': ['f68874', 'f6888c'], '': ['6d978c', '6d978d', '6d978e', '6d978f', 'f6886a', 'f6886c', 'f68891'] },
  Multan: { 'nawan shehr': ['6d9790', 'f68864'], '': ['6d9792', '6d9793', 'f68861', 'f68862', 'f68865', 'f68866', 'f68867'] },
  Hyderabad: { '': ['f6886d'] },
};

/** Duplicates of one place under two names: [city, from, into]. */
const MERGES = [['Lahore', 'gulberg-iii', 'gulberg']];

/** Moved to Islamabad above: ", Rawalpindi" is dropped from the end of their addresses. */
const NOT_RAWALPINDI = ['6d974a', '6d974b', '6d974c'];

/** [listing, old words, new words] */
const WORDS = [
  ['6d9740', 'this one earns its keep', 'this is a sensible pick'],
  ['6d974b', 'Comfort in the warmer months is where Butt Lodges Guest House earns its keep: this I-8/4 property is one of the few in the batch to offer air conditioning, alongside geysers for the cooler nights', 'Butt Lodges Guest House in I-8/4 has air conditioning for the warmer months and geysers for the cooler nights'],
  ['6d9750', 'Care Guest House earns its keep on convenience: it sits', 'Care Guest House is easy to reach: it sits'],
  ['6d9762', 'the UPS backup here earns its keep, keeping', 'the UPS backup here matters, keeping'],
  ['6d976a', 'the on-site laundry earns its keep, letting', 'the on-site laundry is useful, letting'],
  ['6d976e', 'a laundry service that earns its keep on longer trips', 'a laundry service that helps on longer trips'],
  ['f687a2', 'this Gulberg Town spot earns its keep', 'this Federal B Area guest house is worth a look'],
  ['f687b3', 'the location earns its keep', 'the location suits you well'],
  ['f687b5', 'Al Noor Guest House earns its keep on Adiyala Road with a couple of things', 'Al Noor Guest House on Adiyala Road offers a couple of things'],
  ['f687de', 'the air conditioning earns its keep through', 'there is air conditioning for'],
  ['f687fc', 'this one earns its keep', 'this one fits'],
  ['f687fe', 'Hotel Travel Inn earns its keep on comfort', 'Comfort is the reason to choose Hotel Travel Inn'],
  ['f68844', 'Where it earns its keep is in the practical comforts that', 'Its strength is the practical comforts that'],
  ['f68856', 'this one earns its keep', 'this is a good choice'],
  ['6d977c', 'in Latefabad, in the Cantt area of Sialkot,', 'in Latefabad, Sialkot,'],
  ['f687f1', 'Set in the Jinnahabad area of Abbottabad', 'Set in Amir Alam Awan Town, Abbottabad'],
  ['f687fa', 'some of the friendlier nightly rates in this batch at PKR', 'friendly nightly rates of PKR'],
  ['f6880d', 'Nightly rates are among the gentler in this batch, running PKR', 'Nightly rates run PKR'],
];

/** City guide text: [city, field, old, new] */
const GUIDE = [
  ['Lahore', 'rentContent', '/guest-houses/lahore/gulberg-iii"', '/guest-houses/lahore/gulberg"'],
  ['Peshawar', 'rentContent', 'Both are in University Town,', 'Both are in <a href="/guest-houses/peshawar/university-town">University Town</a>,'],
  ['Faisalabad', 'rentContent', '<li><strong>Gulistan Colony:</strong>', '<li><strong><a href="/guest-houses/faisalabad/gulistan-colony">Gulistan Colony</a>:</strong>'],
  ['Multan', 'rentContent', '<strong>Nawan Shehr, LMQ Road', '<strong><a href="/guest-houses/multan/nawan-shehr">Nawan Shehr</a>, LMQ Road'],
];
/** Answers re-checked in December 2026: taken from the guide's source so both say the same. */
const FAQ_ANSWERS = [
  ['Lahore', /A: Yes\. Night visits were announced[^\n]*/, /^A: Yes\. Since mid-October 2026[^\n]*/m],
  ['Lahore', /A: The Punjab tourism department's sightseeing bus has run[^\n]*/, /^A: Take the Punjab tourism department's[^\n]*/m],
];

const slugify = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

(async () => {
  const client = await MongoClient.connect(uri);
  const db = client.db();
  const now = new Date();
  const [P, A, C] = await Promise.all(['properties', 'areas', 'cities'].map((c) => db.collection(c).find({}).toArray()));
  const cityOf = (n) => C.find((c) => c.name.toLowerCase() === n.toLowerCase());
  const cityName = new Map(C.map((c) => [String(c._id), c.name]));
  const areaBy = (id) => A.find((a) => String(a._id) === String(id));
  const listing = (tail) => {
    const hit = P.filter((p) => String(p._id).endsWith(tail));
    if (hit.length !== 1) throw new Error(`listing …${tail}: ${hit.length} found`);
    return hit[0];
  };
  const count = { moved: 0, created: 0, rooms: 0, words: 0, guide: 0 };

  async function areaFor(city, name) {
    const slug = name ? slugify(name) : OTHER;
    let a = A.find((x) => String(x.city) === String(city._id) && x.areaSlug === slug);
    if (!a) {
      // The catch-all carries the city's own name, so it never reads as a place of its own.
      a = { _id: new ObjectId(), name: name || city.name.toLowerCase(), areaSlug: slug, city: city._id, ...(name ? {} : { hidden: true }), createdAt: now, updatedAt: now };
      A.push(a);
      count.created++;
      console.log(`+ area  ${city.name} / ${a.name}${name ? '' : ' (hidden)'}`);
      if (APPLY) await db.collection('areas').insertOne(a);
    }
    return a;
  }
  async function move(p, area) {
    if (String(p.area) === String(area._id)) return;
    const from = areaBy(p.area);
    console.log(`  ${p.title.slice(0, 45).padEnd(45)} ${cityName.get(String(from?.city))}/${from?.areaSlug} → ${cityName.get(String(area.city))}/${area.areaSlug}`);
    count.moved++;
    p.area = area._id;
    if (APPLY) await db.collection('properties').updateOne({ _id: p._id }, { $set: { area: area._id, updatedAt: now } });
  }

  for (const [name, areas] of Object.entries(MOVES)) {
    const city = cityOf(name);
    if (!city) throw new Error(`no city ${name}`);
    for (const [areaName, tails] of Object.entries(areas)) {
      const rows = tails.map(listing);
      const area = await areaFor(city, areaName);
      for (const p of rows) await move(p, area);
    }
  }
  for (const [name, from, into] of MERGES) {
    const city = cityOf(name);
    const at = (slug) => A.find((a) => String(a.city) === String(city._id) && a.areaSlug === slug);
    const dup = at(from), keep = at(into);
    for (const p of P.filter((x) => String(x.area) === String(dup._id))) await move(p, keep);
    if (APPLY) await db.collection('areas').updateOne({ _id: dup._id }, { $set: { mergedInto: keep._id, mergedIntoSlug: keep.areaSlug, updatedAt: now } });
  }

  for (const p of NOT_RAWALPINDI.map(listing)) {
    if (/, Rawalpindi$/.test(p.location) && APPLY) await db.collection('properties').updateOne({ _id: p._id }, { $set: { location: p.location.replace(/, Rawalpindi$/, ''), updatedAt: now } });
  }

  const defaults = { bedrooms: 8, bathrooms: 8, externalId: { $exists: true } };
  count.rooms = await db.collection('properties').countDocuments(defaults);
  if (APPLY) await db.collection('properties').updateMany(defaults, { $set: { bedrooms: 0, bathrooms: 0, updatedAt: now } });

  for (const [tail, a, b] of WORDS) {
    const p = listing(tail);
    if (!p.description.includes(a)) {
      if (!p.description.includes(b)) console.log(`! words not found: …${tail} "${a.slice(0, 50)}"`);
      continue;
    }
    count.words++;
    if (APPLY) await db.collection('properties').updateOne({ _id: p._id }, { $set: { description: p.description.replace(a, b), updatedAt: now } });
  }
  const source = fs.readFileSync(path.join(ROOT, 'apps/api/src/setup/city-guides-a.ts'), 'utf8');
  const edits = [...GUIDE, ...FAQ_ANSWERS.map(([c, a, b]) => [c, 'rentFaq', a, (b.exec(source) || [])[0]])];
  for (const [name, field, a, b] of edits) {
    const city = cityOf(name);
    const old = String(city[field] || '');
    const text = b && !old.includes(b) ? old.replace(a, () => b) : old;
    if (text === old) {
      if (!b || !old.includes(b)) console.log(`! guide text not found: ${name} ${field}`);
      continue;
    }
    city[field] = text;
    count.guide++;
    if (APPLY) await db.collection('cities').updateOne({ _id: city._id }, { $set: { [field]: text, updatedAt: now } });
  }
  console.log(APPLY ? 'applied' : 'dry run', count);
  await client.close();
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
