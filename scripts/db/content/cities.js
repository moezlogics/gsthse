/*
 * The text under each city's guest house page (/guest-houses/<city>), written
 * per city. scripts/db/seo-fill.js turns it into the city's "Guest houses
 * page — Content" (city.rentContent): a short introduction, the areas worth
 * staying in (linked to their own pages when the area exists), what is
 * nearby and booking tips. Edit freely — then `npm run db:seo -- --overwrite`.
 *
 * The main cities are not here: their guides live in
 * apps/api/src/setup/city-guides-a.ts and -b.ts and load by themselves.
 *
 * areas: [areaSlug, why stay there]
 */
module.exports = {
  'Nathia Gali': {
    intro: 'Nathia Gali, in the Galiyat between Murree and Abbottabad, is quieter and greener than Murree, with pine forests and some of the region\'s best walks. Guest houses here are small and fill quickly in summer.',
    areas: [
      ['nathia-gali-bazaar', 'the small bazaar and church, walking distance to the trails'],
      ['dunga-gali', 'the start of the Pipeline Track and the Mushkpuri hike'],
      ['ayubia', 'the chair lift and Ayubia National Park'],
      ['changla-gali', 'quiet, on the road between Murree and Nathia Gali'],
    ],
    nearby: 'Mushkpuri Top, Miranjani, the Pipeline Track and Ayubia National Park.',
    tips: ['Bring warm clothes even in summer — evenings are cold.', 'Ask whether the guest house has a generator; the area sees power cuts.'],
  },
  Gilgit: {
    intro: 'Gilgit is the main city of Gilgit-Baltistan and the hub of the Karakoram Highway — the usual overnight stop on the way to Hunza, Skardu or Naltar.',
    areas: [
      ['jutial', 'quiet and green, with views of Rakaposhi'],
      ['gilgit-city', 'the bazaar, hospital and transport stands'],
      ['danyore', 'across the river, on the way to Hunza'],
      ['naltar', 'the valley of lakes and the ski slopes'],
    ],
    nearby: 'Kargah Buddha, the Gilgit bazaar, the Danyore suspension bridge and the Naltar lakes.',
    tips: ['Gilgit is a good place to rest after the long drive on the KKH before going further north.'],
  },
  Chitral: {
    intro: 'Chitral, below Tirich Mir, is the gateway to the Kalash valleys. Guest houses range from town stays to traditional houses in the valleys.',
    areas: [
      ['chitral-town', 'the bazaar, Shahi Mosque and Chitral Fort'],
      ['kalash-valley', 'Bumburet, Rumbur and Birir — Kalash culture and festivals'],
      ['booni', 'the upper valley, toward Mastuj'],
    ],
    nearby: 'Chitral Fort, the Shahi Mosque, the Kalash valleys, Garam Chashma hot springs and the Lowari Tunnel.',
    tips: ['Kalash festivals (Chilam Joshi in May) draw crowds — book early.', 'Foreign guests may need to register on arrival; ask your host.'],
  },
  Muzaffarabad: {
    intro: 'Muzaffarabad, the capital of Azad Kashmir, sits where the Jhelum and Neelum rivers meet, and is the starting point for the Neelum Valley.',
    areas: [
      ['upper-chattar', 'quiet, with views over the city'],
      ['neelum-valley', 'riverside stays along the valley road'],
      ['keran', 'on the Neelum River facing the Line of Control'],
      ['sharda', 'the ruins of Sharda and the upper valley'],
    ],
    nearby: 'Pir Chinasi, the Red Fort, the river confluence, and the Neelum Valley up to Arang Kel.',
    tips: ['Neelum Valley roads are slow — allow a full day to reach Keran or Sharda.'],
  },
  Quetta: {
    intro: 'Quetta, the capital of Balochistan, lies in a valley ringed by mountains, cool for most of the year. Guest houses serve business travellers, families and visitors to the hill resorts nearby.',
    areas: [
      ['jinnah-town', 'residential and well connected'],
      ['samungli-road', 'near the airport and the cantonment'],
      ['airport-road', 'convenient for flights'],
      ['satellite-town', 'central residential area'],
    ],
    nearby: 'Hanna Lake, Urak Valley, Hazarganji-Chiltan National Park and Ziarat (a few hours away).',
    tips: ['Winters are cold — ask about gas heating.'],
  },
  Abbottabad: {
    intro: 'Abbottabad, at the edge of the Galiyat and on the road to the northern areas, is known for its schools, cantonment and mild climate — a good stop on the way to Naran or the Galiyat.',
    areas: [
      ['pma-road', 'quiet and green, toward Kakul'],
      ['jinnahabad', 'planned residential area'],
      ['mandian', 'near the main road and hospitals'],
      ['habibullah-colony', 'central, close to the markets'],
    ],
    nearby: 'Shimla Hill, Ilyasi Mosque, Harnoi and the road up to Nathia Gali.',
    tips: ['A good overnight halt before Naran — the road north gets busy on summer weekends.'],
  },
  Sialkot: {
    intro: 'Sialkot is an export city — sports goods, surgical instruments and leather — with its own international airport. Guest houses mostly serve business visitors and families.',
    areas: [
      ['cantt', 'quiet and secure, near the main offices'],
      ['defence-road', 'modern, with restaurants'],
      ['kashmir-road', 'central and commercial'],
      ['model-town', 'residential and well connected'],
    ],
    nearby: 'Iqbal Manzil, Sialkot Fort and the industrial estates.',
    tips: ['Sialkot airport has direct flights to the Gulf — handy for overseas visitors.'],
  },
  Gujranwala: {
    intro: 'Gujranwala, on the GT Road between Lahore and Islamabad, is a busy industrial city famous for its food. Guest houses are a good value stop for business and family visits.',
    areas: [
      ['satellite-town', 'central and residential'],
      ['model-town', 'quiet, close to the main roads'],
      ['citi-housing', 'planned and secure'],
      ['dc-colony', 'newer, off the GT Road'],
    ],
    nearby: 'Sheranwala Bagh, the Ranjit Singh haveli area and the city\'s famous barbecue spots.',
    tips: ['Lahore is about 1.5 hours away on the GT Road or motorway.'],
  },
  Hyderabad: {
    intro: 'Hyderabad, on the Indus, is Sindh\'s second city and the gateway to interior Sindh. Guest houses serve business travellers, families and visitors to the hospitals and universities.',
    areas: [
      ['qasimabad', 'popular residential area with restaurants'],
      ['latifabad', 'large residential area with good access'],
      ['autobahn-road', 'modern, near the main roads'],
      ['citizen-colony', 'quiet residential area'],
    ],
    nearby: 'Rani Bagh, the Sindh Museum, Pacco Qila and the bangle market; Karachi is about two hours away on the M-9.',
    tips: ['Summers are hot — check air conditioning and backup power.'],
  },
  Bahawalpur: {
    intro: 'Bahawalpur, the former princely state, is known for its palaces and as the gateway to the Cholistan Desert. Guest houses suit families, students and visitors to the Cholistan Jeep Rally.',
    areas: [
      ['model-town-a', 'central and residential'],
      ['satellite-town', 'well connected'],
      ['dha-bahawalpur', 'newer and quiet'],
      ['yazman-road', 'on the road to Cholistan'],
    ],
    nearby: 'Noor Mahal, Darbar Mahal, Derawar Fort, Lal Suhanra National Park and the Cholistan Desert.',
    tips: ['During the Cholistan Jeep Rally (February) guest houses fill early.'],
  },
  Sargodha: {
    intro: 'Sargodha, the city of eagles and citrus orchards, draws families, students and business visitors. Guest houses offer quiet, good-value stays.',
    areas: [
      ['satellite-town', 'central residential area'],
      ['university-road', 'close to the University of Sargodha'],
      ['faisalabad-road', 'easy access in and out of the city'],
    ],
    nearby: 'The kinnow orchards, the Salt Range and Sakesar a short drive away.',
    tips: ['Winter is kinnow season — the orchards are worth a visit.'],
  },
  Sahiwal: {
    intro: 'Sahiwal, between Lahore and Multan, is known for its cattle breed and as the base for the ancient site of Harappa. Guest houses suit business visitors and families.',
    areas: [
      ['farid-town', 'central residential area'],
      ['high-street', 'shops and restaurants'],
      ['pakpattan-road', 'on the road to Pakpattan'],
    ],
    nearby: 'Harappa (about 25 km), and the shrine of Baba Farid in Pakpattan.',
    tips: ['Harappa museum and site make an easy half-day trip.'],
  },
  Sukkur: {
    intro: 'Sukkur, on the Indus in upper Sindh, is known for the Sukkur Barrage and its historic river sites. Guest houses serve business travellers and families.',
    areas: [
      ['military-road', 'central and well connected'],
      ['barrage-colony', 'near the Sukkur Barrage'],
      ['sukkur-township', 'residential area'],
    ],
    nearby: 'Sukkur Barrage, Lansdowne Bridge, Sadhu Bela temple and the Masoom Shah minaret.',
    tips: ['Summers are extremely hot — confirm air conditioning and backup power.'],
  },
};
