/*
 * GuestHouse.com.pk — scrape real Pakistani guest houses across all 25 cities
 * and import them cleanly into the local MongoDB database.
 *
 *   node scripts/scrape-real-listings.js --scrape   (network + image download)
 *   node scripts/scrape-real-listings.js --import   (local MongoDB replacement)
 */

'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const sharp = require('sharp');
const he = require('he');
const { MongoClient, ObjectId } = require('mongodb');

const ROOT = path.resolve(__dirname, '..');
const UPLOADS_REL = 'properties/2026/12';
const UPLOADS_DIR = path.join(ROOT, 'uploads', 'properties', '2026', '12');
const SCRATCH_FILE =
  'C:\\Users\\xomoe\\.gemini\\antigravity\\brain\\5b648e25-63fb-4aef-bb41-0559184538c0\\scratch\\scraped-listings.json';
const REAL_PHONES_FILE =
  'C:\\Users\\xomoe\\.gemini\\antigravity\\brain\\5b648e25-63fb-4aef-bb41-0559184538c0\\scratch\\real-phones.json';

const DEFAULT_FALLBACK_PHONE = '03030119992';
const BLACKLIST_PHONES = new Set(['03350977787', '03030119992', '03001234567']);
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36';

/** Exact canonical features from apps/web/lib/property-features.ts */
const CANONICAL_FEATURES = new Set([
  'Free WiFi',
  'Air conditioning',
  'Free parking',
  'Breakfast included',
  'Hot water (geyser)',
  'UPS / generator backup',
  '24/7 reception',
  'Room service',
  'Family friendly',
  'Couples welcome (with CNIC / Nikahnama)',
  'Ladies only',
  'Corporate stays',
  'Long stays (weekly / monthly)',
  'Foreigners welcome',
  'Students',
  'Attached bathroom',
  'LED TV',
  'Cable / satellite TV',
  'Fridge / mini bar',
  'Wardrobe',
  'Heater',
  'Work desk',
  'Iron & ironing board',
  'Fresh towels & toiletries',
  'Daily housekeeping',
  'Restaurant / dining hall',
  'Kitchen access',
  'Home-cooked meals on order',
  'Tea & coffee',
  'BBQ area',
  'Airport pick & drop',
  'Rent a car',
  'Laundry service',
  'Tour arrangements',
  'Doctor on call',
  'Wheelchair accessible',
  'Lift / elevator',
  'Pet friendly',
  'CCTV',
  'Security guard',
  'Gated community',
  'Fire extinguisher',
  'First aid',
  'Near airport',
  'Near hospital',
  'Near main road',
  'Near market / shopping',
  'Mountain view',
  'Lawn / garden',
  'Rooftop terrace',
]);

/** Flagship cities where 1 top listing is featured on the homepage. */
const FEATURED_CITIES = new Set([
  'Islamabad',
  'Lahore',
  'Karachi',
  'Murree',
  'Hunza',
  'Swat',
  'Skardu',
  'Multan',
]);

/** City targets, approximate geo centers (for distance sanity check), and source pools. */
const CITY_CONFIG = {
  Islamabad: {
    target: 5,
    lat: 33.6844,
    lng: 73.0479,
    defaultArea: 'f-7',
    staezyPaths: ['islamabad/guest-houses'],
    defaultPrice: 7000,
  },
  Lahore: {
    target: 5,
    lat: 31.5204,
    lng: 74.3587,
    defaultArea: 'gulberg iii',
    staezyPaths: ['lahore/guest-houses'],
    defaultPrice: 6500,
  },
  Karachi: {
    target: 5,
    lat: 24.8607,
    lng: 67.0011,
    defaultArea: 'clifton',
    staezyPaths: ['karachi/guest-houses'],
    defaultPrice: 7500,
  },
  Rawalpindi: {
    target: 4,
    lat: 33.5651,
    lng: 73.0169,
    defaultArea: 'satellite town',
    staezyPaths: ['rawalpindi/guest-houses'],
    defaultPrice: 5000,
  },
  Faisalabad: {
    target: 4,
    lat: 31.4504,
    lng: 73.135,
    defaultArea: 'peoples colony no 1',
    staezyPaths: ['faisalabad/guest-houses'],
    defaultPrice: 5000,
  },
  Peshawar: {
    target: 4,
    lat: 34.0151,
    lng: 71.5249,
    defaultArea: 'university road',
    staezyPaths: ['peshawar/guest-houses'],
    defaultPrice: 5500,
  },
  Abbottabad: {
    target: 4,
    lat: 34.1688,
    lng: 73.2215,
    defaultArea: 'jinnahabad',
    staezyPaths: ['abbottabad/guest-houses'],
    defaultPrice: 5500,
  },
  Murree: {
    target: 4,
    lat: 33.907,
    lng: 73.3943,
    defaultArea: 'mall road',
    staezyPaths: ['murree/guest-houses', 'bhurban/hotels'],
    defaultPrice: 6000,
  },
  Swat: {
    target: 4,
    lat: 35.02,
    lng: 72.45,
    defaultArea: 'mingora',
    staezyPaths: ['bahrain/guest-houses', 'madyan/guest-houses', 'mingora/hotels', 'kalam/hotels'],
    defaultPrice: 5500,
  },
  Hunza: {
    target: 4,
    lat: 36.3167,
    lng: 74.65,
    defaultArea: 'karimabad',
    staezyPaths: ['karimabad/guest-houses', 'gulmit/guest-houses', 'hunza/hotels', 'aliabad/hotels'],
    defaultPrice: 6000,
  },
  Skardu: {
    target: 4,
    lat: 35.2971,
    lng: 75.6333,
    defaultArea: 'skardu city',
    staezyPaths: ['skardu/guest-houses', 'khaplu/guest-houses'],
    defaultPrice: 6000,
  },
  Naran: {
    target: 4,
    lat: 34.9093,
    lng: 73.6507,
    defaultArea: 'naran bazaar',
    staezyPaths: ['naran/hotels', 'kaghan/hotels'],
    defaultPrice: 6500,
  },
  'Nathia Gali': {
    target: 3,
    lat: 34.0729,
    lng: 73.3812,
    defaultArea: 'nathia gali bazaar',
    staezyPaths: ['nathia-gali/guest-houses', 'nathia-gali/hotels'],
    defaultPrice: 7000,
  },
  Muzaffarabad: {
    target: 3,
    lat: 34.37,
    lng: 73.4711,
    defaultArea: 'upper chattar',
    staezyPaths: ['muzaffarabad/guest-houses', 'muzaffarabad/hotels'],
    defaultPrice: 5500,
  },
  Chitral: {
    target: 3,
    lat: 35.8518,
    lng: 71.7864,
    defaultArea: 'chitral town',
    staezyPaths: ['chitral/guest-houses', 'chitral/hotels'],
    defaultPrice: 5000,
  },
  Gilgit: {
    target: 3,
    lat: 35.9208,
    lng: 74.308,
    defaultArea: 'jutial',
    staezyPaths: ['gilgit/guest-houses', 'gilgit/hotels'],
    defaultPrice: 5500,
  },
  Sialkot: {
    target: 3,
    lat: 32.4945,
    lng: 74.5229,
    defaultArea: 'cantt',
    staezyPaths: ['sialkot/guest-houses', 'sialkot/hotels'],
    defaultPrice: 5500,
  },
  Sahiwal: {
    target: 3,
    lat: 30.6682,
    lng: 73.1114,
    defaultArea: 'farid town',
    staezyPaths: ['sahiwal/guest-houses', 'sahiwal/hotels'],
    defaultPrice: 4500,
  },
  Sukkur: {
    target: 3,
    lat: 27.7052,
    lng: 68.8574,
    defaultArea: 'military road',
    staezyPaths: ['sukkur/guest-houses', 'sukkur/hotels'],
    defaultPrice: 4500,
  },
  Quetta: {
    target: 3,
    lat: 30.1798,
    lng: 66.975,
    defaultArea: 'airport road',
    staezyPaths: ['quetta/guest-houses', 'quetta/hotels'],
    ohotelList: 'https://ohotel.pk/hotels/pakistan/quetta-37534',
    defaultPrice: 5500,
  },
  Gujranwala: {
    target: 3,
    lat: 32.1877,
    lng: 74.1945,
    defaultArea: 'satellite town',
    directPages: ['theneststays'],
    staezyPaths: ['gujranwala/guest-houses', 'gujranwala/hotels'],
    ohotelList: 'https://ohotel.pk/hotels/pakistan/gujranwala-520846',
    defaultPrice: 5500,
  },
  Sargodha: {
    target: 3,
    lat: 32.0836,
    lng: 72.6711,
    defaultArea: 'satellite town',
    directPages: ['g12guesthouse'],
    staezyDirectSlugs: ['a-one-hostel-and-guest-house'],
    staezyPaths: ['sargodha/hotels'],
    ohotelDirectUrls: ['https://hotel-one-sargodha.ohotel.pk/'],
    defaultPrice: 5500,
  },
  Bahawalpur: {
    target: 4,
    lat: 29.3956,
    lng: 71.6836,
    defaultArea: 'model town a',
    ohotelDirectUrls: [
      'https://regal-guest-house-bahawalpur.ohotel.pk/',
      'https://victoria-inn-guest-house-bahawalpur.ohotel.pk/',
      'https://executive-lodges-bahawalpur.ohotel.pk/',
      'https://royal-mark-bahawalpur.ohotel.pk/',
    ],
    ohotelList: 'https://ohotel.pk/hotels/pakistan/bahawalpur-45821',
    defaultPrice: 5000,
  },
  Multan: {
    target: 4,
    lat: 30.1575,
    lng: 71.5249,
    defaultArea: 'gulgasht colony',
    hbpkUrls: [
      'https://hotelbookingpk.com/hotel/comfort-inn-guest-house-multan',
      'https://hotelbookingpk.com/hotel/hotel-multan-one',
    ],
    ohotelDirectUrls: [
      'https://grace-inn-multan.ohotel.pk/',
      'https://decet-lodge-multan.ohotel.pk/',
      'https://fiesta-inn-resorts-multan.ohotel.pk/',
      'https://new-era-multan-guest-house.ohotel.pk/',
    ],
    ohotelList: 'https://ohotel.pk/hotels/pakistan/multan-25785',
    defaultPrice: 5500,
  },
  Hyderabad: {
    target: 4,
    lat: 25.396,
    lng: 68.3578,
    defaultArea: 'autobahn road',
    directPages: ['embassyhyderabad'],
    ohotelDirectUrls: [
      'https://mawadda-inn-guest-house-hyderabad-pk.ohotel.pk/',
      'https://rehman-guest-hous-hyderabad.ohotel.pk/',
      'https://real-cottage-guest-house-hyderabad-pk-1.ohotel.pk/',
    ],
    ohotelList: 'https://ohotel.pk/hotels/pakistan/hyderabad-110096',
    defaultPrice: 5000,
  },
};

/* ────────────────────────────── Helpers ─────────────────────────────────── */

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cleanText = (s) =>
  he
    .decode(String(s ?? ''))
    .replace(/[\u060C\u061B]/g, ',')
    .replace(/\s+/g, ' ')
    .trim();

const slugify = (s) =>
  String(s || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

function idSlug(title, id) {
  const base = slugify(title).slice(0, 90).replace(/-+$/g, '');
  return base ? `${base}-${String(id)}` : String(id);
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (x) => (x * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function fetchText(url, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': UA,
          'Accept-Language': 'en-US,en;q=0.9',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        },
        signal: AbortSignal.timeout(15000),
      });
      if (res.status === 404 || res.status === 410) return null;
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (e) {
      if (i === retries - 1) return null;
      await sleep(1000 * (i + 1));
    }
  }
  return null;
}

async function fetchBinary(url, retries = 2) {
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': UA, Accept: 'image/*,*/*;q=0.8' },
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const ctype = (res.headers.get('content-type') || '').toLowerCase();
      if (!ctype.startsWith('image/') && !ctype.includes('octet-stream')) {
        throw new Error(`Not image: ${ctype}`);
      }
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 3000 || buf.length > 15 * 1024 * 1024) {
        throw new Error(`Bad size: ${buf.length}`);
      }
      return buf;
    } catch {
      if (i === retries - 1) return null;
      await sleep(700 * (i + 1));
    }
  }
  return null;
}

function isStudentHostel(slugOrUrl, title, desc = '', schemaType = '') {
  const combined = `${slugOrUrl} ${title}`;
  if (
    /\b(boys?|girls?|student|female|male|working\s+women|ladies\s+hostel|gents\s+hostel|youth\s+hostel)\b/i.test(
      combined,
    )
  ) {
    return true;
  }
  if (
    /hostel/i.test(title) &&
    !/guest\s*house|guesthouse|inn|lodge|hotel|cottage|villa|residency|suites|retreat/i.test(title)
  ) {
    return true;
  }
  if (
    /\b(monthly\s+rent|mess\s+facility|bunk\s+beds?|per\s+bed|shared\s+dorm|hostel\s+for\s+(?:boys|girls|students))\b/i.test(
      desc,
    ) &&
    !/guest\s*house|family\s+rooms?/i.test(title)
  ) {
    return true;
  }
  if (
    schemaType &&
    schemaType.toLowerCase() === 'hostel' &&
    !/guest\s*house|guesthouse|inn|lodge|hotel/i.test(title)
  ) {
    return true;
  }
  return false;
}

function fixTitle(raw) {
  let t = cleanText(raw);
  // Fix known source typos
  t = t.replace(/\bGuest\s+Hous\b/gi, 'Guest House');
  t = t.replace(/\bHotel\s+Decet\b/gi, 'Hotel Decent');
  t = t.replace(/\s*[-–|—]\s*(Staezy|Ohotel\.pk|HotelBookingPK).*$/i, '').trim();
  if (t && t === t.toUpperCase()) {
    t = t.replace(/\w\S*/g, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase());
  }
  return t.slice(0, 140);
}

function cleanLocation(raw, cityName) {
  let loc = cleanText(raw)
    .replace(/,\s*Pakistan\.?$/i, '')
    .replace(/,\s*\d{5}\s*$/, '')
    .replace(/\s*,\s*,+/g, ',')
    .replace(/^,\s*|,\s*$/g, '')
    .trim();
  if (!loc) return cityName;
  if (!loc.toLowerCase().includes(cityName.toLowerCase())) {
    loc = `${loc}, ${cityName}`;
  }
  return loc;
}

function parsePrice(text, fallback = 5500) {
  if (!text) return fallback;
  const s = String(text).replace(/,/g, '');
  const matches = [...s.matchAll(/(?:PKR|Rs\.?|rupees)?\s*(\d{3,6})/gi)].map((m) => Number(m[1]));
  const valid = matches.filter((n) => n >= 1500 && n <= 45000);
  if (valid.length) return Math.min(...valid);
  // Check if any number in range exists
  const anyNum = [...s.matchAll(/\b(\d{4,5})\b/g)]
    .map((m) => Number(m[1]))
    .filter((n) => n >= 1500 && n <= 45000);
  if (anyNum.length) return Math.min(...anyNum);
  return fallback;
}

function formatTime12(raw, def) {
  if (!raw) return def;
  const s = String(raw).trim();
  const m12 = s.match(/^(\d{1,2}:\d{2}\s*(?:AM|PM))$/i);
  if (m12) return m12[1].toUpperCase();
  const m24 = s.match(/^(\d{1,2}):(\d{2})/);
  if (!m24) return def;
  let h = Number(m24[1]);
  const min = m24[2];
  if (h < 0 || h > 23) return def;
  const ap = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${min} ${ap}`;
}

function normalizePhone(raw) {
  if (!raw) return null;
  const digits = String(raw).replace(/\D/g, '');
  if (digits.startsWith('923') && digits.length === 12) return '0' + digits.slice(2);
  if (digits.startsWith('03') && digits.length === 11) return digits;
  return null;
}

function mapFeatures(rawList = [], fullText = '') {
  const out = new Set();
  const text = `${rawList.join(' | ')} | ${fullText}`.toLowerCase();

  const rules = [
    ['Free WiFi', /\b(wi-?fi|wifi|internet)\b/],
    ['Air conditioning', /\b(air\s*condition|a\/c|\bac\b|split\s+ac)\b/],
    ['Free parking', /\b(parking|car\s+park|valet)\b/],
    ['Breakfast included', /\b(breakfast|complimentary\s+breakfast)\b/],
    ['Hot water (geyser)', /\b(geyser|hot\s+water)\b/],
    ['UPS / generator backup', /\b(generator|ups|power\s+backup|backup\s+power|solar\s+backup)\b/],
    ['24/7 reception', /\b(24[-/\s]*(?:hour|hr|7)\s*(?:front\s*desk|reception)|24\/7\s*reception)\b/],
    ['Room service', /\broom\s*service\b/],
    ['Family friendly', /\b(family|families|family\s+rooms?)\b/],
    ['Attached bathroom', /\b(attached\s+bath|private\s+bath|en-?suite|washroom)\b/],
    ['LED TV', /\b(led\s*tv|smart\s*tv|flat[-\s]*screen\s*tv|television|\btv\b)\b/],
    ['Cable / satellite TV', /\b(cable|satellite\s+tv)\b/],
    ['Fridge / mini bar', /\b(fridge|refrigerator|mini\s*bar)\b/],
    ['Wardrobe', /\b(wardrobe|closet)\b/],
    ['Heater', /\b(heater|heating)\b/],
    ['Work desk', /\b(work\s*desk|desk)\b/],
    ['Iron & ironing board', /\b(iron)\b/],
    ['Fresh towels & toiletries', /\b(towels|toiletries|linen)\b/],
    ['Daily housekeeping', /\b(housekeeping|daily\s+cleaning)\b/],
    ['Restaurant / dining hall', /\b(restaurant|dining\s+hall|dining\s+room)\b/],
    ['Kitchen access', /\b(kitchen|shared\s+kitchen)\b/],
    ['Home-cooked meals on order', /\b(home[-\s]*cooked|meals\s+on\s+order)\b/],
    ['Tea & coffee', /\b(tea|coffee|kettle)\b/],
    ['BBQ area', /\b(bbq|barbeque)\b/],
    ['Airport pick & drop', /\b(airport\s+(?:shuttle|transfer|pick))\b/],
    ['Rent a car', /\b(rent\s+a\s+car|car\s+rental)\b/],
    ['Laundry service', /\b(laundry)\b/],
    ['Tour arrangements', /\b(tour|sightseeing|jeep)\b/],
    ['Wheelchair accessible', /\b(wheelchair|disabled)\b/],
    ['Lift / elevator', /\b(lift|elevator)\b/],
    ['CCTV', /\b(cctv|cameras)\b/],
    ['Security guard', /\b(security\s*guard|24[-\s]*hour\s*security|security)\b/],
    ['Near airport', /\b(near\s+airport|minutes\s+from\s+.*airport)\b/],
    ['Near hospital', /\b(hospital|medical\s+college)\b/],
    ['Near main road', /\b(main\s+road|gt\s+road|boulevard|highway|autobahn)\b/],
    ['Near market / shopping', /\b(market|mall|bazaar|shopping)\b/],
    ['Mountain view', /\b(mountain\s+view|valley\s+view|peak\s+view|scenic\s+view)\b/],
    ['Lawn / garden', /\b(lawn|garden)\b/],
    ['Rooftop terrace', /\b(terrace|rooftop|balcony)\b/],
  ];

  for (const [label, re] of rules) {
    if (re.test(text) && CANONICAL_FEATURES.has(label)) {
      out.add(label);
    }
  }
  out.add('Attached bathroom');
  return [...out].slice(0, 14);
}

function sanitizeDescriptionHtml(paragraphs) {
  const cleanParas = paragraphs
    .map((p) =>
      cleanText(p)
        .replace(/\b(?:staezy(?:\.pk)?|ohotel(?:\.pk)?|hotelbookingpk(?:\.com)?|booking\.com|agoda)\b/gi, '')
        .replace(/https?:\/\/\S+/gi, '')
        .replace(/\S+@\S+\.\S+/g, '')
        .replace(/(?:\+92|03)\d[\d\s-]{8,12}/g, '')
        .replace(/\s{2,}/g, ' ')
        .trim(),
    )
    .filter((p) => p.length >= 25);

  if (!cleanParas.length) return '';
  return cleanParas.map((p) => `<p>${he.encode(p, { useNamedReferences: false })}</p>`).join('');
}

function splitParagraphs(text) {
  const t = cleanText(text);
  if (!t) return [];
  const sentences = t.match(/[^.!?]+[.!?]+/g) || [t];
  if (sentences.length <= 3) return [t];
  const mid = Math.ceil(sentences.length / 2);
  return [sentences.slice(0, mid).join(' ').trim(), sentences.slice(mid).join(' ').trim()];
}

function extractJsonLds(html) {
  const out = [];
  for (const m of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const parsed = JSON.parse(m[1].trim());
      if (Array.isArray(parsed)) out.push(...parsed);
      else if (parsed && Array.isArray(parsed['@graph'])) out.push(...parsed['@graph']);
      else if (parsed) out.push(parsed);
    } catch {
      /* ignore malformed */
    }
  }
  return out;
}

function isGoodPhotoUrl(u) {
  if (!u || typeof u !== 'string') return false;
  const low = u.toLowerCase();
  if (/\.(svg|ico|gif)(\?|$)/i.test(low)) return false;
  if (
    /(logo|favicon|icon|og-card|og-hotel|opengraph|avatar|guest\d+\.|badge|banner-bg|placeholder|-sm\.webp)/i.test(
      low,
    )
  ) {
    return false;
  }
  return /\.(jpe?g|png|webp|avif)(\?|$)/i.test(low) || low.includes('/photos/') || low.includes('r2.dev/');
}

async function downloadAndSavePhotos(imageUrls, filePrefix, altTitle) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  const uniqueUrls = [...new Set(imageUrls)].filter(isGoodPhotoUrl);
  const saved = [];

  for (let i = 0; i < uniqueUrls.length && saved.length < 5; i++) {
    const imgUrl = uniqueUrls[i];
    const hash = crypto.createHash('md5').update(imgUrl).digest('hex').slice(0, 6);
    const stem = `${filePrefix}-${saved.length + 1}-${hash}`.slice(0, 80);
    const mainFile = `${stem}.webp`;
    const thumbFile = `${stem}-thumb.webp`;
    const mainPath = path.join(UPLOADS_DIR, mainFile);
    const thumbPath = path.join(UPLOADS_DIR, thumbFile);

    try {
      let width = 0;
      let height = 0;
      let sizeBytes = 0;

      if (fs.existsSync(mainPath) && fs.existsSync(thumbPath) && fs.statSync(mainPath).size > 5000) {
        const meta = await sharp(mainPath).metadata();
        width = meta.width || 1200;
        height = meta.height || 800;
        sizeBytes = fs.statSync(mainPath).size;
      } else {
        const buf = await fetchBinary(imgUrl);
        if (!buf) continue;
        const meta = await sharp(buf, { limitInputPixels: 80e6 }).rotate().metadata();
        if (!meta.width || !meta.height || meta.width < 300 || meta.height < 200) continue;

        const mainBuf = await sharp(buf, { limitInputPixels: 80e6 })
          .rotate()
          .resize({ width: 1600, withoutEnlargement: true })
          .webp({ quality: 80 })
          .toBuffer();
        const thumbBuf = await sharp(buf, { limitInputPixels: 80e6 })
          .rotate()
          .resize({ width: 480, withoutEnlargement: true })
          .webp({ quality: 75 })
          .toBuffer();

        if (mainBuf.length < 4000) continue;
        fs.writeFileSync(mainPath, mainBuf);
        fs.writeFileSync(thumbPath, thumbBuf);

        const outMeta = await sharp(mainBuf).metadata();
        width = outMeta.width || meta.width;
        height = outMeta.height || meta.height;
        sizeBytes = mainBuf.length;
      }

      saved.push({
        url: `/uploads/${UPLOADS_REL}/${mainFile}`,
        thumbUrl: `/uploads/${UPLOADS_REL}/${thumbFile}`,
        key: `${UPLOADS_REL}/${mainFile}`,
        width,
        height,
        sizeBytes,
        alt: `${altTitle} photo ${saved.length + 1}`,
        originalName: `${stem}.webp`,
      });
    } catch {
      /* skip broken or non-decodable image */
    }
  }
  return saved;
}

/* ─────────────────────────── Site Scrapers ──────────────────────────────── */

async function scrapeStaezyPage(slug, cityName, cfg) {
  const url = `https://www.staezy.pk/hostel/${slug}`;
  if (isStudentHostel(slug, slug.replace(/-/g, ' '))) return null;

  const html = await fetchText(url);
  if (!html) return null;

  const jlds = extractJsonLds(html);
  const lodging = jlds.find((j) =>
    ['BedAndBreakfast', 'LodgingBusiness', 'Hotel', 'Hostel', 'Accommodation'].includes(j['@type']),
  );
  if (!lodging || !lodging.name) return null;

  const title = fixTitle(lodging.name);
  const rawDesc = cleanText(lodging.description || '');
  if (isStudentHostel(slug, title, rawDesc, lodging['@type'])) return null;

  const lat = Number(lodging.geo?.latitude) || cfg.lat;
  const lng = Number(lodging.geo?.longitude) || cfg.lng;
  if (haversineKm(lat, lng, cfg.lat, cfg.lng) > 120) {
    return null; // Reject listings located in a different city
  }

  const r2Imgs = [...new Set(html.match(/https:\/\/pub-3308db9115814dc1934aaddf60c62033\.r2\.dev\/[^"'\\<\s]+/g) || [])];
  if (!r2Imgs.length) return null;

  const street = cleanText(lodging.address?.streetAddress || '');
  const locality = cleanText(lodging.address?.addressLocality || cityName);
  const location = cleanLocation(street || locality, cityName);

  const price = parsePrice(`${lodging.priceRange || ''} ${rawDesc}`, cfg.defaultPrice);
  const amenityNames = (Array.isArray(lodging.amenityFeature) ? lodging.amenityFeature : [])
    .map((a) => a?.name)
    .filter(Boolean);

  const roomMatch = rawDesc.match(/\b(\d{1,2})\s+(?:furnished\s+|air[- ]conditioned\s+|clean\s+|spacious\s+)?rooms?\b/i);
  const bedrooms = roomMatch ? Math.max(2, Math.min(30, Number(roomMatch[1]))) : 8;

  const features = mapFeatures(amenityNames, `${rawDesc} ${title}`);
  const descHtml = sanitizeDescriptionHtml(splitParagraphs(rawDesc));
  if (!descHtml) return null;

  const photos = await downloadAndSavePhotos(r2Imgs, `${slugify(cityName)}-${slug}`.slice(0, 55), title);
  if (!photos.length) return null;

  return {
    cityName,
    source: 'staezy.pk',
    externalId: `staezy:${slug}`,
    sourceUrl: url,
    title,
    location,
    bedrooms,
    bathrooms: bedrooms,
    price,
    maxGuests: 4,
    checkInTime: '2:00 PM',
    checkOutTime: '12:00 PM',
    features,
    description: descHtml,
    contactNumber: DEFAULT_FALLBACK_PHONE,
    whatsappNumber: DEFAULT_FALLBACK_PHONE,
    latitude: Number(lat.toFixed(6)),
    longitude: Number(lng.toFixed(6)),
    photos,
  };
}

async function scrapeOhotelPage(url, cityName, cfg) {
  const html = await fetchText(url);
  if (!html) return null;

  const jlds = extractJsonLds(html);
  const hotel = jlds.find((j) =>
    ['Hotel', 'LodgingBusiness', 'BedAndBreakfast', 'Hostel', 'Resort'].includes(j['@type']),
  );
  if (!hotel || !hotel.name) return null;

  const title = fixTitle(hotel.name);
  if (isStudentHostel(url, title, '', hotel['@type'])) return null;

  const lat =
    Number(hotel.geo?.latitude) ||
    Number(html.match(/(?:latitude|lat)["']?\s*[:=]\s*["']?([\d.]+)/i)?.[1]) ||
    cfg.lat;
  const lng =
    Number(hotel.geo?.longitude) ||
    Number(html.match(/(?:longitude|lng|lon)["']?\s*[:=]\s*["']?([\d.]+)/i)?.[1]) ||
    cfg.lng;
  if (haversineKm(lat, lng, cfg.lat, cfg.lng) > 120) return null;

  const jsonImgs = Array.isArray(hotel.image) ? hotel.image : hotel.image ? [hotel.image] : [];
  const htmlImgs = [
    ...new Set(
      (html.match(/https:\/\/[a-z0-9-]+\.ohotel\.pk\/data\/Photos\/OriginalPhoto\/[^"'<\s]+/gi) || []),
    ),
  ];
  const imgCandidates = [...new Set([...jsonImgs, ...htmlImgs])];
  if (!imgCandidates.length) return null;

  const street = cleanText(hotel.address?.streetAddress || '');
  const locality = cleanText(hotel.address?.addressLocality || cityName);
  const location = cleanLocation(street || locality, cityName);

  const htmlPriceMatch = html.match(/(\d[\d,]{3,5})\s*PKR/i)?.[1];
  const price = parsePrice(`${hotel.priceRange || ''} ${htmlPriceMatch || ''}`, cfg.defaultPrice);

  const rooms = Math.max(3, Math.min(35, Number(hotel.numberOfRooms) || 8));
  const checkIn = formatTime12(hotel.checkinTime, '2:00 PM');
  const checkOut = formatTime12(hotel.checkoutTime, '12:00 PM');

  const amenityNames = (Array.isArray(hotel.amenityFeature) ? hotel.amenityFeature : [])
    .map((a) => a?.name)
    .filter(Boolean);
  const pageText = cleanText(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<[^>]+>/g, ' '));
  const features = mapFeatures(amenityNames, `${pageText.slice(0, 5000)} ${title}`);

  const roomTypes = (Array.isArray(hotel.containsPlace) ? hotel.containsPlace : [])
    .map((p) => cleanText(p?.name))
    .filter(Boolean)
    .slice(0, 4);

  const p1 = `${title} is located at ${location}, offering ${rooms} comfortable guest rooms for families, business travellers and short stays in ${cityName}.`;
  const p2Parts = [];
  if (roomTypes.length) p2Parts.push(`Available room categories include ${roomTypes.join(', ')}.`);
  p2Parts.push(
    `Key amenities include ${features.slice(0, 5).join(', ').toLowerCase()}, with standard check-in from ${checkIn} and check-out by ${checkOut}.`,
  );
  const descHtml = sanitizeDescriptionHtml([p1, p2Parts.join(' ')]);

  const sub = url.replace(/^https?:\/\//, '').split('.')[0];
  const photos = await downloadAndSavePhotos(imgCandidates, `${slugify(cityName)}-${sub}`.slice(0, 55), title);
  if (!photos.length) return null;

  return {
    cityName,
    source: 'ohotel.pk',
    externalId: `ohotel:${sub}`,
    sourceUrl: url,
    title,
    location,
    bedrooms: rooms,
    bathrooms: rooms,
    price,
    maxGuests: 4,
    checkInTime: checkIn,
    checkOutTime: checkOut,
    features,
    description: descHtml,
    contactNumber: DEFAULT_FALLBACK_PHONE,
    whatsappNumber: DEFAULT_FALLBACK_PHONE,
    latitude: Number(lat.toFixed(6)),
    longitude: Number(lng.toFixed(6)),
    photos,
  };
}

async function scrapeHotelBookingPkPage(url, cityName, cfg) {
  const html = await fetchText(url);
  if (!html) return null;

  const jlds = extractJsonLds(html);
  const hotel = jlds.find((j) => ['Hotel', 'LodgingBusiness', 'BedAndBreakfast'].includes(j['@type']));
  if (!hotel || !hotel.name) return null;

  const title = fixTitle(hotel.name);
  const rawDesc = cleanText(hotel.description || '');
  const street = cleanText(hotel.address?.streetAddress || '');
  const location = cleanLocation(street || cityName, cityName);
  const lat = Number(hotel.geo?.latitude) || cfg.lat;
  const lng = Number(hotel.geo?.longitude) || cfg.lng;

  const phoneMatch = html.match(/(?:\+92|03)\d[\d\s-]{8,12}/)?.[0];
  const phone = normalizePhone(phoneMatch);

  const imgCandidates = [
    ...new Set(
      (html.match(/https:\/\/hotelbookingpk\.com\/uploads\/hotels\/[^"'\s)]+\.(?:webp|jpg|jpeg|png)/gi) || []),
    ),
  ];

  const priceMatch = html.match(/(?:Rs\.?|PKR)\s*([\d,]{3,6})/i)?.[1];
  const price = parsePrice(`${hotel.priceRange || ''} ${priceMatch || ''}`, cfg.defaultPrice);
  const amenityNames = (Array.isArray(hotel.amenityFeature) ? hotel.amenityFeature : [])
    .map((a) => a?.name)
    .filter(Boolean);
  const features = mapFeatures(amenityNames, `${rawDesc} ${html.slice(0, 8000)}`);

  const p2 = `Guests have access to ${features.slice(0, 6).join(', ').toLowerCase()}, with check-in at ${formatTime12(hotel.checkinTime, '2:00 PM')} and check-out by ${formatTime12(hotel.checkoutTime, '12:00 PM')}.`;
  const descHtml = sanitizeDescriptionHtml([rawDesc, p2]);

  const slugPart = url.split('/').filter(Boolean).pop();
  const photos = await downloadAndSavePhotos(imgCandidates, `${slugify(cityName)}-${slugPart}`.slice(0, 55), title);
  if (!photos.length) return null;

  return {
    cityName,
    source: 'hotelbookingpk.com',
    externalId: `hbpk:${slugPart}`,
    sourceUrl: url,
    title,
    location,
    bedrooms: Number(hotel.numberOfRooms) || 10,
    bathrooms: Number(hotel.numberOfRooms) || 10,
    price,
    maxGuests: 4,
    checkInTime: formatTime12(hotel.checkinTime, '2:00 PM'),
    checkOutTime: formatTime12(hotel.checkoutTime, '12:00 PM'),
    features,
    description: descHtml,
    contactNumber: phone || DEFAULT_FALLBACK_PHONE,
    whatsappNumber: phone || DEFAULT_FALLBACK_PHONE,
    ...(phone ? { sourceOwnerPhone: phone, sourceOwnerWhatsapp: phone } : {}),
    latitude: Number(lat.toFixed(6)),
    longitude: Number(lng.toFixed(6)),
    photos,
  };
}

async function scrapeDirectSite(key, cityName, cfg) {
  if (key === 'g12guesthouse') {
    const url = 'https://g12guesthouse.pk/';
    const html = await fetchText(url);
    if (!html) return null;
    const phone = normalizePhone(html.match(/(?:\+92|03)\d[\d\s-]{8,12}/)?.[0]) || '03016002237';
    const imgCandidates = [
      ...new Set(
        (html.match(/https:\/\/g12guesthouse\.pk\/photos\/full\/[^"'\s]+\.(?:jpg|jpeg|png|webp)/gi) || []),
      ),
    ];
    const photos = await downloadAndSavePhotos(imgCandidates, 'sargodha-g12-family-guest-house', 'G12 Family Guest House');
    if (!photos.length) return null;
    const features = mapFeatures(
      ['WiFi', 'AC', 'Parking', 'Family rooms', 'Geyser', 'Kitchen', 'Garden', 'Balcony', 'CCTV'],
      html.slice(0, 15000),
    );
    return {
      cityName,
      source: 'official-website',
      externalId: 'web:g12guesthouse.pk',
      sourceUrl: url,
      title: 'G12 Family Guest House Sargodha',
      location: 'Main Road, New Satellite Town, Sargodha',
      bedrooms: 8,
      bathrooms: 8,
      price: parsePrice(html.match(/PKR\s*([\d,]+)/i)?.[1], 6400),
      maxGuests: 4,
      checkInTime: '2:00 PM',
      checkOutTime: '12:00 PM',
      features,
      description: sanitizeDescriptionHtml([
        'G12 Family Guest House in New Satellite Town, Sargodha offers clean, private furnished bedrooms with attached bathrooms, split air conditioning, geysers and high-speed WiFi.',
        'Ideal for families and business travellers visiting Sargodha, featuring a quiet garden, balcony seating, shared kitchen access and secure on-site parking.',
      ]),
      contactNumber: phone,
      whatsappNumber: phone,
      sourceOwnerName: 'G12 Family Guest House',
      sourceOwnerPhone: phone,
      sourceOwnerWhatsapp: phone,
      latitude: 32.0715,
      longitude: 72.6889,
      photos,
    };
  }

  if (key === 'theneststays') {
    const url = 'https://theneststays.com/';
    const html = await fetchText(url);
    if (!html) return null;
    const phone = normalizePhone(html.match(/(?:\+92|03)\d[\d\s-]{8,12}/)?.[0]) || '03001468362';
    const relImgs = [...new Set(html.match(/\/media\/images\/[^"'\s]+\.(?:jpg|jpeg|png|webp)/gi) || [])].map(
      (p) => `https://theneststays.com${p}`,
    );
    const absImgs = [...new Set(html.match(/https:\/\/theneststays\.com\/media\/images\/[^"'\s]+\.(?:jpg|jpeg|png|webp)/gi) || [])];
    const photos = await downloadAndSavePhotos([...absImgs, ...relImgs], 'gujranwala-the-nest-stays', 'The Nest Stays Gujranwala');
    if (!photos.length) return null;
    const features = mapFeatures(
      ['WiFi', 'AC', 'Smart TV', 'Family rooms', 'Parking', '24-hour front desk', 'Power backup', 'Security'],
      html,
    );
    return {
      cityName,
      source: 'official-website',
      externalId: 'web:theneststays.com',
      sourceUrl: url,
      title: 'The Nest Stays Guest House Gujranwala',
      location: 'Mufti Colony, opposite UCP, Gujranwala',
      bedrooms: 10,
      bathrooms: 10,
      price: 6000,
      maxGuests: 4,
      checkInTime: '2:00 PM',
      checkOutTime: '12:00 PM',
      features,
      description: sanitizeDescriptionHtml([
        'The Nest Stays is a modern family-friendly guest house in Mufti Colony, Gujranwala, located opposite UCP with easy access to main GT Road.',
        'All rooms feature air conditioning, Smart TV, attached bathrooms, wooden wardrobes, reliable WiFi and 24-hour reception support.',
      ]),
      contactNumber: phone,
      whatsappNumber: phone,
      sourceOwnerName: 'The Nest Stays',
      sourceOwnerPhone: phone,
      sourceOwnerWhatsapp: phone,
      latitude: 32.1617,
      longitude: 74.1883,
      photos,
    };
  }

  if (key === 'embassyhyderabad') {
    const url = 'https://embassyguesthousehyderabad.com/';
    const html = await fetchText(url);
    if (!html) return null;
    const phone = normalizePhone(html.match(/(?:\+92|03)\d[\d\s-]{8,12}/)?.[0]) || '03023488788';
    const relImgs = [
      'images/exterior-entrance.jpeg',
      'images/room-deluxe-1.jpeg',
      'images/room-double-1.jpeg',
      'images/room-twin-1.jpeg',
      'images/reception.jpeg',
    ].map((p) => `https://embassyguesthousehyderabad.com/${p}`);
    const photos = await downloadAndSavePhotos(relImgs, 'hyderabad-embassy-inn-guest-house', 'Embassy Inn Guest House Hyderabad');
    if (!photos.length) return null;
    const features = mapFeatures(
      ['WiFi', 'AC', 'Parking', 'Family rooms', 'Breakfast', '24-hour security', 'Solar backup'],
      html,
    );
    return {
      cityName,
      source: 'official-website',
      externalId: 'web:embassyguesthousehyderabad.com',
      sourceUrl: url,
      title: 'Embassy Inn Guest House Hyderabad',
      location: 'Main Auto Bahn Road, Unit 3, Latifabad, Hyderabad',
      bedrooms: 12,
      bathrooms: 12,
      price: 5500,
      maxGuests: 4,
      checkInTime: '2:00 PM',
      checkOutTime: '12:00 PM',
      features,
      description: sanitizeDescriptionHtml([
        'Embassy Inn Guest House is located just off Main Auto Bahn Road in Latifabad Unit 3, Hyderabad, offering air-conditioned deluxe, double and twin rooms with attached bathrooms.',
        'Facilities include free WiFi, on-site parking, halal breakfast, solar power backup and round-the-clock security for families and corporate guests.',
      ]),
      contactNumber: phone,
      whatsappNumber: phone,
      sourceOwnerName: 'Embassy Inn Guest House',
      sourceOwnerPhone: phone,
      sourceOwnerWhatsapp: phone,
      latitude: 25.3679,
      longitude: 68.3484,
      photos,
    };
  }

  return null;
}

/* ────────────────────────────── Scrape Mode ─────────────────────────────── */

async function runScrape() {
  console.log('Starting real guest house scraping across all 25 cities...\n');
  const allListings = [];
  const seenTitles = new Set();
  const seenUrls = new Set();

  const tryAdd = (item) => {
    if (!item || !item.photos || !item.photos.length) return false;
    const tKey = `${item.cityName}:${slugify(item.title)}`;
    if (seenTitles.has(tKey) || seenUrls.has(item.sourceUrl)) return false;
    seenTitles.add(tKey);
    seenUrls.add(item.sourceUrl);
    allListings.push(item);
    return true;
  };

  for (const [cityName, cfg] of Object.entries(CITY_CONFIG)) {
    const cityItems = [];
    const need = () => cityItems.length < cfg.target;

    // 1. Direct official websites (where available — give authentic owner phones!)
    if (cfg.directPages) {
      for (const key of cfg.directPages) {
        if (!need()) break;
        const item = await scrapeDirectSite(key, cityName, cfg);
        if (tryAdd(item)) {
          cityItems.push(item);
          console.log(`  [${cityName}] + direct: ${item.title} (${item.photos.length} photos)`);
        }
      }
    }

    // 2. HotelBookingPK direct URLs
    if (cfg.hbpkUrls) {
      for (const u of cfg.hbpkUrls) {
        if (!need()) break;
        const item = await scrapeHotelBookingPkPage(u, cityName, cfg);
        if (tryAdd(item)) {
          cityItems.push(item);
          console.log(`  [${cityName}] + hbpk: ${item.title} (${item.photos.length} photos)`);
        }
      }
    }

    // 3. Staezy direct slugs (if specified)
    if (cfg.staezyDirectSlugs) {
      for (const s of cfg.staezyDirectSlugs) {
        if (!need()) break;
        const item = await scrapeStaezyPage(s, cityName, cfg);
        if (tryAdd(item)) {
          cityItems.push(item);
          console.log(`  [${cityName}] + staezy: ${item.title} (${item.photos.length} photos)`);
        }
      }
    }

    // 4. Staezy city listing pages (collect candidate slugs, prefer "guest-house" names first)
    if (cfg.staezyPaths && need()) {
      const slugs = new Set();
      for (const p of cfg.staezyPaths) {
        const html = await fetchText(`https://www.staezy.pk/cities/${p}`);
        if (!html) continue;
        for (const m of html.matchAll(/\/hostel\/([a-z0-9-]+)/g)) {
          const s = m[1];
          if (!isStudentHostel(s, s.replace(/-/g, ' '))) slugs.add(s);
        }
      }
      // Prioritize slugs mentioning guest-house / lodge / inn / cottage / suites
      const ordered = [...slugs].sort((a, b) => {
        const score = (x) =>
          (/guest-?house/i.test(x) ? 3 : 0) +
          (/lodge|inn|cottage|villa|residency|retreat|suites/i.test(x) ? 2 : 0) +
          (/hotel|resort/i.test(x) ? 1 : 0);
        return score(b) - score(a);
      });

      for (const s of ordered) {
        if (!need()) break;
        const item = await scrapeStaezyPage(s, cityName, cfg);
        if (tryAdd(item)) {
          cityItems.push(item);
          console.log(`  [${cityName}] + staezy: ${item.title} (${item.photos.length} photos, Rs ${item.price})`);
        }
        await sleep(150);
      }
    }

    // 5. Ohotel direct URLs
    if (cfg.ohotelDirectUrls && need()) {
      for (const u of cfg.ohotelDirectUrls) {
        if (!need()) break;
        const item = await scrapeOhotelPage(u, cityName, cfg);
        if (tryAdd(item)) {
          cityItems.push(item);
          console.log(`  [${cityName}] + ohotel: ${item.title} (${item.photos.length} photos, Rs ${item.price})`);
        }
        await sleep(200);
      }
    }

    // 6. Ohotel city list fallback if still below target
    if (cfg.ohotelList && need()) {
      const html = await fetchText(cfg.ohotelList);
      if (html) {
        const jlds = extractJsonLds(html);
        const itemList = jlds.find((j) => j['@type'] === 'ItemList')?.itemListElement || [];
        const urls = itemList
          .map((x) => x?.item?.url)
          .filter(Boolean)
          .sort((a, b) => {
            const score = (u) => (/guest|lodge|inn|cottage|villa|residency/i.test(u) ? 2 : 0);
            return score(b) - score(a);
          });
        for (const u of urls) {
          if (!need()) break;
          const item = await scrapeOhotelPage(u, cityName, cfg);
          if (tryAdd(item)) {
            cityItems.push(item);
            console.log(`  [${cityName}] + ohotel-list: ${item.title} (${item.photos.length} photos, Rs ${item.price})`);
          }
          await sleep(200);
        }
      }
    }

    console.log(`=> ${cityName}: ${cityItems.length}/${cfg.target} listings collected\n`);
  }

  fs.mkdirSync(path.dirname(SCRATCH_FILE), { recursive: true });
  fs.writeFileSync(SCRATCH_FILE, JSON.stringify({ scrapedAt: new Date().toISOString(), listings: allListings }, null, 2));
  console.log(`\nSaved ${allListings.length} total real listings to ${SCRATCH_FILE}`);
}

/* ────────────────────────────── Import Mode ─────────────────────────────── */

function readEnvUri() {
  if (process.env.MONGODB_URI) return process.env.MONGODB_URI;
  const file = path.join(ROOT, 'apps', 'api', '.env');
  const line =
    fs.existsSync(file) &&
    fs.readFileSync(file, 'utf8').split(/\r?\n/).find((l) => l.startsWith('MONGODB_URI='));
  return line ? line.slice('MONGODB_URI='.length).trim() : '';
}

function matchAreaForListing(item, cityAreas, defaultAreaName) {
  const haystack = `${item.title} ${item.location} ${item.sourceUrl}`.toLowerCase();
  const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const hNorm = norm(haystack);

  // Common Pakistani area spelling variations
  const aliases = {
    'gulberg iii': ['gulberg 3', 'gulberg iii'],
    'peoples colony no 1': ['peoples colony', 'peoples colony 1'],
    'autobahn road': ['auto bhan', 'autobahn'],
    'university road': ['university town', 'university rd'],
    'shah rukn-e-alam colony': ['shah rukn e alam', 'shah rukan e alam'],
    'karimabad': ['karimabad', 'baltit'],
    'fizagat': ['fizaghat', 'fizagat'],
    'mandian': ['ayub medical', 'mandian'],
    'dha phase 6': ['dha phase 6', 'phase 6 dha', 'defence phase 6'],
    'dha phase 5': ['dha phase 5', 'phase 5 dha', 'defence phase 5'],
    'dha phase 2': ['dha phase 2', 'phase 2 dha'],
    'bahria town phase 8': ['bahria town phase 8', 'phase 8 bahria'],
    'bahria town phase 7': ['bahria town phase 7', 'phase 7 bahria'],
  };

  let best = null;
  let bestScore = 0;

  for (const area of cityAreas) {
    const aNorm = norm(area.name);
    let score = 0;

    if (hNorm.includes(aNorm)) {
      score = aNorm.length + 10;
    } else if (aliases[area.name.toLowerCase()]) {
      for (const al of aliases[area.name.toLowerCase()]) {
        if (hNorm.includes(al)) {
          score = al.length + 8;
          break;
        }
      }
    }
    // Check compact sector match like f7 -> f 7
    const compact = aNorm.replace(/\s+/g, '');
    if (!score && compact.length >= 2 && haystack.replace(/[^a-z0-9]/g, '').includes(compact)) {
      score = compact.length + 2;
    }

    if (score > bestScore) {
      bestScore = score;
      best = area;
    }
  }

  if (best) return best;
  const def = cityAreas.find((a) => a.name.toLowerCase() === defaultAreaName.toLowerCase());
  return def || cityAreas[0];
}

function polishTitle(raw) {
  let t = cleanText(raw)
    .replace(/\(\s+/g, '(')
    .replace(/\s+\(/g, ' (')
    .replace(/\s+\)/g, ')')
    .replace(/\s*,\s*/g, ', ')
    .trim();

  const keepUpper = /^(DHA|G11|G12|G-11|F-6|F-7|F-8|F-10|F-11|PECHS|AM|GT|UCP|AJK|PTDC|STDC|SH)$/i;
  const keepLower = new Set(['and', 'of', 'in', 'the', 'for', 'at', 'by', 'on', 'only']);

  const words = t.split(/\s+/);
  t = words
    .map((word, i) => {
      // Handle slash/hyphen/parenthesis compounds cleanly
      return word.replace(/[A-Za-z0-9-]+/g, (part) => {
        if (keepUpper.test(part)) return part.toUpperCase();
        const low = part.toLowerCase();
        if (low === 'guesthouse') return 'Guest House';
        if (low === 'royalinn') return 'Royal Inn';
        if (low === 'moonlodges') return 'Moon Lodges';
        if (low === 'nathiagali') return 'Nathia Gali';
        if (i > 0 && keepLower.has(low) && part === part.toLowerCase()) return low;
        if (/^[A-Z0-9]{2,}$/.test(part) && !keepUpper.test(part)) {
          return part[0].toUpperCase() + part.slice(1).toLowerCase();
        }
        return part[0].toUpperCase() + part.slice(1);
      });
    })
    .join(' ');

  return t;
}

async function runImport() {
  if (!fs.existsSync(SCRATCH_FILE)) {
    console.error(`Scraped file not found: ${SCRATCH_FILE}. Run with --scrape first.`);
    process.exit(1);
  }
  const uri = readEnvUri();
  if (!/^mongodb:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/[\w-]+$/.test(uri)) {
    console.error(`Refusing: MONGODB_URI must be local. Got "${uri}"`);
    process.exit(1);
  }

  const data = JSON.parse(fs.readFileSync(SCRATCH_FILE, 'utf8'));
  const listings = data.listings || [];
  if (!listings.length) {
    console.error('No listings in scraped file.');
    process.exit(1);
  }

  const realPhones = fs.existsSync(REAL_PHONES_FILE)
    ? JSON.parse(fs.readFileSync(REAL_PHONES_FILE, 'utf8'))
    : {};

  const client = await MongoClient.connect(uri);
  const db = client.db();
  const now = new Date();

  const admin =
    (await db.collection('users').findOne({ email: 'admin@guesthouse.local' })) ||
    (await db.collection('users').findOne({ role: 'ADMIN' }));
  if (!admin) {
    throw new Error('No ADMIN user found in MongoDB.');
  }

  const cities = await db.collection('cities').find({}).toArray();
  const areas = await db.collection('areas').find({ mergedInto: { $exists: false } }).toArray();
  const cityByName = new Map(cities.map((c) => [c.name, c]));
  const areasByCity = new Map();
  for (const a of areas) {
    const k = String(a.city);
    if (!areasByCity.has(k)) areasByCity.set(k, []);
    areasByCity.get(k).push(a);
  }

  // Delete all old listings and old property media rows
  const delProps = await db.collection('properties').deleteMany({});
  const delMedia = await db.collection('media').deleteMany({ folder: 'properties' });
  console.log(`Deleted ${delProps.deletedCount} existing properties and ${delMedia.deletedCount} property media records.`);

  // Clean stale cached property thumbnails under uploads/.thumbs/*/properties (never touch cities)
  const thumbsDir = path.join(ROOT, 'uploads', '.thumbs');
  if (fs.existsSync(thumbsDir)) {
    for (const widthDir of fs.readdirSync(thumbsDir)) {
      const propCache = path.join(thumbsDir, widthDir, 'properties');
      if (fs.existsSync(propCache)) {
        fs.rmSync(propCache, { recursive: true, force: true });
      }
    }
  }

  const propDocs = [];
  const mediaDocs = [];
  const featuredDone = new Set();
  let withRealPhone = 0;

  for (let idx = 0; idx < listings.length; idx++) {
    const item = listings[idx];
    const city = cityByName.get(item.cityName);
    if (!city) {
      throw new Error(`City not found in DB: ${item.cityName}`);
    }
    const cityAreas = areasByCity.get(String(city._id)) || [];
    if (!cityAreas.length) {
      throw new Error(`No areas found for city: ${item.cityName}`);
    }

    const cfg = CITY_CONFIG[item.cityName];
    const matchedArea = matchAreaForListing(item, cityAreas, cfg.defaultArea);
    const propId = new ObjectId();
    const cleanTitle = polishTitle(item.title);
    const slug = idSlug(cleanTitle, propId);

    const isFeatured = FEATURED_CITIES.has(item.cityName) && !featuredDone.has(item.cityName);
    if (isFeatured) featuredDone.add(item.cityName);

    const features = [...new Set(item.features || [])].filter((f) => CANONICAL_FEATURES.has(f));
    if (/\bladies\s+only\b/i.test(`${cleanTitle} ${item.description}`) && !features.includes('Ladies only')) {
      features.push('Ladies only');
    }

    const phoneEntry = realPhones[item.externalId] || {};
    const rawPhone = String(phoneEntry.phone || item.sourceOwnerPhone || '').replace(/\D/g, '');
    const rawWa = String(phoneEntry.whatsapp || item.sourceOwnerWhatsapp || '').replace(/\D/g, '');
    const sourceOwnerPhone = rawPhone && !BLACKLIST_PHONES.has(rawPhone) ? rawPhone : undefined;
    const sourceOwnerWhatsapp = rawWa && !BLACKLIST_PHONES.has(rawWa) ? rawWa : undefined;
    if (sourceOwnerPhone) withRealPhone++;

    const sourceOwnerName = item.sourceOwnerName || cleanTitle;
    const sourceOwnerProfileUrl =
      item.source === 'official-website'
        ? item.sourceUrl
        : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${cleanTitle}, ${item.cityName}, Pakistan`)}`;

    const mainPhotoUrl = item.photos[0].url;
    const additionalPhotosUrls = item.photos.slice(1).map((p) => p.url);
    const createdAt = new Date(now.getTime() - idx * 60_000);

    propDocs.push({
      _id: propId,
      listingType: 'rent',
      propertyType: 'guest-house',
      slug,
      title: cleanTitle,
      location: item.location,
      bedrooms: item.bedrooms,
      bathrooms: item.bathrooms,
      areaSize: 0,
      price: item.price,
      maxGuests: item.maxGuests || 4,
      checkInTime: item.checkInTime || '2:00 PM',
      checkOutTime: item.checkOutTime || '12:00 PM',
      marla: 0,
      kanal: 0,
      description: item.description,
      contactNumber: DEFAULT_FALLBACK_PHONE,
      whatsappNumber: DEFAULT_FALLBACK_PHONE,
      features,
      area: new ObjectId(matchedArea._id),
      mainPhotoUrl,
      additionalPhotosUrls,
      moderationScore: 0,
      moderationReasons: [],
      autoPublished: false,
      owner: new ObjectId(admin._id),
      isFeatured,
      ...(isFeatured ? { featuredAt: now, featuredBy: 'admin' } : {}),
      status: 'approved',
      availability: 'available',
      source: item.source,
      externalId: item.externalId,
      sourceUrl: item.sourceUrl,
      sourceOwnerName,
      sourceOwnerProfileUrl,
      ...(sourceOwnerPhone ? { sourceOwnerPhone } : {}),
      ...(sourceOwnerWhatsapp ? { sourceOwnerWhatsapp } : {}),
      latitude: item.latitude,
      longitude: item.longitude,
      views: 0,
      impressions: 0,
      phoneClicks: 0,
      whatsappClicks: 0,
      createdAt,
      updatedAt: now,
    });

    for (const p of item.photos) {
      mediaDocs.push({
        url: p.url,
        thumbUrl: p.thumbUrl,
        key: p.key,
        mime: 'image/webp',
        width: p.width,
        height: p.height,
        sizeBytes: p.sizeBytes,
        originalName: p.originalName,
        title: `${cleanTitle} photo`,
        alt: p.alt,
        caption: '',
        altSource: 'auto',
        aiStatus: 'skipped',
        placeholder: '',
        color: '',
        folder: 'properties',
        uploadedBy: new ObjectId(admin._id),
        imported: true,
        kind: 'image',
        durationSec: 0,
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  await db.collection('properties').insertMany(propDocs);
  if (mediaDocs.length) {
    await db.collection('media').insertMany(mediaDocs);
  }

  console.log(`Inserted ${propDocs.length} real properties under admin (${admin.email}) and ${mediaDocs.length} media records.`);
  console.log(`Admin real owner phone populated on ${withRealPhone}/${propDocs.length} listings.`);
  console.log(`Featured listings set: ${featuredDone.size} (${[...featuredDone].join(', ')})`);
  await client.close();
}

(async () => {
  const mode = process.argv[2];
  if (mode === '--scrape') {
    await runScrape();
  } else if (mode === '--import') {
    await runImport();
  } else {
    console.error('Usage: node scripts/scrape-real-listings.js <--scrape|--import>');
    process.exit(1);
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
