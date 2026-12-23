/*
 * City guides, part one: Islamabad, Lahore, Karachi, Rawalpindi, Murree, Hunza.
 *
 * Written city by city from research done in December 2026. Every city has
 * its own shape on purpose: do not turn these into a shared outline, that is
 * what made the old text useless. Facts that move (roads, closures, bus
 * routes) carry a date in the text so a reader can judge them.
 *
 *   [[area-slug|words]]  a link to /guest-houses/<city>/<area-slug> when that
 *                        area page exists, plain words when it does not
 *   faq                  "Q: ..." / "A: ..." pairs, a blank line between them
 */
export interface CityGuide {
  html: string;
  faq: string;
}

export const CITY_GUIDES_A: Record<string, CityGuide> = {
  Islamabad: {
    html: `
<h2>Choosing a sector in Islamabad</h2>
<p>An Islamabad address tells you where you are before you open a map. The letter is the distance from the hills: E sits against the Margallas, then F, G, H and I as you move away from them. The number climbs from east to west, so F-6 is near the Secretariat and embassies while F-11 is out on the western side. The last digit, as in G-9/4, is one of the four quarters of the sector, and the market in the middle is the <strong>Markaz</strong>. If a guest house gives you only "F-10", ask for the quarter and street. A sector is about two kilometres across, which is a long walk with bags.</p>

<h3>Match the sector to the reason you came</h3>
<ul>
<li><strong>A visa appointment or an office in the Red Zone:</strong> [[f-6|F-6]] and [[g-6|G-6]] are closest, with [[f-7|F-7]] just behind. Most visitors enter the Diplomatic Enclave on its shuttle bus and not in their own car, so read the instructions on your appointment letter and leave an extra hour.</li>
<li><strong>Treatment at PIMS:</strong> the hospital is in G-8. [[f-8|F-8]] is across the avenue and [[g-9|G-9]] is the next sector over, and G-9 is usually kinder on the budget if you are staying for days.</li>
<li><strong>Shifa International:</strong> it is in H-8, so F-8, G-9 and [[i-8|I-8]] all work.</li>
<li><strong>Family trip with shopping and dinner on foot:</strong> F-7 for Jinnah Super, F-6 for Super Market and Kohsar, or [[f-10|F-10]] for its Markaz, which stays busy late.</li>
<li><strong>Driving in from Lahore or Peshawar, or leaving early for the airport:</strong> [[g-11|G-11]], [[g-13|G-13]], [[e-11|E-11]] and [[f-11|F-11]] save you crossing the whole city. E-11 is made up of housing societies with their own street numbering, so get a map pin and not just a house number.</li>
</ul>

<h3>The Metrobus is useful if you stay on its line</h3>
<p>The Red Line starts at Pak Secretariat, follows Jinnah Avenue past Blue Area, turns down 9th Avenue and carries on through Faizabad and Murree Road to Saddar in Rawalpindi. For guest houses in G-9 the stop to know is <strong>Chaman</strong>, beside G-9/4. The airport line leaves from Faiz Ahmad Faiz station. Apart from that corridor and the feeder buses you will be using ride apps, since the residential streets of the F sectors have little public transport.</p>

<h3>Evenings in the hills</h3>
<p>Plenty of old guides still send people to Monal for dinner. It closed in September 2024 after the Supreme Court ordered the restaurants out of the national park. Pir Sohawa road and the viewpoints are still worth the drive, but eat before you go. Walkers should look at Trail 3, which starts on Margalla Road beside F-6/3 and takes about two hours to Pir Sohawa for someone reasonably fit. The administration closes the trails during heavy rain warnings.</p>

<h3>Before you pack</h3>
<p>December and January bring fog on the M-1 and M-2, and the motorway police shut sections at night and in the early morning. If you are driving up for a morning appointment, arrive the evening before. Rooms are cold in those months too: ask what heats yours, because gas pressure drops in winter and a heater that depends on it may not do much.</p>
`,
    faq: `
Q: How far is Islamabad airport from the guest house sectors?
A: The airport is about 20 to 25 km from the centre. G-13, E-11 and F-11 are the quicker side of the city for it, F-6 and G-6 are the far side. Allow around 45 minutes from the F sectors in normal traffic, and more in winter fog.

Q: Which sector is best for a visa interview?
A: F-6 or G-6. Both are a short ride from the Diplomatic Enclave. Check your appointment letter for how to enter, because most visitors have to use the shuttle bus from outside the enclave.

Q: Is the H-9 Sunday Bazaar open?
A: It normally runs on Tuesday, Friday and Sunday, but it burned in June 2026 and the city closed it from mid-October over fire safety. It was reported to be reopening on 6 December 2026. Ask your host before making a trip for it.

Q: Is Monal open again?
A: No. The restaurant on Pir Sohawa closed in September 2024 on court orders. The road and the viewpoints are open to visitors.
`,
  },

  Lahore: {
    html: `
<h2>Lahore from a guest house: old city days, Gulberg nights</h2>
<p>People come to Lahore for the walled city and then sleep somewhere else entirely. The old bazaars around Delhi Gate and the Fort have very few guest houses that suit a family with a car. The rooms are in Gulberg, Johar Town, Model Town and Garden Town, 20 minutes to an hour away depending on the time of day. So decide first what the trip is really for, and let the sightseeing be the thing you travel to.</p>

<h3>If you are here for an event or a hospital in the south</h3>
<p>[[johar-town|Johar Town]] has the largest group of guest houses we list on this side of the city, most of them in the R, Q, J and H blocks near Emporium Mall. The Expo Centre is on Abdul Haq Road in the same neighbourhood, so during a big exhibition the nearby houses go first and prices follow. Shaukat Khanum and Doctors Hospital are both here as well, and families often take a room by the week. Ask for the block when you book. Johar Town is large, and "near Emporium" can mean a five minute walk or a rickshaw ride.</p>

<h3>If work or eating out decides it</h3>
<p>[[gulberg|Gulberg]] is where the offices, Liberty Market and MM Alam Road are. Streets one or two turns off Main Boulevard, such as Gurumangat Road and the B and C blocks, are quieter than the boulevard and still walkable to dinner. Match nights at Gaddafi Stadium change everything: roads around it are closed for hours, so check the fixture list if you are staying nearby and driving.</p>

<h3>If you want quiet</h3>
<p>[[model-town|Model Town]] was laid out in the 1920s as a cooperative society and still behaves like one. It has big trees, a large central park and a small market in each block. It also shuts most of its gates at night and leaves only a few open, so ask your host which gate to use if you will be back late. [[garden-town|Garden Town]] is next door, near Barkat Market and Punjab University's new campus.</p>

<h3>Getting to the old city without the car</h3>
<p>The Metrobus runs the length of Ferozepur Road. Board at Kalma Chowk, Model Town or Ittefaq Hospital and get down at Azadi Chowk for Badshahi Mosque, the Fort and Fort Road food street, or at Bhatti Chowk for Data Darbar. The Orange Line train crosses the city the other way. Its Anarkali station puts you near the museum and Old Anarkali, and Shalamar Garden has a stop of its own. From Johar Town the closest end of that line is Ali Town or Thokar. Both services stop at about ten at night, so the ride home from a late dinner will be a car.</p>

<h3>Months to think twice about</h3>
<p>From November the smog settles in, and by late December it mixes with fog. Flights slip and the M-2 and M-11 close for hours, usually between night and mid-morning. Anyone with asthma is better off in February or March. June passes 45 degrees, and in that heat a room whose backup covers only the fan is no bargain. Ask about the AC specifically.</p>
`,
    faq: `
Q: Where should I stay in Lahore for Shaukat Khanum hospital?
A: Johar Town, where the hospital is. Tell the guest house you are a patient's family and ask about weekly rates, a ground floor room and use of the kitchen.

Q: Can I visit Lahore Fort at night?
A: Yes. Since mid-October 2026 the Fort has been open for night visits from 7 pm to 11 pm on a separate ticket: Rs 1,000 for adults, Rs 500 for children aged 3 to 10 and Rs 2,000 for foreign visitors (prices as announced, last checked December 2026). Confirm with the ticket counter before you go.

Q: Which area is easiest for the old city by public transport?
A: Anywhere close to a Ferozepur Road Metrobus stop, such as Model Town, Garden Town or the Kalma Chowk side of Gulberg. Get off at Azadi Chowk for the Fort and Badshahi Mosque.

Q: How do I see the Wagah ceremony without a car?
A: Take the Punjab tourism department's (TDCP) sightseeing bus. Its Wagah trip runs in the afternoon and returns in the evening, usually about 3 pm to 7 pm. The start moves with the season because the ceremony is at sunset, so confirm the time and fare with TDCP and book a day ahead. Private cars should leave central Lahore by early afternoon.
`,
  },

  Karachi: {
    html: `
<h2>In Karachi, book the road, not the area name</h2>
<p>Two guest houses that look close on a map of Karachi can be an hour apart at six in the evening. The city moves along a few long roads. Pick the one that passes the place you have to be, then find a room just off it.</p>

<h3>Shahrah-e-Faisal: the safe choice for a short visit</h3>
<p>This is the road from the airport to the city centre. [[pechs|PECHS]] Block 6 and the Nursery side sit right beside it, and a good number of the guest houses we list are in those lanes. You can reach a flight, a meeting on Faisal or a dinner in Clifton from here without crossing half the city. The furniture market at Nursery and the food on Tariq Road and in Bahadurabad are close. The trade-off is noise, so ask for a room at the back.</p>

<h3>Rashid Minhas Road and University Road: Gulshan and Johar</h3>
<p>[[gulshan-e-iqbal|Gulshan-e-Iqbal]] works for Karachi University, NED, the Expo Centre and for families with relatives on this side. Block 10-A, along Rashid Minhas Road, is a cluster of its own, and that road runs straight down to Shahrah-e-Faisal near the airport. <strong>University Road is the one to ask about.</strong> It has been dug up for the Red Line bus for years. In late September 2026 the Sindh government promised the road work would be finished within two months, while the bus line itself was not expected before mid-2027. Your host will know which stretch is passable this week, and Google Maps often does not.</p>

<h3>Clifton and Defence: by the sea, far from the rest</h3>
<p>[[clifton|Clifton]], Bath Island and [[dha-phase-6|DHA]] are for consulates, the beach, Dolmen Mall and Boat Basin. Bath Island and the Teen Talwar end are the most convenient, since you are already halfway to the city. Sea View fills up on weekend evenings and the traffic with it.</p>

<h3>Coming for treatment</h3>
<ul>
<li><strong>Aga Khan and Liaquat National</strong> are both on Stadium Road. PECHS, Bahadurabad and the near end of Gulshan are the sensible places to stay.</li>
<li><strong>Jinnah Hospital and the heart institute, NICVD,</strong> are on Rafiqui Shaheed Road in the Cantonment, close to the PECHS end of Shahrah-e-Faisal.</li>
<li><strong>Dr Ziauddin in Clifton</strong> has a few guest houses in the lanes around it, so you can walk to visiting hours.</li>
<li><strong>Indus Hospital</strong> is in Korangi, which has few places to stay. Budget for a daily ride from DHA or PECHS.</li>
</ul>

<h3>Questions a Karachi guest asks before paying</h3>
<p>Does the generator run the AC, or only lights and fans? Is the water supply steady, or does it depend on tankers? Is there parking inside the gate? None of these are rude here. In July and August add one more, whether the street floods, because low-lying lanes in Gulshan and PECHS can hold water for a day after heavy rain. November to March is the easy season.</p>
`,
    faq: `
Q: Which area of Karachi is closest to the airport?
A: Gulistan-e-Johar, and Gulshan-e-Iqbal along Rashid Minhas Road. PECHS Block 6 is a little further but on the direct road, so it often takes the same time.

Q: Is University Road open?
A: It has been under construction for the Red Line bus. On 28 September 2026 the provincial government said the road would be completed within two months. We have not seen that confirmed, so ask your host on the day you travel.

Q: Where do families stay near Aga Khan Hospital?
A: PECHS, Bahadurabad and the start of Gulshan-e-Iqbal, all a short drive from Stadium Road. Ask for a monthly or weekly rate if the treatment is long.

Q: Is there a bus from the airport side to Sea View?
A: The People's Bus Service has run an electric route, EV-1, between Malir Cantonment and Sea View. Services stop around 8 pm and routes change, so check before relying on it.
`,
  },

  Rawalpindi: {
    html: `
<h2>Rawalpindi: check which Rawalpindi first</h2>
<p>A guest house with "Rawalpindi" in its address may be in a lane off Murree Road, in Bahria Town on the far southern side, or out along Adiala Road. Those are three different trips. Bahria alone has phases that are half an hour apart. Before you compare prices, open the map pin on each listing and measure it against the one place you must reach.</p>

<h3>Murree Road, for the Metrobus and the bazaars</h3>
<p>The road is noisy and it is the most practical address in the city. The Metrobus runs above it from Saddar through Marrir Chowk, Liaquat Bagh, Committee Chowk, Waris Khan, Chandni Chowk, Rehmanabad and 6th Road to Faizabad, and then into Islamabad as far as the Secretariat. A room in [[satellite-town|Satellite Town]] or near Committee Chowk therefore costs Pindi money and still gets you to Blue Area with no parking to worry about. Faizabad is where many intercity coaches load, which is handy for a 6 am bus and tiring for anything longer than a night.</p>

<h3>For the hospitals</h3>
<ul>
<li><strong>CMH, the Military Hospital and the Armed Forces heart institute (AFIC)</strong> are in the Cantonment. [[saddar|Saddar]] and the Mall are nearest, and [[chaklala-scheme-3|Chaklala]] is the quieter alternative.</li>
<li><strong>Benazir Bhutto Hospital</strong> is on Murree Road by Chandni Chowk, within walking distance of guest houses there.</li>
<li><strong>Holy Family</strong> is in Satellite Town.</li>
</ul>
<p>Cantonment roads have check posts. Keep the CNIC of everyone in the car within reach, and carry the appointment slip.</p>

<h3>Bahria Town, for a family with a car</h3>
<p>[[bahria-town-phase-7|Phase 7]] has the restaurants. [[bahria-town-phase-8|Phase 8]] and Safari Valley are calmer, newer and further still. You get wide streets, parks and backup power, which is why wedding guests take whole houses there. You also give up the Metrobus and add a long drive to anything in the old city. Without a car, don't.</p>

<h3>A free evening</h3>
<p>Start at Bank Road in Saddar for shoes and books, then go to Kartarpura, the food street in the old city that does nihari and paye until late and is packed before dawn in Ramazan. Raja Bazaar is for wholesale buying in the morning. It is not a place to drive into. When there is a match at the cricket stadium, Stadium Road closes and Murree Road is stopped between Faizabad and Double Road while the teams move.</p>
`,
    faq: `
Q: Is it cheaper to stay in Rawalpindi and work in Islamabad?
A: Often, yes, and it works well if both ends are near the Metrobus. Stay near Satellite Town, Chandni Chowk or Committee Chowk and ride to Blue Area or the Secretariat. It does not work from Bahria Town without a car.

Q: Where is Islamabad airport from Rawalpindi?
A: West of both cities, roughly 21 km from Rawalpindi. The old airport at Chaklala no longer handles passenger flights, so ignore "near the airport" in older listings.

Q: Which area is closest to CMH and AFIC?
A: Saddar and the Mall Road side of the Cantonment, followed by Chaklala.

Q: Is Bahria Town a good base for sightseeing?
A: Only with a car. It is comfortable and quiet, but it is a long way south of the old city and Islamabad.
`,
  },

  Murree: {
    html: `
<h2>Murree, by the calendar</h2>
<p>The same room in Murree can be a bargain, a splurge or unreachable, and the date decides which. The town is an hour from Islamabad on the expressway when the road is clear, and most of what goes wrong on a Murree trip goes wrong in the car.</p>

<h3>Late December to February: snow</h3>
<p>This is what most families come for, and it needs the most care. The administration limits the crowds. Around Christmas and New Year 2025 only families were let through to Mall Road and GPO Chowk, and similar orders have come with little notice in other years. Look for that week's announcement before you leave home. If snow is forecast, stay on the side you arrive from, keep half a tank of fuel, and carry chains, blankets and food. In January 2022 people died in cars trapped overnight in a storm. If you get stuck, do not sit with the engine running and the windows shut, and clear the snow from around the exhaust.</p>

<h3>March, April, October and November: the quiet months</h3>
<p>The days are clear, there is parking on the street, and owners answer the phone. If your dates are flexible, go now and spend the saving on a room with a view.</p>

<h3>May to August, and every long weekend: queues</h3>
<p>On one July weekend in 2026 the expressway, the Mall and the roads around it jammed together, with construction on Mall Road making it worse. Travel on a weekday, or be past the toll plaza before breakfast. Hotels were full that weekend, so do not arrive without a booking.</p>

<h3>Where to put the car, and yourself</h3>
<ul>
<li><strong>On or just below [[mall-road|the Mall]]</strong>, including Cart Road and Viewforth Road: you walk everywhere, but many of these buildings are older than cars and have no parking. Ask exactly where yours will spend the night.</li>
<li><strong>[[kashmir-point|Kashmir Point]] and Pindi Point</strong> are the two ends of the ridge. They are quieter, still walkable, and have the better views.</li>
<li><strong>Sunny Bank and [[jhika-gali|Jhika Gali]]</strong> sit on the through roads, which makes them good for one night with a car and less charming for three.</li>
<li><strong>[[bhurban|Bhurban]]</strong>, about 11 km out, has cottages with space for children, and you can miss Murree's traffic altogether. [[patriata|Patriata]], 15 km the other way, is for the chairlift.</li>
</ul>

<h3>On arrival</h3>
<p>Men will wave you down at the roadside offering rooms. If you have a booking, drive on. Whatever you booked, confirm three things by phone that morning: hot water, what heats the room (gas pressure falls in the cold), and whether the last stretch to the gate can be driven after snow.</p>
`,
    faq: `
Q: Can bachelors go to Murree at New Year?
A: Not reliably. For Christmas and New Year 2025 entry to Mall Road was limited to families and others were turned back. Check the district administration's notice for your dates, and look at the Galiyat as the alternative.

Q: Do I need snow chains?
A: If snow is falling or forecast, yes. Many hire cars do not carry them. Small two-wheel-drive cars struggle on the side roads even when the main road has been cleared.

Q: How long does it take from Islamabad to Murree?
A: About an hour on the expressway in normal traffic and roughly an hour and a half on the old road. On summer weekends and snow days it can take several times that.

Q: Is Bhurban better than Mall Road for families?
A: With small children and a car, usually. You get space, parking and quiet. Choose the Mall if you want shops and restaurants on foot.
`,
  },

  Hunza: {
    html: `
<h2>Which village in Hunza?</h2>
<p>Hunza is a string of villages along the Karakoram Highway, and the name on the booking matters more here than it does in a city. Going up from Gilgit, about 100 km and two to three hours away, you meet them in this order.</p>

<h3>Aliabad</h3>
<p>[[aliabad|Aliabad]] is the working town: banks, the hospital, the main bus stand and the fuel pumps, all on the highway. Rooms cost less and the road is noisy. Vans to Gilgit leave from here through the day, roughly every half hour. It suits you if you have no car, if you arrive after dark, or if you are leaving early.</p>

<h3>Ganish and Karimabad</h3>
<p>Ganish is the old settlement down by the river, right on the highway. [[karimabad|Karimabad]] climbs the slope above it, and this is the Hunza of the photographs, with Baltit Fort at the top, terraces below and Rakaposhi across the valley. The lanes are steep. If someone in the family has bad knees, ask how many steps there are between the parking and the room. From Aliabad you need a shared taxi for the last part.</p>

<h3>Altit</h3>
<p>[[altit|Altit]] is a short way beyond Karimabad and quieter. Its fort is older than Baltit, with a tower said to be around 1,100 years old, and an orchard garden below it where people sit for the afternoon. Both forts were restored by the Aga Khan Trust for Culture and charge separate tickets.</p>

<h3>Gulmit and Passu</h3>
<p>After the tunnels at Attabad Lake you are in Gojal, or Upper Hunza, where people speak Wakhi and the valley opens out. The lake itself dates only from January 2010, when a landslide dammed the river. [[gulmit|Gulmit]] is a flat, easy village for families. [[passu|Passu]] is for walkers and for the view of the Cones from your window. Staying a night up here also takes an hour or more off each side of a Khunjerab day.</p>

<h3>When to come</h3>
<ul>
<li><strong>Mid-March to mid-April</strong> for blossom. The lower villages flower first and Gojal a week or two later, so if you have missed it in Karimabad, keep driving.</li>
<li><strong>June to September</strong> for warm days and open passes, including the short road over Babusar.</li>
<li><strong>Late October</strong> for the poplars turning yellow. Nights are already near freezing.</li>
<li><strong>December to February</strong> only if you know what you are choosing. Many places close. Power comes from streams that shrink in the cold, and in January 2025 residents blocked the highway after getting as little as half an hour of electricity a day. Ask about solar, a generator and wood or gas heating before you pay.</li>
</ul>

<h3>Eat what the kitchen makes</h3>
<p>Family-run houses will usually cook local food if you ask in the morning: chapshuro (meat in flatbread), diram fitti, dawdo soup and anything involving apricots. Bring enough cash for the upper villages. Gulmit has had a single ATM, and foreign cards often fail outside Aliabad and Gilgit.</p>
`,
    faq: `
Q: Is Karimabad or Aliabad better to stay in?
A: Karimabad for the views, the forts and walking. Aliabad for lower prices, buses, the hospital and shops. They are a few kilometres apart, so you can sleep in one and spend the day in the other.

Q: Can I visit Khunjerab Pass in winter?
A: Do not plan on it. The pass is at about 4,700 metres and closes to ordinary traffic in deep winter, with dates that shift with the snow. May to October is dependable.

Q: Do guest houses in Hunza have electricity all day?
A: Not always, and least of all in winter. Ask what the backup is and whether it runs the heating or only the lights and phone charging.

Q: How do I reach Hunza without a car?
A: Buses run overnight from Rawalpindi and Islamabad to Gilgit and Aliabad. From Gilgit, vans leave for Aliabad all day. Flights to Gilgit take about 45 minutes but are often cancelled for weather.
`,
  },
};
