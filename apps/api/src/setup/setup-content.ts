/*
 * Data the setup jobs put in place once (see setup.service.ts). Editable
 * afterwards from the dashboard — these are only the starting values.
 */

/** Benefits per plan, matched by name. Prices and limits are not touched. */
export const PLAN_BENEFITS: Record<string, { perks: Record<string, unknown>; features: string[]; description?: string }> = {
  free: {
    perks: { verifiedBadge: false, teamMembers: 0, socialLinks: false, brandedProfile: false, autoPublish: false, spotlight: false, highlight: false, commissionPercent: 10, instantBook: false },
    description: 'List one guest house free and take bookings online. You pay a small commission only on stays that happen.',
    features: [
      '1 guest house',
      'Online booking requests — confirm or decline in one tap',
      'Availability calendar, and sync with Airbnb / Booking.com',
      'Advance payments straight to your own account',
      'Up to 8 photos and a walkthrough video',
      '10% commission on completed online stays only',
    ],
  },
  starter: {
    perks: { verifiedBadge: false, teamMembers: 0, socialLinks: true, brandedProfile: false, autoPublish: false, spotlight: false, highlight: false, commissionPercent: 5, instantBook: true },
    description: 'For an owner with one to three guest houses.',
    features: [
      '3 guest houses',
      'Instant booking — guests are confirmed without waiting',
      'Only 5% commission on completed online stays',
      '1 featured listing above the rest, with a Featured tag',
      'Up to 15 photos per guest house',
      'Calendar sync, advance payments and booking stats',
    ],
  },
  business: {
    perks: { verifiedBadge: false, teamMembers: 0, socialLinks: true, brandedProfile: true, autoPublish: false, spotlight: false, highlight: true, commissionPercent: 0, instantBook: true },
    description: 'For owners running several guest houses — no commission at all.',
    features: [
      '10 guest houses',
      '0% commission — every rupee of every booking is yours',
      'Instant booking',
      '3 featured listings',
      'Up to 20 photos per guest house',
      'Calendar sync, advance payments and stats per guest house',
    ],
  },
  group: {
    perks: { verifiedBadge: true, teamMembers: 3, socialLinks: true, brandedProfile: true, autoPublish: true, spotlight: true, highlight: false, commissionPercent: 0, instantBook: true },
    description: 'For guest house groups with staff.',
    features: [
      '25 guest houses',
      '0% commission and instant booking',
      'Verified badge on every listing',
      'Listings go live instantly — no waiting for review',
      'Up to 3 staff accounts to manage bookings',
      '8 featured listings, up to 25 photos each',
    ],
  },
};

const p = (text: string) => `<p>${text}</p>`;
const ul = (items: string[]) => `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>`;
const h2 = (t: string) => `<h2>${t}</h2>`;

/**
 * The site's own pages. Created on first start (and kept up to date while
 * nobody has edited them — see setup.service.ts, static-pages-v2), then
 * editable in Dashboard → Static Pages. Meta titles never carry the site name.
 */
export const STATIC_PAGES: { slug: string; title: string; metaTitle: string; metaDescription: string; excerpt?: string; content: string }[] = [
  {
    slug: 'about',
    title: 'About GuestHouse.com.pk',
    metaTitle: 'About Us – Book Guest Houses Across Pakistan Online',
    metaDescription: 'GuestHouse.com.pk lets you see free dates and nightly prices of guest houses across Pakistan and book online; the owner confirms and you pay them directly.',
    content: [
      p('GuestHouse.com.pk is a booking site for guest houses in Pakistan — and nothing else. Every guest house shows its real photos, nightly price, rooms, amenities, house rules and a calendar of the nights that are still free. You choose your dates, send a booking, and the owner confirms it.'),
      h2('Why guest houses'),
      p('Most of Pakistan travels this way: families visiting relatives, patients and attendants near a hospital, students in another city for an exam, business visitors on a budget, and tourists heading to Murree, Swat, Naran or Hunza. Until now, booking one meant calling numbers from posters and hoping the room was free. We built one place where availability and price are clear before anyone picks up the phone.'),
      h2('How a booking works'),
      ul([
        '<strong>Pick your dates:</strong> the calendar on each guest house shows which nights are free and what each one costs, including weekend prices and any cleaning fee.',
        '<strong>Send the booking:</strong> sign in, add your name and mobile number. Some guest houses confirm instantly; the rest reply within a few hours.',
        '<strong>Get the details:</strong> once confirmed, your booking page shows the owner’s phone, WhatsApp and address.',
        '<strong>Pay the owner:</strong> at the guest house, or as an advance to the owner’s own bank, JazzCash or Easypaisa account if they ask for one. Guests pay us nothing.',
      ]),
      h2('For owners'),
      p('Listing is free. Owners get a booking calendar that blocks a night the moment it is booked — so a guest house is never booked twice — and it can sync with Airbnb and Booking.com. Requests arrive as notifications with Confirm and Decline buttons that work without signing in. On the Free plan a small commission is charged only on stays that actually happen; paid <a href="/packages">plans</a> lower it to 5% or remove it.'),
      p('Questions or ideas? <a href="/contact">Write to us</a> — every message is read by a person.'),
    ].join(''),
  },
  {
    slug: 'contact',
    title: 'Contact us',
    metaTitle: 'Contact Us – Booking Help and Owner Support',
    metaDescription: 'Contact GuestHouse.com.pk for help with a booking, listing your guest house, calendar sync, plans and invoices, or to report a problem with a stay.',
    content: [
      p('We answer WhatsApp and email every day, and calls during office hours. If your question is about a booking, send its reference (it starts with GH-).'),
      h2('Guests'),
      ul([
        'Your bookings are in <a href="/trips">My trips</a>. Each one has its own page with its status, the owner’s number once confirmed, and the advance details if one is due.',
        'To change dates after the owner confirmed, call or WhatsApp the owner from your booking page.',
        'If a confirmed guest house turned you away, or the place was very different from its photos, tell us within 7 days with the reference and pictures.',
      ]),
      h2('Owners'),
      ul([
        'Help with listing a guest house, photos, prices, the calendar or connecting Airbnb and Booking.com calendars.',
        'Plans, commission invoices and boosts — include your registered mobile number.',
      ]),
      h2('Partners'),
      p('Hospitals, universities, travel companies and event organisers who need rooms for visitors can email us to arrange it.'),
    ].join(''),
  },
  {
    slug: 'privacy-policy',
    title: 'Privacy Policy',
    metaTitle: 'Privacy Policy – Guest and Owner Information',
    metaDescription: 'What GuestHouse.com.pk collects when you book a stay or list a guest house, who can see it — only the owner you book with — and how to have it removed.',
    content: [
      p('This policy explains what information GuestHouse.com.pk collects, why, and what you can ask us to do with it.'),
      h2('What we collect'),
      ul([
        '<strong>Your account:</strong> name, email, mobile number, and your Google name and picture if you sign in with Google.',
        '<strong>Your bookings:</strong> the guest house, dates, number of guests, arrival time, requests and — for foreign guests — nationality, which guest houses must record.',
        '<strong>Payment proofs:</strong> the screenshot you upload when you send an advance to an owner, or when an owner pays an invoice. We never ask for card details.',
        '<strong>Listings:</strong> the details, photos, prices, calendar and payout accounts an owner adds, and any calendar links they connect.',
        '<strong>Usage:</strong> pages viewed, searches and dates checked, the device and browser.',
      ]),
      h2('Who sees what'),
      p('The owner of the guest house you book sees your name, mobile number, email and booking details, so they can confirm and receive you. You see the owner’s number and address once they confirm. Nobody else sees either. We do not sell personal data or share it with advertisers.'),
      p('Companies that host the site and send notifications process data only for us. We share information with the authorities only when Pakistani law requires it.'),
      h2('How long we keep it'),
      p('Bookings and invoices are kept as long as tax and accounting rules require; your account until you delete it.'),
      h2('Your choices'),
      ul([
        'Change your name, number and email from your account.',
        'Turn notifications off in your browser or in Dashboard → Notifications.',
        'Ask for a copy of your data, or for your account to be deleted, through the <a href="/contact">contact page</a>. We reply within 30 days.',
      ]),
      p('Cookies are explained in the <a href="/cookie-policy">cookie policy</a>.'),
    ].join(''),
  },
  {
    slug: 'terms',
    title: 'Terms of Service',
    metaTitle: 'Terms of Service – Booking and Listing Guest Houses',
    metaDescription: 'The rules for guests who book and owners who list on GuestHouse.com.pk: requests and confirmations, payment to the owner, cancellations, reviews and commission.',
    content: [
      p('These terms apply to everyone who uses GuestHouse.com.pk. Creating an account or sending a booking means you accept them.'),
      h2('1. Our role'),
      p('GuestHouse.com.pk connects guests with guest house owners and keeps the calendar that stops a night being sold twice. The owner provides the stay, sets the price and rules, and confirms or declines each booking. We are not a party to the stay.'),
      h2('2. Booking'),
      ul([
        'An account is needed to book, so every booking and the owner’s answer stay in one place.',
        'A booking is a request until the owner confirms it, unless the guest house offers instant booking.',
        'Unanswered requests lapse after the owner’s response time, and the nights are released.',
        'Bring an original CNIC (or passport) for every adult. Owners may refuse guests who do not meet the house rules shown on the listing.',
      ]),
      h2('3. Price and payment'),
      ul([
        'The total shown when you book — nights plus any cleaning fee — is what the owner may charge for that stay.',
        'You pay the owner directly. If an advance is asked for, send it only to the account shown on your booking page.',
        'We take no money from guests.',
      ]),
      h2('4. Cancelling and changes'),
      p('You can cancel online while the request is waiting. After the owner confirms, ask the owner to change or cancel; advances are refunded under the owner’s terms (see the <a href="/refund-policy">refund policy</a>).'),
      h2('5. Owners'),
      ul([
        'Listings must be accurate and follow the <a href="/listing-policy">listing policy</a>; the calendar must be kept up to date.',
        'Confirmed bookings must be honoured at the booked price.',
        'Commission applies only to completed online stays at your plan’s rate when the guest booked, and is invoiced monthly. Commission unpaid 15 days after its due date pauses online bookings until it is settled.',
        'Mark guests who do not arrive as no-shows within two days of check-in; a confirmed stay is otherwise treated as completed.',
      ]),
      h2('6. Reviews and conduct'),
      p('Reviews must be honest and free of abuse, personal data and advertising. We may remove content and close accounts that break these terms.'),
      h2('7. Liability and law'),
      p('To the extent the law allows, we are not liable for what happens during a stay or for indirect losses. These terms are governed by the laws of Pakistan and may be updated; the date at the top shows the current version.'),
    ].join(''),
  },
  {
    slug: 'cookie-policy',
    title: 'Cookie Policy',
    metaTitle: 'Cookie Policy – What This Site Stores',
    metaDescription: 'The cookies and browser storage GuestHouse.com.pk uses to keep you signed in, remember saved guest houses and recent dates, and measure visits.',
    content: [
      p('We keep cookies to a minimum. None of them is used to sell your information.'),
      ul([
        '<strong>Sign-in:</strong> keeps you signed in, so your bookings and dashboard open without logging in each time.',
        '<strong>Your choices:</strong> the dates and guests you last searched, saved guest houses and recently viewed ones are kept in your browser.',
        '<strong>Analytics:</strong> Google Analytics counts visits and pages so we can improve the site.',
        '<strong>Notifications:</strong> if you allow them, your browser keeps a subscription so we can tell you when a booking is answered.',
        '<strong>Ads:</strong> some pages show ads; ad partners may use cookies to measure them. They never receive your bookings.',
      ]),
      h2('Clearing them'),
      p('You can delete or block cookies in your browser. Without the sign-in cookie you cannot stay signed in or book.'),
    ].join(''),
  },
  {
    slug: 'disclaimer',
    title: 'Disclaimer',
    metaTitle: 'Disclaimer – Listings, Prices and Availability',
    metaDescription: 'Owners publish their own prices, photos, rules and calendars on GuestHouse.com.pk. What we check, what we cannot promise, and what to confirm before you travel.',
    content: [
      p('Guest house owners publish their own listings and keep their own calendars. We review listings when they go up and act on reports, but we do not inspect every property.'),
      h2('Availability'),
      p('A night shown as free can still be taken on another site in the minutes before a calendar sync, which is why most bookings are confirmed by the owner. If a confirmed booking is not honoured, tell us.'),
      h2('Photos and facilities'),
      p('Photos, amenities and rules come from the owner. Hot water, heating, power backup and parking can depend on the season — confirm what matters to you with the owner once your booking is confirmed.'),
      h2('Travel information'),
      p('City and area guides are general information. Weather and roads in the north change quickly; check official updates before travelling.'),
    ].join(''),
  },
  {
    slug: 'listing-policy',
    title: 'Listing Policy',
    metaTitle: 'Listing Policy – Rules for Guest House Owners',
    metaDescription: 'What a guest house listing must show, how prices and calendars must be kept, what is not allowed, and when a listing is paused or removed.',
    content: [
      p('These rules keep guest houses easy to compare and safe to book.'),
      h2('Who can list'),
      p('The owner or manager of the guest house, or someone they authorise. Owners with several guest houses list each one separately, because each is booked on its own calendar.'),
      h2('Every listing must show'),
      ul([
        'The real name, area and map location of the guest house.',
        'The nightly price (and weekend price or cleaning fee if any), how many guests it sleeps and the number of rooms.',
        'House rules: check-in and check-out times, family or couples policy, ID needed, children, smoking and parking.',
        'Photos of the actual guest house, without other sites’ watermarks.',
      ]),
      h2('Calendar'),
      p('Close nights you cannot sell, add phone bookings in the calendar, and connect your Airbnb or Booking.com calendars, so guests never book a night that is already taken. Repeatedly declining requests for nights shown as free can lower a listing in search.'),
      h2('Not allowed'),
      ul([
        'Phone numbers, emails or links in the title, description or photos — guests get your number with the confirmed booking.',
        'Asking guests to cancel and book with you outside the site.',
        'A higher price at check-in than the booked total, or fake reviews.',
        'Duplicate listings of the same guest house.',
      ]),
      h2('Enforcement'),
      p('Listings that break these rules may be edited, paused or removed, and repeated problems can close the account. Owners are told why and can reply.'),
    ].join(''),
  },
  {
    slug: 'refund-policy',
    title: 'Refund Policy',
    metaTitle: 'Refund Policy – Advances, Plans and Boosts',
    metaDescription: 'How advances paid to guest house owners are refunded, what happens when an owner cancels, and the refund rules for owner plans, commission invoices and boosts.',
    content: [
      h2('Guests'),
      p('Guests never pay GuestHouse.com.pk. When an owner asks for an advance, it goes to the owner’s own account, and the owner refunds it under their terms:'),
      ul([
        'If the owner declines or cancels your booking, the advance must be refunded in full.',
        'If you cancel while the request is still waiting, nothing is due; any advance already sent is returned.',
        'If an owner does not refund an advance they owe, send us the booking reference and the payment screenshot. We follow up and can pause the owner’s bookings.',
      ]),
      h2('Owners'),
      ul([
        'A plan can be cancelled for a full refund before it is activated; after that, fees for the current period are not refunded, and you can change plan from the next one.',
        'Commission is charged only on stays marked completed. Mark a guest who did not arrive as a no-show and no commission is due.',
        'If a fault on our side kept a boost from running, the lost days are added back or refunded.',
        'Duplicate or mistaken payments are refunded once confirmed.',
      ]),
      p('Questions about a payment? <a href="/contact">Contact us</a> with the invoice number or booking reference.'),
    ].join(''),
  },
  {
    slug: 'safety-tips',
    title: 'Booking a Guest House Safely',
    metaTitle: 'How to Book a Guest House Safely in Pakistan',
    metaDescription: 'Simple checks for booking a guest house in Pakistan: book on the site, pay advances only to the account on your booking, carry your CNIC and verify the address.',
    excerpt: 'Practical tips for booking, paying for and checking in to a guest house in Pakistan.',
    content: [
      p('Booking through the site already protects you — the night is held for you, the price is fixed and the owner is on record. These habits cover the rest.'),
      h2('Book on the site'),
      ul([
        'Keep the whole booking on GuestHouse.com.pk. If someone asks you to cancel and pay them directly for a "better price", say no.',
        'Read the house rules: family or couples policy, check-in time, ID needed and whether children are welcome.',
        'Look at the review dates and how many there are, not just the score.',
      ]),
      h2('Paying an advance'),
      ul([
        'Send an advance only to the account printed on your booking page, never to a number given in a call or message.',
        'Upload the payment screenshot on your booking so the owner — and we — can see it.',
        'Be wary of anyone who wants the full amount in advance or a price far below others nearby.',
      ]),
      h2('Arriving'),
      ul([
        'Carry an original CNIC for every adult (passport with visa for foreign guests); married couples may be asked for a nikah nama.',
        'Check the address and map pin on your booking page, and call the owner before a late arrival.',
        'See the room before paying the balance, and ask for a receipt.',
      ]),
      h2('Travelling north'),
      p('Roads to Naran, Kalam, Hunza and Skardu can close after rain or snow. Check the road status the day before and ask the owner about heating and hot water.'),
      p('Something wrong with a stay? <a href="/contact">Tell us</a> with your booking reference.'),
    ].join(''),
  },
];
