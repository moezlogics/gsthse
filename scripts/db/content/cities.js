/*
 * The text under each city's guest house page (/guest-houses/<city>), written
 * per city. scripts/db/seo-fill.js turns it into the city's "Guest houses
 * page — Content" (city.rentContent): a short introduction, the areas worth
 * staying in (linked to their own pages when the area exists), what is
 * nearby and booking tips. Edit freely — then `npm run db:seo -- --overwrite`.
 *
 * areas: [areaSlug, why stay there]
 */
module.exports = {
  Lahore: {
    intro: 'Lahore is Pakistan\'s cultural capital — the Walled City, Badshahi Mosque, food streets and the country\'s biggest hospitals and universities. Guest houses here suit families visiting relatives, patients and their attendants, students and business travellers who want more space and a homelier feel than a hotel.',
    areas: [
      ['gulberg-iii', 'central, close to MM Alam Road, Liberty Market and the main offices — handy for business trips'],
      ['dha-phase-5', 'quiet, safe residential streets with easy access to the airport and the Ring Road'],
      ['model-town', 'leafy and central, a short drive from Jinnah Hospital and Ferozepur Road'],
      ['johar-town', 'near Expo Centre, Emporium Mall and the universities on Canal Road'],
      ['garden-town', 'between Gulberg and Model Town, close to Kalma Chowk and the Metro Bus'],
      ['airport-road', 'the practical choice for early flights and short stopovers'],
    ],
    nearby: 'Badshahi Mosque, Lahore Fort, Shalimar Gardens, Food Street Fort Road, Anarkali Bazaar and the Wagah border ceremony are all within a short drive of the central areas.',
    tips: ['Traffic on the Canal Road and Ferozepur Road is heavy at rush hour — pick a guest house close to where you need to be.', 'For a hospital visit, ask the guest house how far it is from the hospital gate, not just the area.'],
  },
  Islamabad: {
    intro: 'Islamabad is green, orderly and built in sectors, with the Margalla Hills on its northern edge. Guest houses are spread across residential sectors and are the usual choice for families, embassy and visa visits, official meetings and travellers heading north.',
    areas: [
      ['f-7', 'Jinnah Super Market and the cafés of F-7 Markaz, a few minutes from the Margalla Road'],
      ['f-6', 'Super Market and Kohsar Market nearby, close to the Diplomatic Enclave'],
      ['f-8', 'central and quiet, near the courts and F-8 Markaz'],
      ['e-7', 'one of the most peaceful sectors, at the foot of the hills'],
      ['g-9', 'Karachi Company market, good value and well connected by Metro Bus'],
      ['blue-area', 'the business district — offices, banks and Centaurus Mall'],
      ['i-8', 'easy access to the IJP Road and the motorway toward Lahore and Peshawar'],
    ],
    nearby: 'Faisal Mosque, Daman-e-Koh, Pakistan Monument, Lok Virsa and the Margalla Hills trails are a short drive from F and E sectors; Murree is about an hour away.',
    tips: ['The new Islamabad airport is far from the city — allow 45–60 minutes from most sectors.', 'Many embassies and visa centres are in the Diplomatic Enclave and G-5; F-6 and F-7 are the closest guest house areas.'],
  },
  Karachi: {
    intro: 'Karachi is Pakistan\'s largest city and its business hub, by the Arabian Sea. Guest houses are popular with business visitors, families and patients coming for treatment, offering more room and kitchen access than most hotels.',
    areas: [
      ['clifton', 'close to Sea View, Dolmen Mall and the Clifton restaurants'],
      ['dha-phase-6', 'safe and quiet, near the beach and Khayaban-e-Ittehad'],
      ['pechs', 'central, near Tariq Road and Shahrah-e-Faisal — about 20 minutes from the airport'],
      ['bahadurabad', 'a lively food and shopping area in central Karachi'],
      ['gulshan-e-iqbal', 'good value, near the universities and Millennium Mall'],
      ['north-nazimabad', 'convenient for families visiting the northern districts'],
    ],
    nearby: 'Sea View and Clifton Beach, Mazar-e-Quaid, Port Grand, Frere Hall and Do Darya are all within easy reach of Clifton, DHA and PECHS.',
    tips: ['Karachi is spread out — choose an area near your meetings or hospital to avoid long drives.', 'Summers are humid: check that the room has air conditioning and that the generator or UPS covers it.'],
  },
  Rawalpindi: {
    intro: 'Rawalpindi sits next to Islamabad and serves the airport, the military hospitals and the busy bazaars of Saddar and Raja Bazaar. Guest houses here are often cheaper than in Islamabad and well placed for both cities.',
    areas: [
      ['bahria-town-phase-7', 'modern and secure, with restaurants along the GT Road side'],
      ['bahria-town-phase-8', 'quiet residential streets with easy motorway access'],
      ['saddar', 'the commercial heart, near CMH and the main bazaars'],
      ['satellite-town', 'central and well connected by Metro Bus to Islamabad'],
      ['chaklala-scheme-3', 'close to the old airport road and Askari areas'],
    ],
    nearby: 'Raja Bazaar, Ayub National Park and Rawalpindi Cricket Stadium are in the city; Islamabad\'s sights are 20–30 minutes away.',
    tips: ['For CMH or other military hospitals, Saddar and Chaklala are the closest areas.', 'The Metro Bus links Saddar to Islamabad\'s Blue Area — useful if you have work in both cities.'],
  },
  Murree: {
    intro: 'Murree is Pakistan\'s best-known hill station, cool in summer and snowy in winter. Guest houses — from family-run houses on the slopes to places right off the Mall — are the most common way to stay, especially for families.',
    areas: [
      ['mall-road', 'walking distance to the Mall, Kashmir Point and the restaurants'],
      ['bhurban', 'quieter, among the pines, with wide valley views'],
      ['patriata', 'near the chair lift and cable car (New Murree)'],
      ['jhika-gali', 'on the main road, convenient for driving in and out'],
      ['kashmir-point', 'peaceful, with views toward the Kashmir hills'],
    ],
    nearby: 'The Mall, Kashmir Point, Pindi Point, Patriata chair lift, Ayubia and the Pipeline Track toward Dunga Gali are all close.',
    tips: ['Weekends and summer holidays fill up fast — confirm a few days ahead.', 'In snowfall season roads can close: check road conditions before you leave and ask whether the guest house has parking and heating.'],
  },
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
  Swat: {
    intro: 'Swat, often called the Switzerland of the East, is a valley of rivers, orchards and snow peaks. Guest houses range from town stays in Mingora to riverside houses in Bahrain and Kalam.',
    areas: [
      ['mingora', 'the main town — markets, hospital and transport, a good first night'],
      ['fizagat', 'riverside, just outside Mingora'],
      ['madyan', 'a quiet riverside village on the way north'],
      ['bahrain', 'on the Swat River, with a busy bazaar'],
      ['kalam', 'the base for Mahodand Lake and Ushu Forest'],
      ['malam-jabba', 'the ski resort and chair lift'],
    ],
    nearby: 'Malam Jabba, Mahodand Lake, Ushu Forest, the White Palace at Marghazar and the Buddhist sites around Mingora.',
    tips: ['The road beyond Bahrain toward Kalam can be slow — plan to arrive before dark.', 'Many lakes need a jeep from Kalam; ask the guest house to arrange one.'],
  },
  Naran: {
    intro: 'Naran in the Kaghan Valley is the gateway to Saiful Muluk Lake and Babusar Pass. The season runs roughly May to September, when guest houses along the river and bazaar open for families and travellers.',
    areas: [
      ['naran-bazaar', 'restaurants and jeep stands for Saiful Muluk'],
      ['kaghan', 'quieter, a little lower down the valley'],
      ['shogran', 'meadows and the jeep track to Siri Paye'],
      ['batakundi', 'peaceful, further up toward Lalazar and Babusar'],
    ],
    nearby: 'Lake Saiful Muluk, Lalusar Lake, Babusar Top, Siri Paye meadows and Lalazar.',
    tips: ['Most guest houses close in winter when the road beyond Kaghan is shut by snow.', 'Jeeps to Saiful Muluk leave early — ask your host to book one the night before.'],
  },
  Hunza: {
    intro: 'Hunza, on the Karakoram Highway, is known for its views of Rakaposhi and Ultar, its forts and its hospitality. Family-run guest houses are the heart of travel here, often with home-cooked meals.',
    areas: [
      ['karimabad', 'Baltit Fort, the old bazaar and the best valley views'],
      ['altit', 'Altit Fort and the royal gardens, a short walk from Karimabad'],
      ['aliabad', 'the main market town on the highway'],
      ['gulmit', 'Upper Hunza, near Attabad Lake'],
      ['passu', 'the Passu Cones and the suspension bridges'],
    ],
    nearby: 'Baltit and Altit forts, Eagle\'s Nest, Attabad Lake, the Passu Cones, Hussaini Bridge and the Khunjerab Pass.',
    tips: ['Spring blossom (April) and autumn colours (late October) are the busiest weeks — book ahead.', 'Ask the guest house to arrange a car and driver for Khunjerab; the drive is long.'],
  },
  Skardu: {
    intro: 'Skardu is the capital of Baltistan and the starting point for the Deosai Plains, the lakes and treks to K2. Guest houses here suit both families on a holiday and trekkers between expeditions.',
    areas: [
      ['skardu-city', 'markets, the airport road and transport'],
      ['shangrila', 'near Lower Kachura Lake'],
      ['shigar', 'Shigar Fort and a quieter valley'],
      ['khaplu', 'Khaplu Palace and the road toward the eastern valleys'],
    ],
    nearby: 'Upper and Lower Kachura lakes, Satpara Lake, the Deosai Plains, Shigar Fort, the cold desert and Khaplu Palace.',
    tips: ['Flights from Islamabad depend on the weather; keep a spare day in your plans.', 'Deosai is open only in summer and needs a jeep.'],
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
  Peshawar: {
    intro: 'Peshawar is one of South Asia\'s oldest cities, with the Qissa Khwani Bazaar, Mughal monuments and famous food. Guest houses are a comfortable base for family visits, hospital stays and business.',
    areas: [
      ['hayatabad', 'planned and secure, near the hospitals and the motorway'],
      ['university-road', 'central, close to the universities and Lady Reading Hospital'],
      ['gulbahar', 'near the old city'],
      ['dha-peshawar', 'newer and quiet, off the motorway'],
    ],
    nearby: 'Qissa Khwani Bazaar, Mahabat Khan Mosque, the Peshawar Museum, Bala Hisar Fort and Namak Mandi\'s food street.',
    tips: ['Hayatabad is the most convenient area for the medical complexes and the motorway.'],
  },
  Multan: {
    intro: 'Multan, the City of Saints, is known for its shrines, blue pottery and mangoes. Guest houses are a practical choice for family visits, Nishtar Hospital and business in south Punjab.',
    areas: [
      ['gulgasht-colony', 'central, with markets and restaurants'],
      ['bosan-road', 'close to the university and main offices'],
      ['dha-multan', 'quiet and secure, with motorway access'],
      ['shah-rukn-e-alam-colony', 'residential and well connected'],
    ],
    nearby: 'The shrines of Shah Rukn-e-Alam and Bahauddin Zakariya, Multan Fort, Ghanta Ghar and Hussain Agahi Bazaar.',
    tips: ['Summers are very hot: check air conditioning and backup power before you book.'],
  },
  Faisalabad: {
    intro: 'Faisalabad, Pakistan\'s textile city, draws business visitors and families year-round. Guest houses offer good value close to the industrial and commercial areas.',
    areas: [
      ['madina-town', 'central, with restaurants and shopping'],
      ['peoples-colony-no-1', 'established residential area near D Ground'],
      ['d-ground', 'the commercial and food hub'],
      ['canal-road', 'easy access across the city'],
    ],
    nearby: 'The Clock Tower and its eight bazaars, Gatwala Wildlife Park and the University of Agriculture.',
    tips: ['Ask for a guest house near your factory or office — the city is spread along long roads.'],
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
