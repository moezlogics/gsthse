import type { CityGuide } from './city-guides-a';

/*
 * City guides, part two: Skardu, Swat, Naran, Peshawar, Multan, Faisalabad.
 * Same rules as city-guides-a.ts: each city keeps its own shape, and facts
 * that move carry a date.
 */
export const CITY_GUIDES_B: Record<string, CityGuide> = {
  Skardu: {
    html: `
<h2>Plan Skardu around the flight and the jeep</h2>
<p>Skardu town is compact enough to cross on foot in half an hour, so the exact street of your guest house matters less than it does elsewhere. What shapes the trip is how you get in, and how many days you spend out at the lakes and on Deosai.</p>

<h3>Getting in, with a day to spare</h3>
<p>The flight from Islamabad is one of the best in the world on a clear morning, and it is cancelled when the valley is covered in cloud. Karachi and Lahore have had direct flights too, on fewer days. Never put your return flight the day before a wedding or an international connection. If it is cancelled, the way out is the road: about 167 km from the Karakoram Highway at Jaglot, rebuilt in recent years and now three to four hours to the Gilgit side where it once took a full day. It follows the Indus gorge and slides still close it, as a flash flood did for several days in July 2026.</p>

<h3>Which side of town</h3>
<ul>
<li><strong>Satpara Road:</strong> the start of the road to Satpara Lake and Deosai, with several of the guest houses we list. Your jeep leaves without going through the bazaar.</li>
<li><strong>Alamdar Road, Kushmara and the streets around Abdullah Hospital:</strong> closest to shops, restaurants and a pharmacy. Best if you are without a car.</li>
<li><strong>Airport Road and Katpana:</strong> open sky and the cold desert next door, about 9 km from the centre. You will need transport for dinner.</li>
<li><strong>[[khaplu|Khaplu]]</strong> is not a suburb. It is about 100 km east, with its own palace and a cooler, greener valley. Give it at least one night. [[shigar|Shigar]], some 30 km away, can be done either way.</li>
</ul>

<h3>Four days that work</h3>
<ol>
<li><strong>Arrive and do nothing hard.</strong> You are at about 2,300 metres. Walk through the bazaar, then see the Katpana dunes before sunset.</li>
<li><strong>The Kachura lakes.</strong> Lower Kachura is the resort lake people call Shangrila. Upper Kachura is the wilder one, and reaching the water means a walk down. Roughly 30 km each way.</li>
<li><strong>Deosai.</strong> Around 30 km to the edge of the plateau and well over 4,000 metres once you are on it. Start early, carry warm layers in July, and turn back if anyone has a bad headache. It is a summer road, open from about June until the snow returns. In June 2026 a river took out a section and left visitors stranded for a time, so ask that morning.</li>
<li><strong>Shigar Fort</strong> and the drive along the river, or a spare day if the weather has eaten one.</li>
</ol>
<p>Sleeping inside Deosai has become harder. The Gilgit-Baltistan government banned seasonal hotels and commercial activity in the park in December 2025, after a visitor was attacked by a bear at Bara Pani, so most people now base themselves in Skardu and go up for the day.</p>

<h3>Small things that save trouble</h3>
<p>Buy a SCOM SIM, since other networks fade once you leave town. Draw cash in Skardu before going to Khaplu or Shigar. Fruit is the local luxury: apricots in July, then grapes and apples into October. In winter nights fall well below minus 10, water pipes freeze and few places stay open, so phone ahead and ask what they do for heating and running water.</p>
`,
    faq: `
Q: How many days do I need in Skardu?
A: Four full days covers the lakes, Deosai, Shigar and the desert. Add one more as a buffer for a cancelled flight, and one night in Khaplu if you can.

Q: When does Deosai open?
A: Usually in June, once the snow is cleared, and it closes when snow returns, around November. The exact week changes every year.

Q: Can I drive to Skardu in my own car?
A: Yes. The Jaglot to Skardu road is paved and an ordinary car manages it. Deosai and the track to some lakes need a jeep. Avoid driving the gorge after dark or in heavy rain.

Q: Is Skardu open in winter?
A: The town is, but many guest houses close and it is very cold, with nights often below minus 10. Confirm heating and hot water before you pay.
`,
  },

  Swat: {
    html: `
<h2>Swat is one road going up</h2>
<p>From Mingora the N-95 follows the river north through Madyan and Bahrain to Kalam, gaining height all the way. Islamabad to Mingora is about 250 km, most of it on the motorway to Chakdara, and takes four to five hours. Kalam is another 70 to 100 km that can take as long again. Trying to do it in one push is the most common mistake people make here. Sleep once on the way up.</p>

<p><strong>[[mingora|Mingora]] and [[fizagat|Fizagat]]</strong> make the sensible first night. There are banks, hospitals at Saidu Sharif, the emerald and shawl bazaars, and the Swat Museum with its Gandhara sculpture. Fizagat is the riverside strip at the north end. Choose a building set back from the bank, and do not let children play on the dry riverbed. In June 2025 a visiting family was swept away here when the water rose suddenly.</p>

<p><strong>Miandam</strong> is what repeat visitors pick. It is a village up a side road before Madyan, cool, green and without a through road, so the only traffic is people staying there. A couple of the houses we list under Mingora are in fact here, so look at the address.</p>

<p><strong>[[malam-jabba|Malam Jabba]]</strong> is a different branch, about 40 km from Mingora, with the ski slope and chairlift. Snow is most dependable in January. Rooms at the top cost more, and you are paying to be there before the day visitors arrive.</p>

<p><strong>[[madyan|Madyan]] and [[bahrain|Bahrain]]</strong> are bazaar towns at the river's edge, at around 1,300 metres. Trout is the thing to order in Madyan. In Bahrain the streams meet in the middle of town and the noise of the water covers the noise of the road. Both were badly damaged in the floods of 2010 and 2022, and it is fair to ask how high above the water your room is.</p>

<p><strong>[[kalam|Kalam]]</strong>, near 2,000 metres, has the forest, the wide valley and the jeeps to Mahodand Lake. Nights are cold even in July. Most guest houses are around the bazaar and Tehsil Road, and the ones towards Ushu are quieter.</p>

<h3>The part beyond Bahrain</h3>
<p>This stretch decides whether your plan holds. A flash flood blocked it at Mankiyal in September 2026. During the Muharram holidays in June, cars stood for hours. In the week before Christmas 2026 the district administration was reported to have closed Bahrain to Kalam, and Kalam to Mahodand, because of snow and avalanche risk. Ask in Mingora or Bahrain and not on social media, reach Kalam before dark, and in winter carry chains or go by 4x4. The Mahodand track stays shut until late spring.</p>

<h3>Manners and money</h3>
<p>Swat is conservative and very hospitable. Dress modestly in the bazaars and ask before photographing people, women above all. Card machines are rare past Mingora, so take cash up with you.</p>
`,
    faq: `
Q: Should I stay in Mingora or Kalam?
A: Both, if you have three nights or more: one in Mingora or Miandam on the way up, then two in Kalam. With only two nights, stay lower down and visit Malam Jabba, or you will spend the trip in the car.

Q: Is the road to Kalam open now?
A: It is open for most of the year, but snow, slides and floods close the section after Bahrain. It was reported closed for snow on 21 December 2026. Ask your host on the morning you travel.

Q: Do I need a jeep in Swat?
A: Not as far as Kalam in summer. For Mahodand Lake, yes. You hire it with a driver in Kalam bazaar, and guest houses arrange it.

Q: When is the ski season at Malam Jabba?
A: From late December to February, with January the safest bet for snow. Weekends are crowded, so go in the middle of the week if you want to ski and not queue.
`,
  },

  Naran: {
    html: `
<h2>Naran is only open for part of the year</h2>
<p>Here is how 2026 went, because it is a fair picture of most years. The Kaghan road opened to all traffic on 21 April after five months under snow. Babusar Pass followed on 25 May. By November snow was falling again, the road was cleared only as far as Naran, and both Babusar Top and the lake were closed. Between those dates sits a season of about six months, and everyone in Pakistan wants the same eight weeks of it.</p>

<ul>
<li><strong>Late April and May:</strong> snow still lies beside the road, the waterfalls are full and rates are low. Some houses are only just opening, so hot water is not guaranteed. The jeep track to Saiful Muluk may still be blocked.</li>
<li><strong>June to mid-August:</strong> everything is open and everything is full. Eid is the worst of it. Book before you leave home.</li>
<li><strong>September:</strong> the best month for people without school children. Clear mornings, thin traffic, Babusar still open.</li>
<li><strong>October:</strong> yellow trees, frost at night, and owners who will bargain. Watch the forecast.</li>
</ul>

<h3>The bazaar, the bypass and the lake road</h3>
<p>Naran town is one long strip. A room on the [[naran-bazaar|main bazaar]] has restaurants, jeeps and shops at the door, and horns until midnight in July. The bypass gives you the river without the noise. Jheel Road is where the track to Saiful Muluk begins, so jeeps start early there, which is a blessing or a curse depending on when you mean to get up. Whichever you choose, ask whether the building stands clear of the river. Since 2021 the authorities have pulled down a number of illegally built hotels along the Kunhar and its streams.</p>

<h3>Staying outside Naran</h3>
<p>[[batakundi|Batakundi]], further up, is quiet and close to Lalazar. [[kaghan|Kaghan]] town is lower, cheaper and a reasonable stop if you started late. [[shogran|Shogran]] is on its own side road well before Naran, with a separate jeep ride to Siri Paye. It is a place to spend a night and not something to squeeze in on the drive up.</p>

<h3>Saiful Muluk and Babusar</h3>
<p>The lake is 9 km from town by jeep only. Go before eight in the morning for still water, the reflection and half the crowd. Agree the fare and the waiting time before you get in. For Babusar, fill the tank and leave early. The top is above 4,100 metres, afternoon cloud comes in fast, and the descent on the Chilas side is long and steep, so use low gear and let the brakes rest. If you are carrying on to Gilgit or Hunza, this road saves hours over the Karakoram Highway, but only while it is open.</p>

<p>One last thing. Nights in Naran are cold in every month. Ask for extra quilts when you check in and not at eleven at night, when they have all been given out.</p>
`,
    faq: `
Q: When does Naran open and close?
A: In 2026 the road opened on 21 April. It normally stays open until heavy snow in November or December, and most guest houses shut well before that. Dates change by weeks each year.

Q: Is Babusar Top open?
A: Usually from late May or June until October or early November. In 2026 it opened on 25 May. Check on the day, as a single snowfall can close it.

Q: Can my car go to Lake Saiful Muluk?
A: No. The track is for jeeps, which you hire in Naran bazaar or through your guest house.

Q: Naran or Shogran for small children?
A: Shogran is calmer, with meadows beside the hotels. Naran has more to do and more food, but also traffic and noise. If you have three nights, do one in Shogran and two in Naran.
`,
  },

  Peshawar: {
    html: `
<h2>Peshawar's guest houses are in University Town, and so is the reason</h2>
<p>Look at the addresses on this page and you will keep seeing the same two streets: Rehman Baba Road and Abdara Road. Both are in University Town, a grid of old bungalows off University Road. Aid agencies rented here for decades, and many of those houses later became guest houses. That is why you get lawns, high walls and a cook, a few minutes from the busiest road in the city.</p>

<h3>What is close</h3>
<p>Khyber Teaching Hospital, the University of Peshawar and Islamia College are all along the same stretch of [[university-road|University Road]]. If you are here for an admission, an exam or a patient at KTH, you may not need a car at all. The BRT stops at Tehkal, Abdara Road, University Town and the University, with a bus every few minutes at busy times. Get a Zu card at the station on your first ride. The same line runs east to Saddar and the old city, and west to Hayatabad and Karkhano Market.</p>

<h3>When Hayatabad makes more sense</h3>
<p>[[hayatabad|Hayatabad]] is the planned township at the western end. Hayatabad Medical Complex, the Peshawar Institute of Cardiology, Rehman Medical Institute and Shaukat Khanum's Peshawar hospital are all there. For repeated visits to any of them, stay on that side. It is greener and calmer, and it is about 45 minutes from Qissa Khwani in traffic. Lady Reading Hospital is the exception. It is in the old city, right beside Bala Hisar Fort, so from University Town take the BRT and skip the parking.</p>

<h3>An afternoon in the old city</h3>
<p>Go around three. Start at Mahabat Khan Mosque among the goldsmiths, walk down to Qissa Khwani for green tea, then up to the Ghanta Ghar and on to Mohallah Sethian, where the Sethi House shows how the merchants who traded with Bukhara lived. Gor Khatri is at the top of the same hill. End at Namak Mandi, where meat is sold by weight and cooked in its own fat with salt and little else. Order less than the waiter suggests. For chapli kabab people here argue about Jalil and a dozen others, and all of them are better eaten there than packed.</p>

<h3>Worth knowing before you book</h3>
<ul>
<li>Tell the guest house if anyone in your party holds a foreign passport. Some places in Peshawar are not set up to host foreigners and will say so only at the door.</li>
<li>Carry original CNICs for all adults. Checks are routine, both at reception and on the road.</li>
<li>June averages 40 degrees and the evenings barely cool. October to March is far kinder, though January nights drop to about 5.</li>
<li>The Khyber Pass and Torkham road need permission that is not always given. Do not build a trip around them without checking first.</li>
</ul>
`,
    faq: `
Q: Where should I stay for Lady Reading Hospital?
A: There are few family guest houses beside it. University Town is the usual choice, with a direct BRT ride into the city. For Hayatabad Medical Complex, the cardiology institute or Shaukat Khanum, stay in Hayatabad.

Q: Is University Town safe and quiet for families?
A: It is a residential area and most guest houses are walled bungalows with a guard at the gate. Rooms facing University Road get traffic noise, so ask for one at the back.

Q: Which BRT station is nearest to the guest houses?
A: Abdara Road or University Town, depending on the street. The stations are one stop apart.

Q: Where can I eat late?
A: Namak Mandi in the old city and the restaurants around University Town both serve until late in the evening. In Ramazan the old city stays awake until sehri.
`,
  },

  Multan: {
    html: `
<h2>Living with the heat in Multan</h2>
<p>From May to August the day in Multan is split in two. The city works until about noon, disappears, and comes back after sunset. June highs average 42 degrees and dust storms blow in without much warning. A guest house here is really a place to spend the afternoon, so judge it on that. Does the AC run on the generator? Does the room face west? Is there a lounge where the family can sit for four hours? Between November and February the question goes away, and Multan is one of the most pleasant cities in Punjab.</p>

<h3>Two Multans to choose from</h3>
<p><strong>The north, along [[bosan-road|Bosan Road]] and [[gulgasht-colony|Gulgasht]],</strong> is the newer side: restaurants, clothing brands, coaching academies and Bahauddin Zakariya University at the far end. The Metrobus runs down this side, from the university through Gulgasht and Chungi No 9 towards Kumharanwala Chowk, and students' parents fill the guest houses at admission time.</p>
<p><strong>Nawan Shehr, LMQ Road and Old Bahawalpur Road</strong> are the older, central side, near the High Court bench, the Cantonment and Nishtar Hospital. Lawyers and patients stay here, and so should you if you came for the shrines. You will be ten or fifteen minutes from the Fort and not forty.</p>

<h3>The Fort before breakfast</h3>
<p>Reach the old fort mound by seven. The tomb of Shah Rukn-e-Alam, finished in the 1320s, catches the early light on its brick and blue tile, and the courtyard is nearly empty. Bahauddin Zakariya's shrine is a short walk away. Take off your shoes at both, and carry socks in summer because the stone burns by ten. Go down to Hussain Agahi bazaar as it opens for khussas, camel-skin lamps and blue pottery, and bargain properly. During the urs at either shrine rooms across the city are taken weeks ahead.</p>

<h3>Taking something home</h3>
<p>Sohan halwa is sold on every corner. Buy it from a shop that is making it in the back, and ask for the date. Mangoes run from June into August, with Chaunsa last and, for most people here, best. Orchard owners will pack a crate that survives the drive to Lahore if you tell them the day you are travelling.</p>

<h3>Flying in</h3>
<p>The airport is only about 4 km west of the city, next to the Cantonment, and it has direct flights from the Gulf and Saudi Arabia. If you land at 3 am, choose a guest house on the Cantt or Nawan Shehr side and tell them your flight number, since many smaller places lock the gate at night.</p>
`,
    faq: `
Q: Which part of Multan is best for Nishtar Hospital?
A: The central side: Nishtar Road, Nawan Shehr and the Cantonment. Gulgasht is workable but adds traffic to every visit.

Q: Is Gulgasht Colony good for BZU admissions?
A: Yes. It is on the Metrobus corridor to Bahauddin Zakariya University and has plenty of places to eat. Rooms go quickly in admission weeks.

Q: What is the best time of year to visit Multan?
A: November to February. Days are mild, though fog can delay early flights and motorway travel in December and January. Come in July only for the mangoes.

Q: How far is Multan airport from the guest houses?
A: About 4 km from the city. The Cantonment is around five minutes away and Bosan Road is about 20 to 30 minutes, depending on traffic.
`,
  },

  Faisalabad: {
    html: `
<h2>Faisalabad for people who came to buy cloth, and everyone else</h2>
<p>Most guests in Faisalabad are not tourists. They are buyers, suppliers, people visiting a mill, students at the Agriculture University and families in town for a wedding. This page is written for them.</p>

<h3>If you are here for fabric</h3>
<p>Mills are not in one place. Many are strung along Sargodha Road and Jaranwala Road and out towards Khurrianwala, and the newer industrial estates are by the motorway at Sahianwala. Ask your supplier for the road before you pick a room, because crossing the city between two of them at five in the evening is an hour gone. If you have several to visit, stay in the middle and hire a car with a driver for the day. The wholesale cloth markets are near the Clock Tower. They open late in the morning, slow down for Friday prayers, and are shut or half asleep on the weekly holiday.</p>

<h3>The Clock Tower and its eight bazaars</h3>
<p>The British planned Lyallpur, as it was then, so that eight bazaars lead off one tower like the lines on a Union Jack: Rail, Katchery, Chiniot, Aminpur, Bhawana, Jhang, Montgomery and Karkhana. A round lane, Gol Bazaar, joins them, so you can always circle back when lost. Rail Bazaar is for clothes and jewellery, Katchery for mobile phones, Karkhana for grain, ghee and dry goods. Leave the car outside, because none of them was built for one.</p>

<h3>Where the guest houses are</h3>
<ul>
<li><strong>[[peoples-colony-no-1|People's Colony]] and [[d-ground|D Ground]]:</strong> the default, and a good one. D Ground is the food and shopping square of the city, at its best after nine at night. Try the samosas, then argue about dahi bhallay. Satiana Road and Jaranwala Road both start close by.</li>
<li><strong>Gulistan Colony:</strong> several places stand directly opposite Aziz Fatima Hospital. That is ideal for a patient's family. For anyone else it is simply a decent, cheaper area.</li>
<li><strong>[[canal-road|Canal Road]]:</strong> the quickest way to move around the edge of the city, with newer hotels, large marriage halls and easy access to the motorway side.</li>
<li><strong>[[madina-town|Madina Town]] and Susan Road:</strong> residential, central, with plenty of restaurants. Useful for the universities.</li>
</ul>

<h3>For the hospitals and the airport</h3>
<p>Allied Hospital is on Jail Road beside the medical university. The airport is about 10 km south-west on Jhang Road, small and quick to get through, with flights to the Gulf, Saudi Arabia and Karachi. Lahore and Islamabad travellers come by motorway. Fog shuts parts of it on winter nights, so do not leave a morning meeting to a dawn drive in January.</p>

<p>One habit worth copying from the regulars: ask for the weekly rate. Many of these houses live on buyers who stay five or six nights, and they will quote it only if you bring it up.</p>
`,
    faq: `
Q: Which area of Faisalabad is best for business visitors?
A: People's Colony near D Ground. It is central, has the most places to eat, and reaches Jaranwala Road and Satiana Road easily. If all your meetings are on Sargodha Road or Sheikhupura Road, look on that side instead.

Q: Are there guest houses near Aziz Fatima Hospital?
A: Yes, in Gulistan Colony, some of them directly across the road from it.

Q: How far is the airport?
A: About 10 km from the centre on Jhang Road, usually 25 to 35 minutes from D Ground.

Q: What is Faisalabad known for apart from textiles?
A: The Clock Tower with its eight bazaars, the University of Agriculture, and its food, above all samosas, dahi bhallay and late-night D Ground.
`,
  },
};
