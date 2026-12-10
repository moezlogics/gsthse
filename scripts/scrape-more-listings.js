/*
 * GuestHouse.com.pk — incrementally scrape & append MORE real Pakistani guest houses
 * across ONLY the 25 existing cities, requiring 100% verified real owner phones
 * (for admin panel) + >= 2 verified local WebP photos per listing.
 *
 *   node scripts/scrape-more-listings.js --scrape   (network + image download)
 *   node scripts/scrape-more-listings.js --import   (incremental MongoDB append, NO deleteMany)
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
const SCRATCH_DIR = 'C:\\Users\\xomoe\\.gemini\\antigravity\\brain\\5b648e25-63fb-4aef-bb41-0559184538c0\\scratch';
const SNAPSHOT_FILE = path.join(SCRATCH_DIR, 'existing-db-snapshot.json');
const BATCH2_FILE = path.join(SCRATCH_DIR, 'scraped-batch2.json');

const BLACKLIST_PHONES = new Set(['03350977787', '03030119992', '03001234567', '03052736792']);
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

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

/** Exact 25 seeded cities in DB — NEVER add new cities. */
const CITY_CONFIG = {
  Islamabad: {
    target: 25,
    overflowCap: 35,
    lat: 33.6844,
    lng: 73.0479,
    maxKm: 40,
    defaultArea: 'f-7',
    defaultPrice: 7000,
    ohotelList: 'https://ohotel.pk/hotels/pakistan/islamabad-2124',
  },
  Lahore: {
    target: 25,
    overflowCap: 35,
    lat: 31.5204,
    lng: 74.3587,
    maxKm: 40,
    defaultArea: 'gulberg iii',
    defaultPrice: 6500,
    ohotelList: 'https://ohotel.pk/hotels/pakistan/lahore-9644',
  },
  Karachi: {
    target: 25,
    overflowCap: 35,
    lat: 24.8607,
    lng: 67.0011,
    maxKm: 40,
    defaultArea: 'clifton',
    defaultPrice: 7500,
    ohotelList: 'https://ohotel.pk/hotels/pakistan/karachi-11099',
  },
  Rawalpindi: {
    target: 14,
    overflowCap: 22,
    lat: 33.5651,
    lng: 73.0169,
    maxKm: 35,
    defaultArea: 'satellite town',
    defaultPrice: 5000,
    ohotelList: 'https://ohotel.pk/hotels/pakistan/rawalpindi-11463',
  },
  Murree: {
    target: 14,
    overflowCap: 22,
    lat: 33.907,
    lng: 73.3943,
    maxKm: 30,
    defaultArea: 'mall road',
    defaultPrice: 6000,
    ohotelList: 'https://ohotel.pk/hotels/pakistan/murree-55803',
  },
  Swat: {
    target: 14,
    overflowCap: 22,
    lat: 35.02,
    lng: 72.45,
    maxKm: 65,
    defaultArea: 'mingora',
    defaultPrice: 5500,
  },
  Hunza: {
    target: 14,
    overflowCap: 22,
    lat: 36.3167,
    lng: 74.65,
    maxKm: 65,
    defaultArea: 'karimabad',
    defaultPrice: 6000,
  },
  Skardu: {
    target: 14,
    overflowCap: 22,
    lat: 35.2971,
    lng: 75.6333,
    maxKm: 65,
    defaultArea: 'skardu city',
    defaultPrice: 6000,
    ohotelList: 'https://ohotel.pk/hotels/pakistan/skardu-58236',
  },
  Naran: {
    target: 14,
    overflowCap: 22,
    lat: 34.9093,
    lng: 73.6507,
    maxKm: 55,
    defaultArea: 'naran bazaar',
    defaultPrice: 6500,
  },
  Peshawar: {
    target: 14,
    overflowCap: 22,
    lat: 34.0151,
    lng: 71.5249,
    maxKm: 40,
    defaultArea: 'university road',
    defaultPrice: 5500,
    ohotelList: 'https://ohotel.pk/hotels/pakistan/peshawar-11461',
  },
  Faisalabad: {
    target: 14,
    overflowCap: 22,
    lat: 31.4504,
    lng: 73.135,
    maxKm: 40,
    defaultArea: 'peoples colony no 1',
    defaultPrice: 5000,
    ohotelList: 'https://ohotel.pk/hotels/pakistan/faisalabad-37689',
  },
  Abbottabad: {
    target: 9,
    overflowCap: 15,
    lat: 34.1688,
    lng: 73.2215,
    maxKm: 35,
    defaultArea: 'jinnahabad',
    defaultPrice: 5500,
  },
  Multan: {
    target: 9,
    overflowCap: 15,
    lat: 30.1575,
    lng: 71.5249,
    maxKm: 40,
    defaultArea: 'gulgasht colony',
    defaultPrice: 5500,
    ohotelList: 'https://ohotel.pk/hotels/pakistan/multan-25785',
  },
  'Nathia Gali': {
    target: 9,
    overflowCap: 14,
    lat: 34.0729,
    lng: 73.3812,
    maxKm: 25,
    defaultArea: 'nathia gali bazaar',
    defaultPrice: 7000,
    ohotelList: 'https://ohotel.pk/hotels/pakistan/nathia-gali-529974',
  },
  Muzaffarabad: {
    target: 9,
    overflowCap: 14,
    lat: 34.37,
    lng: 73.4711,
    maxKm: 45,
    defaultArea: 'upper chattar',
    defaultPrice: 5500,
  },
  Gilgit: {
    target: 9,
    overflowCap: 14,
    lat: 35.9208,
    lng: 74.308,
    maxKm: 45,
    defaultArea: 'jutial',
    defaultPrice: 5500,
  },
  Chitral: {
    target: 9,
    overflowCap: 14,
    lat: 35.8518,
    lng: 71.7864,
    maxKm: 60,
    defaultArea: 'chitral town',
    defaultPrice: 5000,
  },
  Bahawalpur: {
    target: 6,
    overflowCap: 10,
    lat: 29.3956,
    lng: 71.6836,
    maxKm: 40,
    defaultArea: 'model town a',
    defaultPrice: 5000,
    ohotelList: 'https://ohotel.pk/hotels/pakistan/bahawalpur-45821',
  },
  Hyderabad: {
    target: 6,
    overflowCap: 10,
    lat: 25.396,
    lng: 68.3578,
    maxKm: 40,
    defaultArea: 'autobahn road',
    defaultPrice: 5000,
    ohotelList: 'https://ohotel.pk/hotels/pakistan/hyderabad-110096',
  },
  Sialkot: {
    target: 6,
    overflowCap: 10,
    lat: 32.4945,
    lng: 74.5229,
    maxKm: 40,
    defaultArea: 'cantt',
    defaultPrice: 5500,
  },
  Quetta: {
    target: 6,
    overflowCap: 10,
    lat: 30.1798,
    lng: 66.975,
    maxKm: 40,
    defaultArea: 'airport road',
    defaultPrice: 5500,
    ohotelList: 'https://ohotel.pk/hotels/pakistan/quetta-37534',
  },
  Gujranwala: {
    target: 5,
    overflowCap: 8,
    lat: 32.1877,
    lng: 74.1945,
    maxKm: 40,
    defaultArea: 'satellite town',
    defaultPrice: 5500,
    ohotelList: 'https://ohotel.pk/hotels/pakistan/gujranwala-520846',
  },
  Sargodha: {
    target: 5,
    overflowCap: 8,
    lat: 32.0836,
    lng: 72.6711,
    maxKm: 40,
    defaultArea: 'satellite town',
    defaultPrice: 5500,
  },
  Sahiwal: {
    target: 5,
    overflowCap: 8,
    lat: 30.6682,
    lng: 73.1114,
    maxKm: 40,
    defaultArea: 'farid town',
    defaultPrice: 4500,
  },
  Sukkur: {
    target: 5,
    overflowCap: 8,
    lat: 27.7052,
    lng: 68.8574,
    maxKm: 40,
    defaultArea: 'military road',
    defaultPrice: 4500,
  },
};

const CITY_SUBTOWN_ALIASES = [
  ['Islamabad', /\bislamabad\b/i],
  ['Rawalpindi', /\b(?:rawalpindi|pindi|chaklala|bahria town)\b/i],
  ['Lahore', /\blahore\b/i],
  ['Karachi', /\bkarachi\b/i],
  ['Faisalabad', /\bfaisalabad\b/i],
  ['Peshawar', /\bpeshawar\b/i],
  ['Abbottabad', /\babbottabad\b/i],
  ['Murree', /\b(?:murree|bhurban|patriata|new murree)\b/i],
  ['Nathia Gali', /\b(?:nathia\s*gali|nathiagali|ayubia|dunga\s*gali|changla\s*gali)\b/i],
  ['Swat', /\b(?:swat|mingora|kalam|madyan|bahrain|malam\s*jabba|fizagat)\b/i],
  ['Hunza', /\b(?:hunza|karimabad|aliabad|gulmit|passu|baltit|attabad)\b/i],
  ['Skardu', /\b(?:skardu|khaplu|shigar|shangrila|katpana)\b/i],
  ['Naran', /\b(?:naran|kaghan|batakundi|shogran)\b/i],
  ['Muzaffarabad', /\bmuzaffarabad\b/i],
  ['Chitral', /\b(?:chitral|booni|kalash)\b/i],
  ['Gilgit', /\b(?:gilgit|jutial|danyor)\b/i],
  ['Sialkot', /\bsialkot\b/i],
  ['Sahiwal', /\bsahiwal\b/i],
  ['Sukkur', /\bsukkur\b/i],
  ['Quetta', /\bquetta\b/i],
  ['Gujranwala', /\bgujranwala\b/i],
  ['Sargodha', /\bsargodha\b/i],
  ['Bahawalpur', /\bbahawalpur\b/i],
  ['Multan', /\bmultan\b/i],
  ['Hyderabad', /\bhyderabad\b/i],
];

const BAD_MULK_IMG_RE =
  /alamy\.|dreamstime\.|shutterstock\.|istockphoto\.|gettyimages\.|123rf\.|depositphotos\.|vecteezy\.|freepik\.|ytimg\.|youtu\.be|mulk\.pk\/brand|og-default|placeholder|stockcake|wikipedia\.org|wikimedia\.org|pinterest\.|pinimg\.|blogpakistan|logo|favicon|icon|avatar/i;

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

const CITY_WORDS_RE =
  /\b(pakistan|pk|islamabad|lahore|karachi|rawalpindi|faisalabad|peshawar|abbottabad|murree|swat|hunza|skardu|naran|nathia\s*gali|nathiagali|muzaffarabad|chitral|gilgit|sialkot|sahiwal|sukkur|quetta|gujranwala|sargodha|bahawalpur|multan|hyderabad)\b/g;

function normKey(s) {
  let decoded = '';
  try {
    decoded = decodeURIComponent(String(s || ''));
  } catch {
    decoded = String(s || '');
  }
  return decoded
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(CITY_WORDS_RE, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const GENERIC_TOKENS = new Set([
  'the',
  'a',
  'an',
  'in',
  'at',
  'of',
  'and',
  'for',
  'by',
  'on',
  'guest',
  'house',
  'guesthouse',
  'hotel',
  'hotels',
  'inn',
  'lodge',
  'lodges',
  'resort',
  'resorts',
  'cottage',
  'cottages',
  'villa',
  'villas',
  'residency',
  'retreat',
  'suites',
  'suite',
  'rooms',
  'room',
  'family',
  'home',
  'hostel',
  'place',
  'stay',
  'stays',
  'pakistan',
  'pk',
]);

function distinctiveTokens(s) {
  return normKey(s)
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !GENERIC_TOKENS.has(w));
}

function titleJaccard(a, b) {
  const ta = new Set(distinctiveTokens(a));
  const tb = new Set(distinctiveTokens(b));
  if (!ta.size || !tb.size) {
    return normKey(a) === normKey(b) ? 1 : 0;
  }
  let inter = 0;
  for (const t of ta) if (tb.has(t)) inter++;
  const union = new Set([...ta, ...tb]).size;
  return union ? inter / union : 0;
}

function normalizePkPhone(raw) {
  if (!raw) return null;
  let d = String(raw).replace(/\D/g, '');
  if (d.startsWith('0092')) d = '0' + d.slice(4);
  else if (d.startsWith('92') && d.length >= 11 && d.length <= 12) d = '0' + d.slice(2);
  if (!d.startsWith('0') && d.startsWith('3') && d.length === 10) d = '0' + d;

  if (d.length < 9 || d.length > 12) return null;
  if (BLACKLIST_PHONES.has(d)) return null;
  if (/^03(\d)\1{8}$/.test(d)) return null;
  if (/000000|111111|222222|1234567/.test(d)) return null;

  if (/^03\d{9}$/.test(d)) {
    return { phone: d, whatsapp: d };
  }
  if (/^0(?:21|42|51|61|71|81|91)\d{7,8}$/.test(d)) {
    return { phone: d, whatsapp: undefined };
  }
  if (/^0[2456789]\d{2}\d{6,7}$/.test(d)) {
    return { phone: d, whatsapp: undefined };
  }
  return null;
}

function mapCityName(rawCity, address = '', lat = null, lng = null) {
  const combined = `${rawCity || ''} ${address || ''}`.trim();
  // Exclude well-known non-target cities first so suburb text doesn't misclassify
  if (/\b(?:jhang|khanewal|swabi|vehari|taxila|wah\s*cantt|attock|chakwal|jhelum|gujrat|kasur|okara|pakpattan|rahim\s*yar\s*khan|dera\s*ghazi\s*khan|mardan|nowshera|charsadda|kohat|bannu|larkana|mirpur|bhimber|kotli|nawabshah|khairpur|ghotki|sadiqabad|chistian|ziarat|lower\s*dir|upper\s*dir|mansehra|haripur|battagram|shangla|buner)\b/i.test(rawCity || '')) {
    return null;
  }

  // Raw locality match
  for (const [city, re] of CITY_SUBTOWN_ALIASES) {
    if (re.test(rawCity || '')) return city;
  }
  // Full address match
  for (const [city, re] of CITY_SUBTOWN_ALIASES) {
    if (re.test(combined)) return city;
  }

  // Geo fallback only if strictly within close radius of a single city (never for Nathia Gali vs Murree ambiguity without name)
  if (lat && lng && !Number.isNaN(lat) && !Number.isNaN(lng)) {
    let best = null;
    let bestD = Infinity;
    for (const [cName, cfg] of Object.entries(CITY_CONFIG)) {
      const d = haversineKm(lat, lng, cfg.lat, cfg.lng);
      if (d <= 22 && d < bestD) {
        bestD = d;
        best = cName;
      }
    }
    if (best) return best;
  }
  return null;
}

function isNonGuestHouse(slugOrUrl, title, desc = '', schemaType = '') {
  const combined = `${slugOrUrl} ${title}`;
  if (
    /\b(boys?|girls?|student|students|female|male|working\s+women|ladies\s+hostel|gents\s+hostel|youth\s+hostel|paying\s+guest|pg\s+hostel|doctors?\s+hostel|hostel\s+for)\b/i.test(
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
    /\b(monthly\s+rent|mess\s+facility|bunk\s+beds?|per\s+bed|shared\s+dorm|hostel\s+for\s+(?:boys|girls|students)|seater\s+room)\b/i.test(
      desc,
    ) &&
    !/guest\s*house|family\s+rooms?/i.test(title)
  ) {
    return true;
  }
  if (
    schemaType &&
    /restaurant|cafe|bakery|marriage|banquet|wedding|salon|clinic|hospital|pharmacy|school|college|university|office|store|shop/i.test(
      schemaType,
    )
  ) {
    return true;
  }
  if (
    /\b(restaurant|cafe|dhaba|catering|marriage\s+hall|banquet|marquee|salon|clinic|pharmacy|estate|builders|property\s+dealer|real\s+estate|travel\s+agency|tour\s+operator|car\s+rental)\b/i.test(
      title,
    ) &&
    !/guest\s*house|guesthouse|lodge|resort|hotel|inn/i.test(title)
  ) {
    return true;
  }
  if (
    schemaType &&
    schemaType.toLowerCase() === 'hostel' &&
    !/guest\s*house|guesthouse|inn|lodge|hotel|cottage|residency|retreat/i.test(title)
  ) {
    return true;
  }
  return false;
}

function fixTitle(raw) {
  let t = cleanText(raw);
  t = t.replace(/\bGuest\s+Hous\b/gi, 'Guest House');
  t = t.replace(/\bHotel\s+Decet\b/gi, 'Hotel Decent');
  t = t.replace(/\s*[-–|—]\s*(Staezy|Ohotel\.pk|HotelBookingPK|Mulk|Nokta|BusinessList).*$/i, '').trim();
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
        .replace(
          /\b(?:staezy(?:\.pk)?|ohotel(?:\.pk)?|mulk(?:\.pk)?|nokta(?:\.pk)?|businesslist(?:\.pk)?|hotelbookingpk(?:\.com)?|booking\.com|agoda|airbnb|tripadvisor)\b/gi,
          '',
        )
        .replace(/https?:\/\/\S+|www\.\S+/gi, '')
        .replace(/\S+@\S+\.\S+/g, '')
        .replace(/(?:\+92|0092|0)[\s-]*(?:3\d{2}|[2456789]\d{1,2})[\s-]*\d{6,8}/g, '')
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
      /* ignore */
    }
  }
  return out;
}

async function fetchText(url, retries = 2) {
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
    } catch {
      if (i === retries - 1) return null;
      await sleep(700 * (i + 1));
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
      if (buf.length < 4000 || buf.length > 15 * 1024 * 1024) {
        throw new Error(`Bad size: ${buf.length}`);
      }
      return buf;
    } catch {
      if (i === retries - 1) return null;
      await sleep(500 * (i + 1));
    }
  }
  return null;
}

function isGoodPhotoUrl(u) {
  if (!u || typeof u !== 'string') return false;
  const low = u.toLowerCase();
  if (/\.(svg|ico|gif)(\?|$)/i.test(low)) return false;
  if (BAD_MULK_IMG_RE.test(low)) return false;
  if (/(og-card|og-hotel|opengraph|guest\d+\.|badge|banner-bg|-sm\.webp)/i.test(low)) return false;
  return (
    /\.(jpe?g|png|webp|avif)(\?|$)/i.test(low) ||
    low.includes('/photos/') ||
    low.includes('r2.dev/') ||
    low.includes('googleusercontent.com/') ||
    low.includes('tripadvisor.com/') ||
    low.includes('bstatic.com/') ||
    low.includes('trvl-media.com/')
  );
}

async function downloadAndSavePhotos(imageUrls, cityName, slugHint, altTitle) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  const uniqueUrls = [...new Set(imageUrls)].filter(isGoodPhotoUrl);
  const hash4 = crypto.createHash('md5').update(`${cityName}:${slugHint}`).digest('hex').slice(0, 6);
  const filePrefix = `gh2-${slugify(cityName)}-${hash4}-${slugify(slugHint).slice(0, 28)}`;
  const saved = [];

  for (let i = 0; i < uniqueUrls.length && saved.length < 5; i++) {
    const imgUrl = uniqueUrls[i];
    const imgHash = crypto.createHash('md5').update(imgUrl).digest('hex').slice(0, 6);
    const stem = `${filePrefix}-${saved.length + 1}-${imgHash}`.slice(0, 82);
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
        if (!meta.width || !meta.height || meta.width < 400 || meta.height < 250) continue;
        const ar = meta.width / meta.height;
        if (ar < 0.5 || ar > 2.5) continue;

        const mainBuf = await sharp(buf, { limitInputPixels: 80e6 })
          .rotate()
          .resize({ width: 1600, withoutEnlargement: true })
          .webp({ quality: 82 })
          .toBuffer();
        const thumbBuf = await sharp(buf, { limitInputPixels: 80e6 })
          .rotate()
          .resize({ width: 480, withoutEnlargement: true })
          .webp({ quality: 78 })
          .toBuffer();

        if (mainBuf.length < 5000) continue;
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
      /* skip invalid image */
    }
  }
  return saved;
}

/* ────────────────────── Directory Phone Lookup & Matching ────────────────── */

const dirCache = new Map();

async function fetchDirectoryEntry(url) {
  if (dirCache.has(url)) return dirCache.get(url);
  const html = await fetchText(url);
  if (!html) {
    dirCache.set(url, null);
    return null;
  }
  const jlds = extractJsonLds(html);
  const place =
    jlds.find((j) => j.address || j.telephone) ||
    jlds.find((j) => ['LodgingBusiness', 'BedAndBreakfast', 'Hotel', 'Resort', 'LocalBusiness'].includes(j['@type']));

  let tel = place?.telephone || '';
  if (!tel) {
    const telHref = html.match(/href=["']tel:([^"']+)["']/i)?.[1];
    if (telHref) tel = telHref;
  }
  const normPhone = normalizePkPhone(tel);
  if (!place || !normPhone) {
    dirCache.set(url, null);
    return null;
  }

  const schemaType = String(place['@type'] || '');
  const title = fixTitle(place.name || '');
  if (!title || isNonGuestHouse(url, title, place.description || '', schemaType)) {
    dirCache.set(url, null);
    return null;
  }

  const lat = Number(place.geo?.latitude) || null;
  const lng = Number(place.geo?.longitude) || null;
  const locality = cleanText(place.address?.addressLocality || '');
  const street = cleanText(place.address?.streetAddress || '');
  const cityName = mapCityName(locality, street, lat, lng);
  if (!cityName) {
    dirCache.set(url, null);
    return null;
  }

  const rawImgs = Array.isArray(place.image) ? place.image : place.image ? [place.image] : [];
  const cleanImgs = rawImgs.filter((x) => typeof x === 'string' && isGoodPhotoUrl(x));

  const entry = {
    url,
    schemaType,
    title,
    cityName,
    locality,
    street,
    lat,
    lng,
    phone: normPhone.phone,
    whatsapp: normPhone.whatsapp,
    imgs: cleanImgs,
    description: cleanText(place.description || ''),
  };
  dirCache.set(url, entry);
  return entry;
}

async function findVerifiedPhoneForCandidate({ title, cityName, lat, lng, slug }, indexes) {
  const candidates = new Set();
  const k1 = normKey(title);
  const k2 = slug ? normKey(slug) : '';
  for (const k of [k1, k2]) {
    if (!k || k.length < 4) continue;
    for (const u of indexes.mulkMap.get(k) || []) candidates.add(u);
    for (const u of indexes.noktaMap.get(k) || []) candidates.add(u);
    for (const u of indexes.blMap.get(k) || []) candidates.add(u);
  }

  // Also try city-filtered partial match by distinctive first 2 words if exact didn't exist
  if (!candidates.size) {
    const dt = distinctiveTokens(title);
    if (dt.length >= 2) {
      const subKey = dt.slice(0, 2).join(' ');
      for (const [k, urls] of indexes.mulkCityIdx.get(cityName) || []) {
        if (k.includes(subKey)) {
          for (const u of urls) candidates.add(u);
        }
      }
    }
  }

  for (const url of candidates) {
    const entry = await fetchDirectoryEntry(url);
    if (!entry) continue;
    if (entry.cityName !== cityName) continue;

    // Cross-validation: if both have coords, require <= 2.5 km AND distinctive token overlap
    const jacc = titleJaccard(title, entry.title);
    const sameNorm = normKey(title) === normKey(entry.title);
    if (lat && lng && entry.lat && entry.lng) {
      const dist = haversineKm(lat, lng, entry.lat, entry.lng);
      if (dist > 2.5) continue;
      if (!sameNorm && jacc < 0.5) continue;
    } else {
      if (!sameNorm && jacc < 0.65) continue;
    }

    return {
      phone: entry.phone,
      whatsapp: entry.whatsapp,
      profileUrl: entry.url,
    };
  }
  return null;
}

/* ────────────────────── Candidate Scrapers ──────────────────────────────── */

async function parseStaezyMetadata(slug) {
  const url = `https://www.staezy.pk/hostel/${slug}`;
  if (isNonGuestHouse(slug, slug.replace(/-/g, ' '))) return null;

  const html = await fetchText(url);
  if (!html) return null;

  const jlds = extractJsonLds(html);
  const lodging = jlds.find((j) =>
    ['BedAndBreakfast', 'LodgingBusiness', 'Hotel', 'Hostel', 'Accommodation', 'Resort'].includes(j['@type']),
  );
  if (!lodging || !lodging.name) return null;

  const title = fixTitle(lodging.name);
  const rawDesc = cleanText(lodging.description || '');
  if (isNonGuestHouse(slug, title, rawDesc, lodging['@type'])) return null;

  const lat = Number(lodging.geo?.latitude) || null;
  const lng = Number(lodging.geo?.longitude) || null;
  const locality = cleanText(lodging.address?.addressLocality || '');
  const street = cleanText(lodging.address?.streetAddress || '');
  const cityName = mapCityName(locality, `${street} ${slug.replace(/-/g, ' ')}`, lat, lng);
  if (!cityName || !CITY_CONFIG[cityName]) return null;

  const cfg = CITY_CONFIG[cityName];
  const finalLat = lat || cfg.lat;
  const finalLng = lng || cfg.lng;
  if (haversineKm(finalLat, finalLng, cfg.lat, cfg.lng) > cfg.maxKm + 30) return null;

  const r2Imgs = [
    ...new Set(html.match(/https:\/\/pub-3308db9115814dc1934aaddf60c62033\.r2\.dev\/[^"'\\<\s]+/g) || []),
  ];
  if (r2Imgs.length < 2) return null;

  const price = parsePrice(`${lodging.priceRange || ''} ${rawDesc}`, cfg.defaultPrice);
  const amenityNames = (Array.isArray(lodging.amenityFeature) ? lodging.amenityFeature : [])
    .map((a) => a?.name)
    .filter(Boolean);
  const roomMatch = rawDesc.match(
    /\b(\d{1,2})\s+(?:furnished\s+|air[- ]conditioned\s+|clean\s+|spacious\s+)?rooms?\b/i,
  );
  const bedrooms = roomMatch ? Math.max(2, Math.min(30, Number(roomMatch[1]))) : 8;

  const features = mapFeatures(amenityNames, `${rawDesc} ${title}`);
  const descHtml = sanitizeDescriptionHtml(splitParagraphs(rawDesc));
  if (!descHtml) return null;

  return {
    cityName,
    slug,
    source: 'staezy.pk',
    externalId: `staezy:${slug}`,
    sourceUrl: url,
    title,
    location: cleanLocation(street || locality, cityName),
    bedrooms,
    bathrooms: bedrooms,
    price,
    maxGuests: 4,
    checkInTime: '2:00 PM',
    checkOutTime: '12:00 PM',
    features,
    description: descHtml,
    latitude: Number(finalLat.toFixed(6)),
    longitude: Number(finalLng.toFixed(6)),
    imgUrls: r2Imgs,
  };
}

async function parseOhotelMetadata(url, cityName) {
  const html = await fetchText(url);
  if (!html) return null;

  const jlds = extractJsonLds(html);
  const hotel = jlds.find((j) =>
    ['Hotel', 'LodgingBusiness', 'BedAndBreakfast', 'Hostel', 'Resort'].includes(j['@type']),
  );
  if (!hotel || !hotel.name) return null;

  const title = fixTitle(hotel.name);
  if (isNonGuestHouse(url, title, '', hotel['@type'])) return null;

  const cfg = CITY_CONFIG[cityName];
  const lat =
    Number(hotel.geo?.latitude) ||
    Number(html.match(/(?:latitude|lat)["']?\s*[:=]\s*["']?([\d.]+)/i)?.[1]) ||
    cfg.lat;
  const lng =
    Number(hotel.geo?.longitude) ||
    Number(html.match(/(?:longitude|lng|lon)["']?\s*[:=]\s*["']?([\d.]+)/i)?.[1]) ||
    cfg.lng;
  if (haversineKm(lat, lng, cfg.lat, cfg.lng) > cfg.maxKm + 30) return null;

  const jsonImgs = Array.isArray(hotel.image) ? hotel.image : hotel.image ? [hotel.image] : [];
  const htmlImgs = [
    ...new Set(
      html.match(/https:\/\/[a-z0-9-]+\.ohotel\.pk\/data\/Photos\/OriginalPhoto\/[^"'<\s]+/gi) || [],
    ),
  ];
  const imgUrls = [...new Set([...jsonImgs, ...htmlImgs])];
  if (imgUrls.length < 2) return null;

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
    `Key amenities include ${features.slice(0, 5).join(', ').toLowerCase()}, with check-in from ${checkIn} and check-out by ${checkOut}.`,
  );
  const descHtml = sanitizeDescriptionHtml([p1, p2Parts.join(' ')]);
  const sub = url.replace(/^https?:\/\//, '').split('.')[0];

  return {
    cityName,
    slug: sub,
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
    latitude: Number(lat.toFixed(6)),
    longitude: Number(lng.toFixed(6)),
    imgUrls,
  };
}

function estimateMulkPrice(title, basePrice) {
  let p = basePrice;
  if (/executive|luxury|palace|deluxe|grand|crown|royal|resort|serena|pearl/i.test(title)) {
    p += 1500;
  } else if (/cottage|villa|chalet|residency|retreat|suites/i.test(title)) {
    p += 1000;
  } else if (/budget|economy|standard/i.test(title)) {
    p -= 1000;
  }
  return Math.max(3000, Math.min(18000, Math.round(p / 500) * 500));
}

function buildMulkDescription(title, location, cityName, features) {
  const featList = features.slice(0, 6).join(', ').toLowerCase();
  const p1 = `${title} is a welcoming accommodation located at ${location}, offering clean, private rooms for families, tourists, and business guests visiting ${cityName}.`;
  const p2 = `Guests can expect essential comforts including ${featList || 'attached bathrooms, free WiFi, and housekeeping'}, with convenient access to main roads and local markets in ${cityName}.`;
  return sanitizeDescriptionHtml([p1, p2]);
}

async function runPool(items, concurrency, fn) {
  let idx = 0;
  const workers = Array.from({ length: concurrency }, async () => {
    while (idx < items.length) {
      const i = idx++;
      await fn(items[i], i);
    }
  });
  await Promise.all(workers);
}

/* ────────────────────────────── Scrape Mode ─────────────────────────────── */

async function buildDirectoryIndexes() {
  console.log('1. Fetching directory sitemaps (mulk.pk, nokta.pk, businesslist.pk, staezy.pk)...');
  const mulkMap = new Map();
  const mulkLodgingUrls = [];
  const mulkCityIdx = new Map();

  for (let i = 1; i <= 5; i++) {
    const xml = await fetchText(`https://mulk.pk/sitemaps/listings-${i}.xml`);
    if (!xml) continue;
    const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    for (const u of urls) {
      const slug = (u.split('/listings/')[1] || '').trim();
      if (!slug) continue;
      if (/boys|girls|student|female|male|marriage|banquet|salon|clinic|restaurant|cafe/i.test(slug)) continue;
      const k = normKey(slug);
      if (k.length >= 4) {
        if (!mulkMap.has(k)) mulkMap.set(k, []);
        mulkMap.get(k).push(u);
      }
      if (/guest[-_]?house|guesthouse|\blodges?\b|\bchalet|\bcottage|\bresidency\b|guest[-_]?inn|\binn\b|resort|retreat|villa|\bhotel\b/i.test(slug)) {
        mulkLodgingUrls.push(u);
        for (const [city, re] of CITY_SUBTOWN_ALIASES) {
          if (re.test(slug.replace(/-/g, ' '))) {
            if (!mulkCityIdx.has(city)) mulkCityIdx.set(city, []);
            mulkCityIdx.get(city).push([k, [u]]);
          }
        }
      }
    }
  }

  const noktaMap = new Map();
  for (let i = 1; i <= 2; i++) {
    const xml = await fetchText(`https://nokta.pk/sitemap-shops-${i}.xml`);
    if (!xml) continue;
    const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    for (const u of urls) {
      const slug = (u.split('/shop/')[1] || '').trim();
      if (!slug) continue;
      const k = normKey(slug);
      if (k.length >= 4) {
        if (!noktaMap.has(k)) noktaMap.set(k, []);
        noktaMap.get(k).push(u);
      }
    }
  }

  const blMap = new Map();
  for (let p = 1; p <= 8; p++) {
    const pageUrl =
      p === 1
        ? 'https://www.businesslist.pk/category/guest-houses'
        : `https://www.businesslist.pk/category/guest-houses/${p}`;
    const html = await fetchText(pageUrl);
    if (!html) break;
    const matches = [...html.matchAll(/href=["'](\/company\/\d+\/([^"']+))["']/g)];
    if (!matches.length) break;
    for (const m of matches) {
      const u = `https://www.businesslist.pk${m[1]}`;
      const k = normKey(m[2]);
      if (k.length >= 4) {
        if (!blMap.has(k)) blMap.set(k, []);
        blMap.get(k).push(u);
      }
    }
  }

  const staezyXml = await fetchText('https://www.staezy.pk/sitemap.xml');
  const staezySlugs = [];
  if (staezyXml) {
    for (const m of staezyXml.matchAll(/<loc>https:\/\/www\.staezy\.pk\/hostel\/([^<]+)<\/loc>/g)) {
      const slug = m[1].trim();
      if (!isNonGuestHouse(slug, slug.replace(/-/g, ' '))) {
        staezySlugs.push(slug);
      }
    }
  }

  console.log({
    mulkKeys: mulkMap.size,
    mulkLodgingUrls: mulkLodgingUrls.length,
    noktaKeys: noktaMap.size,
    blKeys: blMap.size,
    staezyNonStudentSlugs: staezySlugs.length,
  });

  return { mulkMap, mulkLodgingUrls, mulkCityIdx, noktaMap, blMap, staezySlugs };
}

async function runScrape() {
  if (!fs.existsSync(SNAPSHOT_FILE)) {
    throw new Error(`Missing snapshot: ${SNAPSHOT_FILE}. Run Step 1 first.`);
  }
  const snap = JSON.parse(fs.readFileSync(SNAPSHOT_FILE, 'utf8'));
  const existingProps = snap.properties || [];

  const seenExtIds = new Set(existingProps.map((p) => p.externalId).filter(Boolean));
  const seenUrls = new Set(existingProps.map((p) => p.sourceUrl).filter(Boolean));
  const seenTitleKeys = new Set(existingProps.map((p) => `${p.cityName}:${normKey(p.title)}`));
  const seenPhones = new Set(existingProps.map((p) => p.sourceOwnerPhone).filter(Boolean));

  const counts = Object.fromEntries(Object.keys(CITY_CONFIG).map((c) => [c, 0]));
  const collected = [];

  const isDuplicate = (cityName, title, extId, url, phone) => {
    if (seenExtIds.has(extId) || seenUrls.has(url)) return true;
    const tk = `${cityName}:${normKey(title)}`;
    if (seenTitleKeys.has(tk)) return true;
    if (phone && seenPhones.has(`${cityName}:${phone}`)) return true;
    return false;
  };

  const commitItem = (item) => {
    seenExtIds.add(item.externalId);
    seenUrls.add(item.sourceUrl);
    seenTitleKeys.add(`${item.cityName}:${normKey(item.title)}`);
    seenPhones.add(`${item.cityName}:${item.sourceOwnerPhone}`);
    counts[item.cityName]++;
    collected.push(item);
  };

  const totalCollected = () => collected.length;
  const needCity = (cityName, useOverflow = false) => {
    const cfg = CITY_CONFIG[cityName];
    if (!cfg) return false;
    return counts[cityName] < (useOverflow ? cfg.overflowCap : cfg.target);
  };

  const indexes = await buildDirectoryIndexes();

  // Order Staezy slugs: ones with directory hit first, plus prioritize guest house / lodge / inn / cottage keywords
  const matchedStaezy = [];
  const slugScore = (s) =>
    (/guest-?house|guesthouse/i.test(s) ? 5 : 0) +
    (/lodge|inn|cottage|villa|residency|retreat|suites/i.test(s) ? 3 : 0) +
    (/hotel|resort/i.test(s) ? 1 : 0);

  for (const s of indexes.staezySlugs) {
    const k = normKey(s);
    const hasHit = indexes.mulkMap.has(k) || indexes.noktaMap.has(k) || indexes.blMap.has(k);
    if (hasHit && !seenExtIds.has(`staezy:${s}`)) {
      matchedStaezy.push(s);
    }
  }
  matchedStaezy.sort((a, b) => slugScore(b) - slugScore(a));
  console.log(`\n2. Stage A: Scanning ${matchedStaezy.length} Staezy slugs with directory key overlap...`);

  const overflowStaezyCandidates = [];

  await runPool(matchedStaezy, 5, async (slug) => {
    if (totalCollected() >= 310) return;
    const meta = await parseStaezyMetadata(slug);
    if (!meta) return;
    if (isDuplicate(meta.cityName, meta.title, meta.externalId, meta.sourceUrl)) return;

    const phoneMatch = await findVerifiedPhoneForCandidate(meta, indexes);
    if (!phoneMatch) return;
    if (isDuplicate(meta.cityName, meta.title, meta.externalId, meta.sourceUrl, phoneMatch.phone)) return;

    if (!needCity(meta.cityName, false)) {
      if (needCity(meta.cityName, true)) {
        overflowStaezyCandidates.push({ meta, phoneMatch });
      }
      return;
    }

    const photos = await downloadAndSavePhotos(meta.imgUrls, meta.cityName, meta.slug, meta.title);
    if (photos.length < 2) return;

    if (!needCity(meta.cityName, false)) return;
    const { imgUrls: _drop, slug: _s, ...rest } = meta;
    commitItem({
      ...rest,
      sourceOwnerName: meta.title,
      sourceOwnerPhone: phoneMatch.phone,
      ...(phoneMatch.whatsapp ? { sourceOwnerWhatsapp: phoneMatch.whatsapp } : {}),
      sourceOwnerProfileUrl: phoneMatch.profileUrl,
      photos,
    });
    console.log(
      `  [Stage A][${meta.cityName} ${counts[meta.cityName]}/${CITY_CONFIG[meta.cityName].target}] + ${meta.title} | ph:${phoneMatch.phone} | ${photos.length}p`,
    );
  });

  console.log(`\nStage A done: ${collected.length} listings. City counts:`, counts);

  // Stage B: Ohotel.pk lists for cities still below target
  console.log('\n3. Stage B: Scanning ohotel.pk city lists for remaining city quotas...');
  for (const [cityName, cfg] of Object.entries(CITY_CONFIG)) {
    if (!needCity(cityName, false) || !cfg.ohotelList) continue;
    const listHtml = await fetchText(cfg.ohotelList);
    if (!listHtml) continue;
    const jlds = extractJsonLds(listHtml);
    const itemList = jlds.find((j) => j['@type'] === 'ItemList')?.itemListElement || [];
    const urls = itemList.map((x) => x?.item?.url).filter(Boolean);

    for (const u of urls) {
      if (!needCity(cityName, false) || totalCollected() >= 310) break;
      const meta = await parseOhotelMetadata(u, cityName);
      if (!meta) continue;
      if (isDuplicate(cityName, meta.title, meta.externalId, meta.sourceUrl)) continue;

      const phoneMatch = await findVerifiedPhoneForCandidate(meta, indexes);
      if (!phoneMatch) continue;
      if (isDuplicate(cityName, meta.title, meta.externalId, meta.sourceUrl, phoneMatch.phone)) continue;

      const photos = await downloadAndSavePhotos(meta.imgUrls, cityName, meta.slug, meta.title);
      if (photos.length < 2) continue;

      const { imgUrls: _drop, slug: _s, ...rest } = meta;
      commitItem({
        ...rest,
        sourceOwnerName: meta.title,
        sourceOwnerPhone: phoneMatch.phone,
        ...(phoneMatch.whatsapp ? { sourceOwnerWhatsapp: phoneMatch.whatsapp } : {}),
        sourceOwnerProfileUrl: phoneMatch.profileUrl,
        photos,
      });
      console.log(
        `  [Stage B][${cityName} ${counts[cityName]}/${cfg.target}] + ${meta.title} | ph:${phoneMatch.phone} | ${photos.length}p`,
      );
    }
  }

  console.log(`\nStage B done: ${collected.length} listings.`);

  // Stage C: Direct mulk.pk lodging pages (both city-named slugs AND full lodging pool for under-target cities)
  const remainingCities = () =>
    Object.keys(CITY_CONFIG).filter((c) => needCity(c, false));

  console.log('\n4. Stage C: Scanning direct mulk.pk lodging pages for:', remainingCities().join(', '));

  // Prioritize city-explicit mulk slugs first for remaining cities, then general GH/lodge/inn slugs
  const mulkUrlScore = (u) => {
    const s = u.toLowerCase();
    let sc = 0;
    if (/guest[-_]?house|guesthouse/.test(s)) sc += 5;
    else if (/lodge|inn|cottage|villa|residency|retreat/.test(s)) sc += 3;
    else if (/hotel|resort/.test(s)) sc += 1;
    for (const c of remainingCities()) {
      const re = CITY_SUBTOWN_ALIASES.find(([cn]) => cn === c)?.[1];
      if (re && re.test(s.replace(/-/g, ' '))) {
        sc += 10;
        break;
      }
    }
    return sc;
  };

  const orderedMulk = indexes.mulkLodgingUrls
    .filter((u) => {
      const slug = u.split('/listings/')[1] || '';
      return !seenExtIds.has(`mulk:${slug}`) && !seenUrls.has(u);
    })
    .sort((a, b) => mulkUrlScore(b) - mulkUrlScore(a));

  // Pass C1: strict city-tagged / high-priority mulk URLs (first ~1,200 sorted candidates, stopping early once quotas or 295 reached)
  const mulkOverflowCandidates = [];
  const c1Pool = orderedMulk.slice(0, 1400);

  await runPool(c1Pool, 5, async (url) => {
    if (totalCollected() >= 305) return;
    if (!remainingCities().length) return;

    const entry = await fetchDirectoryEntry(url);
    if (!entry || entry.imgs.length < 2) return;
    if (!['LodgingBusiness', 'BedAndBreakfast', 'Hotel', 'Resort', 'Motel', 'Inn'].includes(entry.schemaType)) {
      return;
    }

    const cfg = CITY_CONFIG[entry.cityName];
    if (!cfg) return;
    const lat = entry.lat || cfg.lat;
    const lng = entry.lng || cfg.lng;
    if (haversineKm(lat, lng, cfg.lat, cfg.lng) > cfg.maxKm + 25) return;

    const slug = (url.split('/listings/')[1] || '').trim();
    const extId = `mulk:${slug}`;
    if (isDuplicate(entry.cityName, entry.title, extId, url, entry.phone)) return;

    if (!needCity(entry.cityName, false)) {
      if (needCity(entry.cityName, true)) mulkOverflowCandidates.push(entry);
      return;
    }

    const photos = await downloadAndSavePhotos(entry.imgs, entry.cityName, slug, entry.title);
    if (photos.length < 2) return;
    if (!needCity(entry.cityName, false)) return;

    const features = mapFeatures([], `${entry.title} ${entry.street} ${entry.cityName}`);
    const location = cleanLocation(entry.street || entry.locality, entry.cityName);
    const price = estimateMulkPrice(entry.title, cfg.defaultPrice);
    const descHtml = buildMulkDescription(entry.title, location, entry.cityName, features);

    commitItem({
      cityName: entry.cityName,
      source: 'mulk.pk',
      externalId: extId,
      sourceUrl: url,
      title: entry.title,
      location,
      bedrooms: 8,
      bathrooms: 8,
      price,
      maxGuests: 4,
      checkInTime: '2:00 PM',
      checkOutTime: '12:00 PM',
      features,
      description: descHtml,
      latitude: Number(lat.toFixed(6)),
      longitude: Number(lng.toFixed(6)),
      sourceOwnerName: entry.title,
      sourceOwnerPhone: entry.phone,
      ...(entry.whatsapp ? { sourceOwnerWhatsapp: entry.whatsapp } : {}),
      sourceOwnerProfileUrl: url,
      photos,
    });
    console.log(
      `  [Stage C][${entry.cityName} ${counts[entry.cityName]}/${cfg.target}] + ${entry.title} | ph:${entry.phone} | ${photos.length}p`,
    );
  });

  // Overflow pass if totalCollected() < 265
  if (totalCollected() < 265) {
    console.log(`\n5. Overflow pass (current ${totalCollected()} < 265)...`);
    for (const { meta, phoneMatch } of overflowStaezyCandidates) {
      if (totalCollected() >= 285) break;
      if (!needCity(meta.cityName, true)) continue;
      if (isDuplicate(meta.cityName, meta.title, meta.externalId, meta.sourceUrl, phoneMatch.phone)) continue;
      const photos = await downloadAndSavePhotos(meta.imgUrls, meta.cityName, meta.slug, meta.title);
      if (photos.length < 2) continue;
      const { imgUrls: _drop, slug: _s, ...rest } = meta;
      commitItem({
        ...rest,
        sourceOwnerName: meta.title,
        sourceOwnerPhone: phoneMatch.phone,
        ...(phoneMatch.whatsapp ? { sourceOwnerWhatsapp: phoneMatch.whatsapp } : {}),
        sourceOwnerProfileUrl: phoneMatch.profileUrl,
        photos,
      });
      console.log(`  [Overflow-A][${meta.cityName}] + ${meta.title} | ph:${phoneMatch.phone}`);
    }

    for (const entry of mulkOverflowCandidates) {
      if (totalCollected() >= 285) break;
      if (!needCity(entry.cityName, true)) continue;
      const cfg = CITY_CONFIG[entry.cityName];
      const slug = (entry.url.split('/listings/')[1] || '').trim();
      const extId = `mulk:${slug}`;
      if (isDuplicate(entry.cityName, entry.title, extId, entry.url, entry.phone)) continue;
      const photos = await downloadAndSavePhotos(entry.imgs, entry.cityName, slug, entry.title);
      if (photos.length < 2) continue;
      const features = mapFeatures([], `${entry.title} ${entry.street} ${entry.cityName}`);
      const location = cleanLocation(entry.street || entry.locality, entry.cityName);
      const price = estimateMulkPrice(entry.title, cfg.defaultPrice);
      const descHtml = buildMulkDescription(entry.title, location, entry.cityName, features);
      commitItem({
        cityName: entry.cityName,
        source: 'mulk.pk',
        externalId: extId,
        sourceUrl: entry.url,
        title: entry.title,
        location,
        bedrooms: 8,
        bathrooms: 8,
        price,
        maxGuests: 4,
        checkInTime: '2:00 PM',
        checkOutTime: '12:00 PM',
        features,
        description: descHtml,
        latitude: Number((entry.lat || cfg.lat).toFixed(6)),
        longitude: Number((entry.lng || cfg.lng).toFixed(6)),
        sourceOwnerName: entry.title,
        sourceOwnerPhone: entry.phone,
        ...(entry.whatsapp ? { sourceOwnerWhatsapp: entry.whatsapp } : {}),
        sourceOwnerProfileUrl: entry.url,
        photos,
      });
      console.log(`  [Overflow-C][${entry.cityName}] + ${entry.title} | ph:${entry.phone}`);
    }
  }

  // Stage D: Enrich existing listings missing sourceOwnerPhone
  console.log('\n6. Stage D: Checking existing 20 listings missing sourceOwnerPhone...');
  const enrichments = [];
  for (const ep of existingProps) {
    if (ep.sourceOwnerPhone) continue;
    const phoneMatch = await findVerifiedPhoneForCandidate(
      {
        title: ep.title,
        cityName: ep.cityName,
        lat: ep.latitude,
        lng: ep.longitude,
        slug: (ep.externalId || '').split(':')[1] || '',
      },
      indexes,
    );
    if (phoneMatch) {
      enrichments.push({
        _id: ep._id,
        title: ep.title,
        cityName: ep.cityName,
        sourceOwnerPhone: phoneMatch.phone,
        ...(phoneMatch.whatsapp ? { sourceOwnerWhatsapp: phoneMatch.whatsapp } : {}),
        sourceOwnerProfileUrl: phoneMatch.profileUrl,
      });
      console.log(`  [Enrich] ${ep.cityName} | ${ep.title} -> ${phoneMatch.phone}`);
    }
  }

  fs.mkdirSync(SCRATCH_DIR, { recursive: true });
  const payload = {
    scrapedAt: new Date().toISOString(),
    totalNewListings: collected.length,
    totalEnrichments: enrichments.length,
    perCityCounts: counts,
    listings: collected,
    enrichments,
  };
  fs.writeFileSync(BATCH2_FILE, JSON.stringify(payload, null, 2));
  console.log(`\nDONE! Saved ${collected.length} new verified-phone listings + ${enrichments.length} enrichments to ${BATCH2_FILE}`);
  console.log('Per-city new counts:', counts);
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

  const aliases = {
    'gulberg iii': ['gulberg 3', 'gulberg iii'],
    'peoples colony no 1': ['peoples colony', 'peoples colony 1'],
    'autobahn road': ['auto bhan', 'autobahn'],
    'university road': ['university town', 'university rd'],
    'shah rukn-e-alam colony': ['shah rukn e alam', 'shah rukan e alam'],
    karimabad: ['karimabad', 'baltit'],
    fizagat: ['fizaghat', 'fizagat'],
    mandian: ['ayub medical', 'mandian'],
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

  t = t
    .split(/\s+/)
    .map((word, i) =>
      word.replace(/[A-Za-z0-9-]+/g, (part) => {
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
      }),
    )
    .join(' ');

  return t;
}

async function runImport() {
  if (!fs.existsSync(BATCH2_FILE)) {
    throw new Error(`Scraped batch2 file not found: ${BATCH2_FILE}. Run with --scrape first.`);
  }
  const uri = readEnvUri();
  if (!/^mongodb:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/[\w-]+$/.test(uri)) {
    throw new Error(`Refusing: MONGODB_URI must be local. Got "${uri}"`);
  }

  const data = JSON.parse(fs.readFileSync(BATCH2_FILE, 'utf8'));
  const listings = data.listings || [];
  const enrichments = data.enrichments || [];
  if (!listings.length) {
    throw new Error('No new listings in batch2 file.');
  }

  const client = await MongoClient.connect(uri);
  const db = client.db();
  const now = new Date();

  const admin =
    (await db.collection('users').findOne({ email: 'admin@guesthouse.local' })) ||
    (await db.collection('users').findOne({ role: 'ADMIN' }));
  if (!admin) throw new Error('No ADMIN user found in MongoDB.');

  const cities = await db.collection('cities').find({}).toArray();
  const areas = await db.collection('areas').find({ mergedInto: { $exists: false } }).toArray();
  const cityByName = new Map(cities.map((c) => [c.name, c]));
  const areaToCityName = new Map();
  const areasByCity = new Map();
  for (const a of areas) {
    const k = String(a.city);
    if (!areasByCity.has(k)) areasByCity.set(k, []);
    areasByCity.get(k).push(a);
    const cityObj = cities.find((c) => String(c._id) === k);
    if (cityObj) areaToCityName.set(String(a._id), cityObj.name);
  }

  // Load existing keys so --import NEVER wipes or duplicates
  const existing = await db
    .collection('properties')
    .find({}, { projection: { externalId: 1, sourceUrl: 1, title: 1, area: 1 } })
    .toArray();
  const existingExt = new Set(existing.map((p) => p.externalId).filter(Boolean));
  const existingUrls = new Set(existing.map((p) => p.sourceUrl).filter(Boolean));
  const existingTitles = new Set(
    existing.map((p) => `${areaToCityName.get(String(p.area)) || ''}:${normKey(p.title)}`),
  );

  const propDocs = [];
  const mediaDocs = [];
  let skippedDup = 0;

  for (let idx = 0; idx < listings.length; idx++) {
    const item = listings[idx];
    const city = cityByName.get(item.cityName);
    if (!city) throw new Error(`Refusing new city: ${item.cityName}`);

    const cleanTitle = polishTitle(item.title);
    if (
      existingExt.has(item.externalId) ||
      existingUrls.has(item.sourceUrl) ||
      existingTitles.has(`${item.cityName}:${normKey(cleanTitle)}`)
    ) {
      skippedDup++;
      continue;
    }

    const phoneObj = normalizePkPhone(item.sourceOwnerPhone);
    if (!phoneObj) {
      throw new Error(`Invalid or missing sourceOwnerPhone on ${item.externalId}: ${item.sourceOwnerPhone}`);
    }

    // Verify photos on disk
    if (!item.photos || item.photos.length < 2) {
      throw new Error(`Fewer than 2 photos on ${item.externalId}`);
    }
    for (const p of item.photos) {
      const mainAbs = path.join(ROOT, p.url.replace(/^\//, ''));
      const thumbAbs = path.join(ROOT, p.thumbUrl.replace(/^\//, ''));
      if (!fs.existsSync(mainAbs) || !fs.existsSync(thumbAbs)) {
        throw new Error(`Missing image file on disk for ${item.externalId}: ${mainAbs}`);
      }
    }

    const cityAreas = areasByCity.get(String(city._id)) || [];
    const cfg = CITY_CONFIG[item.cityName];
    const matchedArea = matchAreaForListing(item, cityAreas, cfg.defaultArea);
    const propId = new ObjectId();
    const slug = idSlug(cleanTitle, propId);
    const features = [...new Set(item.features || [])].filter((f) => CANONICAL_FEATURES.has(f));
    const createdAt = new Date(now.getTime() - (idx + 120) * 60_000);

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
      contactNumber: '',
      whatsappNumber: '',
      features,
      area: new ObjectId(matchedArea._id),
      mainPhotoUrl: item.photos[0].url,
      additionalPhotosUrls: item.photos.slice(1).map((p) => p.url),
      moderationScore: 0,
      moderationReasons: [],
      autoPublished: false,
      owner: new ObjectId(admin._id),
      isFeatured: false,
      status: 'approved',
      availability: 'available',
      source: item.source,
      externalId: item.externalId,
      sourceUrl: item.sourceUrl,
      sourceOwnerName: item.sourceOwnerName || cleanTitle,
      sourceOwnerProfileUrl: item.sourceOwnerProfileUrl || item.sourceUrl,
      sourceOwnerPhone: phoneObj.phone,
      ...(phoneObj.whatsapp ? { sourceOwnerWhatsapp: phoneObj.whatsapp } : {}),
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

    existingExt.add(item.externalId);
    existingUrls.add(item.sourceUrl);
    existingTitles.add(`${item.cityName}:${normKey(cleanTitle)}`);
  }

  if (propDocs.length) {
    await db.collection('properties').insertMany(propDocs);
  }
  if (mediaDocs.length) {
    await db.collection('media').insertMany(mediaDocs);
  }

  // Enrich existing listings missing sourceOwnerPhone in place
  let enrichedCount = 0;
  for (const en of enrichments) {
    const phoneObj = normalizePkPhone(en.sourceOwnerPhone);
    if (!phoneObj) continue;
    const res = await db.collection('properties').updateOne(
      {
        _id: new ObjectId(en._id),
        $or: [{ sourceOwnerPhone: { $exists: false } }, { sourceOwnerPhone: '' }, { sourceOwnerPhone: null }],
      },
      {
        $set: {
          sourceOwnerPhone: phoneObj.phone,
          ...(phoneObj.whatsapp ? { sourceOwnerWhatsapp: phoneObj.whatsapp } : {}),
          ...(en.sourceOwnerProfileUrl ? { sourceOwnerProfileUrl: en.sourceOwnerProfileUrl } : {}),
          updatedAt: now,
        },
      },
    );
    enrichedCount += res.modifiedCount;
  }

  const totalAfter = await db.collection('properties').countDocuments({});
  console.log({
    insertedNew: propDocs.length,
    insertedMedia: mediaDocs.length,
    skippedDuplicates: skippedDup,
    enrichedExistingPhones: enrichedCount,
    totalPropertiesInDb: totalAfter,
  });

  await client.close();
}

(async () => {
  const mode = process.argv[2];
  if (mode === '--scrape') {
    await runScrape();
  } else if (mode === '--import') {
    await runImport();
  } else {
    console.error('Usage: node scripts/scrape-more-listings.js <--scrape|--import>');
    process.exit(1);
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
