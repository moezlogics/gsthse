/*
 * Data the setup jobs put in place once (see setup.service.ts). Editable
 * afterwards from the dashboard — these are only the starting values.
 */

/** Benefits per plan, matched by name. Prices and limits are not touched. */
export const PLAN_BENEFITS: Record<string, { perks: Record<string, unknown>; features: string[]; description?: string }> = {
  free: {
    perks: { verifiedBadge: false, teamMembers: 0, socialLinks: false, brandedProfile: false, autoPublish: false, spotlight: false, highlight: false },
    description: 'List your guest house today — no card needed. It stays live for a month; renew it for free.',
    features: [
      '1 guest house listed',
      'Up to 8 photos and a walkthrough video',
      'A map pin so guests find you',
      'Shown on your city and area pages',
      'Call and WhatsApp buttons straight to you',
      'No commission on bookings',
    ],
  },
  starter: {
    perks: { verifiedBadge: false, teamMembers: 0, socialLinks: true, brandedProfile: false, autoPublish: false, spotlight: false, highlight: false },
    description: 'For an owner with one or two guest houses.',
    features: [
      '3 guest houses listed',
      '1 featured listing — shown above the rest, with a Featured tag',
      'Up to 15 photos per guest house',
      'Views and enquiry stats',
      'No commission on bookings',
    ],
  },
  business: {
    perks: { verifiedBadge: false, teamMembers: 0, socialLinks: true, brandedProfile: true, autoPublish: false, spotlight: false, highlight: true },
    description: 'For owners running several guest houses.',
    features: [
      '10 guest houses listed',
      '3 featured listings',
      'Up to 20 photos per guest house',
      'Views and enquiry stats per listing',
      'No commission on bookings',
    ],
  },
  group: {
    perks: { verifiedBadge: true, teamMembers: 3, socialLinks: true, brandedProfile: true, autoPublish: true, spotlight: true, highlight: false },
    description: 'For guest house groups with staff.',
    features: [
      '25 guest houses listed',
      '8 featured listings',
      'Verified badge on every listing',
      'Listings go live instantly — no waiting for review',
      'Up to 3 staff accounts',
      'Up to 25 photos per guest house',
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
    metaTitle: "About Us – Pakistan's Guest House Directory",
    metaDescription: 'GuestHouse.com.pk lists guest houses across Pakistan with nightly rates, photos and amenities, so travellers can book directly with the owner — no booking fee.',
    content: [
      p('GuestHouse.com.pk is a directory of guest houses in Pakistan — and nothing else. Owners list their guest houses with real photos, nightly prices, rooms, amenities and a map pin; travellers compare them by city and area and contact the guest house directly by phone or WhatsApp.'),
      h2('Why we built it'),
      p('Guest houses are how most of Pakistan travels: families visiting relatives, patients and their attendants near a hospital, students sitting an exam in another city, business visitors, and tourists heading north to Murree, Swat, Naran or Hunza. Yet finding one usually meant asking around or calling numbers from old posters. We wanted one place where every guest house shows its price and photos up front.'),
      h2('How it works'),
      ul([
        '<strong>For guests:</strong> search by city, area, budget and amenities such as family friendly, parking, WiFi, breakfast or power backup. Call or WhatsApp the guest house from its page. You pay the guest house directly — we charge guests nothing.',
        '<strong>For owners:</strong> create an account and list your guest house free. Guests contact you directly and we take no commission on your bookings. Owners with several guest houses can choose a <a href="/packages">plan</a> for more listings and featured placement.',
        '<strong>Checks:</strong> new listings are reviewed before they go live, and any listing can be reported from its page.',
      ]),
      h2('What we are not'),
      p('We are not a hotel chain or a travel agent, and we do not take payments for stays. The agreement for a stay is between you and the guest house — read our <a href="/safety-tips">safety tips</a> before you pay any advance.'),
      h2('Get in touch'),
      p('Questions, suggestions or a problem with a listing? See our <a href="/contact">contact page</a>.'),
    ].join('\n'),
  },
  {
    slug: 'contact',
    title: 'Contact us',
    metaTitle: 'Contact Us – Phone, WhatsApp & Email',
    metaDescription: 'Contact GuestHouse.com.pk by phone, WhatsApp or email for help listing your guest house, plans for owners, advertising or reporting a listing.',
    content: [
      p('We are happy to help — whether you want to list your guest house, choose a plan, fix a problem with a listing or advertise on the site.'),
      h2('Guests: booking a stay'),
      p('We do not take bookings ourselves. To check availability or prices, call or WhatsApp the guest house from its own page — every listing has the buttons.'),
      h2('Guest house owners'),
      ul([
        'Listing your guest house: <a href="/dashboard/property/add-property">add it here</a> — it takes a few minutes.',
        'Plans and payments: see <a href="/packages">plans for owners</a>, or message us on WhatsApp.',
        'Changes to a live listing: edit it from your dashboard at any time.',
      ]),
      h2('Reporting a listing'),
      p('If a listing looks wrong — closed, a wrong price, fake photos or a suspected scam — use the <strong>Report this listing</strong> button on its page. Every report is reviewed.'),
      h2('Office hours'),
      p('Messages on WhatsApp and email are answered every day; calls during office hours. Our phone, WhatsApp and email are on this page.'),
    ].join('\n'),
  },
  {
    slug: 'privacy-policy',
    title: 'Privacy Policy',
    metaTitle: 'Privacy Policy',
    metaDescription: 'How GuestHouse.com.pk collects, uses and protects your information when you browse guest houses, create an account or list a guest house.',
    content: [
      p('This policy explains what information GuestHouse.com.pk collects, why, and the choices you have. By using the site you agree to it.'),
      h2('Information we collect'),
      ul([
        '<strong>Account details</strong> — your name, email, phone and WhatsApp number, and anything you add to your profile.',
        '<strong>Listings</strong> — the details, photos, videos and location of guest houses you list. These are public.',
        '<strong>Usage</strong> — pages viewed, searches, and taps on call or WhatsApp buttons, used to show owners how their listings perform and to improve the site.',
        '<strong>Device information</strong> — browser type, device and approximate location from your IP address, used for security and statistics.',
        '<strong>Cookies</strong> — to keep you signed in and to measure traffic. See our <a href="/cookie-policy">cookie policy</a>.',
      ]),
      h2('How we use it'),
      ul([
        'To run your account and publish your listings.',
        'To let guests contact you — your phone and WhatsApp number appear on your listings.',
        'To review listings, prevent fraud and answer reports.',
        'To send you notices about your account and listings (and, if you allow it, browser notifications).',
        'To understand how the site is used and make it better.',
      ]),
      p('We do not sell your personal information.'),
      h2('Sharing'),
      p('Information you publish (listings and your public name) is visible to everyone. Other information is shared only with service providers that help us run the site — hosting, analytics, email and messaging — under their own privacy terms, or when the law requires it.'),
      h2('How long we keep it'),
      p('Account information is kept while your account is open. Listings you delete are removed from the site; backups are overwritten over time. Usage statistics are kept in summary form.'),
      h2('Your choices'),
      ul([
        'Edit your profile and listings at any time from your dashboard.',
        'Mark a guest house closed, or delete it.',
        'Turn browser notifications off in your browser settings.',
        'Ask us to close your account and delete your information by contacting us.',
      ]),
      h2('Security'),
      p('Passwords are stored encrypted and the site is served over HTTPS. No system is completely secure, so please use a strong password and never share it.'),
      h2('Changes and contact'),
      p('We may update this policy; the version on this page applies. Questions: see our <a href="/contact">contact page</a>.'),
    ].join('\n'),
  },
  {
    slug: 'terms',
    title: 'Terms of Service',
    metaTitle: 'Terms of Service',
    metaDescription: 'The terms for using GuestHouse.com.pk — finding and contacting guest houses, listing a guest house, plans for owners and acceptable use.',
    content: [
      p('These terms apply to everyone who uses GuestHouse.com.pk. By using the site you agree to them.'),
      h2('1. The service'),
      p('GuestHouse.com.pk is a directory of guest houses in Pakistan. We publish listings provided by guest house owners and managers. We are not a party to any stay, booking or payment between a guest and a guest house, and we do not guarantee the accuracy of any listing.'),
      h2('2. Guests'),
      ul([
        'Confirm the room, dates, price and house rules directly with the guest house before you travel.',
        'Any advance, payment, cancellation or refund is agreed between you and the guest house.',
        'Carry valid ID (CNIC or passport); guest houses may ask for it at check-in, as the law requires.',
      ]),
      h2('3. Listing a guest house'),
      ul([
        'Only guest houses may be listed, by their owner or someone authorised to manage them.',
        'Listings must be accurate and current — real photos, nightly price, rooms, amenities and location. Mark a guest house closed when it is not taking guests.',
        'No misleading, duplicate or offensive listings, and no phone numbers or links inside descriptions or photos.',
        'Owners are responsible for running their guest house lawfully, including any registration, guest records and police reporting the local authorities require.',
        'See our <a href="/listing-policy">listing policy</a> for the full rules. We may edit, hold or remove listings and suspend accounts that break them.',
      ]),
      h2('4. Plans and payments'),
      p('Paid plans for owners are paid in advance for the period shown and start once payment is verified. See the <a href="/refund-policy">refund policy</a>.'),
      h2('5. Acceptable use'),
      p('Do not scrape the site, send spam through it, attempt to access other accounts, or use it for anything unlawful.'),
      h2('6. Content'),
      p('You keep ownership of what you post and allow us to show it on the site and in our promotion of it. Only upload photos and text you have the right to use.'),
      h2('7. Liability'),
      p('The site is provided "as is". To the extent the law allows, GuestHouse.com.pk is not liable for any loss arising from a listing, a stay, dealings between users, or the site being unavailable. See our <a href="/disclaimer">disclaimer</a>.'),
      h2('8. Changes'),
      p('We may update these terms; the version on this page applies. Questions: see our <a href="/contact">contact page</a>.'),
    ].join('\n'),
  },
  {
    slug: 'cookie-policy',
    title: 'Cookie Policy',
    metaTitle: 'Cookie Policy',
    metaDescription: 'Which cookies GuestHouse.com.pk uses — to keep you signed in, remember your choices and measure traffic — and how to control them.',
    content: [
      p('Cookies are small files a website stores in your browser. This page explains the ones GuestHouse.com.pk uses.'),
      h2('Cookies we use'),
      ul([
        '<strong>Essential</strong> — keep you signed in and protect your account. The site does not work properly without them.',
        '<strong>Preferences</strong> — remember choices such as your last search or a dismissed notice, stored in your browser.',
        '<strong>Analytics</strong> — Google Analytics, when enabled, counts visits and shows which pages are used, so we can improve them. It does not tell us who you are.',
        '<strong>Advertising</strong> — if ads are shown, the ad provider (such as Google AdSense) may use cookies to choose relevant ads.',
      ]),
      h2('Controlling cookies'),
      p('You can block or delete cookies in your browser settings. Blocking essential cookies will sign you out and may stop parts of the site from working.'),
      p('Questions: see our <a href="/contact">contact page</a> or the <a href="/privacy-policy">privacy policy</a>.'),
    ].join('\n'),
  },
  {
    slug: 'disclaimer',
    title: 'Disclaimer',
    metaTitle: 'Disclaimer',
    metaDescription: 'GuestHouse.com.pk publishes listings provided by guest house owners. Read what we do and do not guarantee before you book a stay.',
    content: [
      p('GuestHouse.com.pk publishes guest house listings provided by their owners and managers.'),
      ul([
        'Prices shown are starting prices per night set by the owner. The final price depends on the room, dates, number of guests and season — confirm it with the guest house.',
        'Photos, amenities, descriptions and locations are provided by the owner. We review new listings but cannot inspect every property.',
        'Availability is not shown in real time. A guest house may be full or closed even when its listing is live.',
        'We do not take bookings or payments for stays and are not responsible for any agreement between a guest and a guest house.',
        'Travel information in our guides is general and may change — check current conditions, especially for roads in the northern areas.',
      ]),
      p('If anything on a listing is wrong, please use <strong>Report this listing</strong> on its page so we can check it.'),
    ].join('\n'),
  },
  {
    slug: 'listing-policy',
    title: 'Listing Policy',
    metaTitle: 'Listing Policy – Rules for Guest House Owners',
    metaDescription: 'What can be listed on GuestHouse.com.pk and how: real photos, honest prices, accurate location, no contact details in text, and how listings are reviewed.',
    content: [
      p('These rules keep GuestHouse.com.pk useful for guests and fair for owners.'),
      h2('What can be listed'),
      ul([
        'Guest houses that rent rooms by the night (or week) to travellers — including family guest houses, rest houses and small lodges.',
        'Listed by the owner, the manager, or someone the owner has authorised.',
        'Not allowed: houses or flats for monthly rent or sale, hostels for long-term students, plots, or anything other than a guest house.',
      ]),
      h2('What a listing must have'),
      ul([
        'Real photos of the guest house itself — no stock photos, watermarks of other sites, or photos of another property.',
        'The honest starting price per night.',
        'The correct city, area and address, and a map pin where possible.',
        'The rooms, amenities, check-in and check-out times as they really are.',
      ]),
      h2('Not allowed'),
      ul([
        'Phone numbers, WhatsApp numbers, emails or links inside the title, description or photos — use the contact fields.',
        'Bait prices far below what you actually charge.',
        'The same guest house listed more than once.',
        'Anything illegal, adult or offensive, or any service other than a lawful stay.',
      ]),
      h2('Review and removal'),
      p('New listings are checked before they go live; most are published the same day. Listings that break these rules may be edited, held or removed, and repeated breaches lead to account suspension. Guests can report any listing from its page.'),
    ].join('\n'),
  },
  {
    slug: 'refund-policy',
    title: 'Refund Policy',
    metaTitle: 'Refund Policy – Plans for Owners',
    metaDescription: 'Refunds for paid plans on GuestHouse.com.pk, and why stays are paid and refunded directly between guests and guest houses.',
    content: [
      h2('Paid plans for guest house owners'),
      ul([
        'Plans are paid in advance and start as soon as your payment is verified.',
        'If your payment was received but the plan was not activated, we activate it or refund it in full.',
        'If you paid twice by mistake, the extra payment is refunded.',
        'Once a plan is active and in use, its fee is not refundable for the remaining days, unless the law requires otherwise.',
        'Refunds are sent to the account the payment came from, usually within 7 working days.',
      ]),
      h2('Stays at guest houses'),
      p('GuestHouse.com.pk does not take payments for stays. Advances, cancellations and refunds for a stay are agreed directly between the guest and the guest house — ask about their cancellation terms before you pay.'),
      p('To request a refund for a plan, <a href="/contact">contact us</a> with your account email and payment screenshot.'),
    ].join('\n'),
  },
  {
    slug: 'safety-tips',
    title: 'Booking a Guest House Safely',
    metaTitle: 'How to Book a Guest House Safely in Pakistan',
    metaDescription: 'Practical tips for booking a guest house in Pakistan: confirming the room and price, paying advances, ID at check-in, family and couple stays, and spotting scams.',
    excerpt: 'Practical tips for confirming, paying for and checking in to a guest house in Pakistan.',
    content: [
      p('Most stays go smoothly. These habits make sure yours does.'),
      h2('Before you book'),
      ul([
        'Call or WhatsApp the guest house and confirm the dates, the room type, the number of guests and the total price — including breakfast, parking or extra-bed charges.',
        'Ask for recent photos of the actual room on WhatsApp if the listing has only a few.',
        'Check the location on the map: distance to where you need to be, and road access for your car.',
        'In the northern areas and hill stations, ask about heating, hot water and road conditions in winter.',
      ]),
      h2('Advances and payments'),
      ul([
        'Many guest houses ask for a small advance in peak season. Pay it only after you have spoken to the guest house and are sure it is real.',
        'Pay to an account in the guest house\'s or owner\'s name, and keep the screenshot.',
        'Be wary of anyone who insists on the full amount in advance, offers a price far below others nearby, or refuses to talk on the phone.',
      ]),
      h2('At check-in'),
      ul([
        'Carry your original CNIC (or passport for foreign guests). Guest houses must record guests\' details, and police may check registers.',
        'Married couples are often asked for a Nikahnama or a CNIC showing the spouse\'s name — check the guest house\'s policy before you travel.',
        'Look at the room before you pay the balance.',
      ]),
      h2('If something goes wrong'),
      p('Use <strong>Report this listing</strong> on the guest house\'s page, or <a href="/contact">contact us</a>. Reports help other travellers.'),
    ].join('\n'),
  },
];
