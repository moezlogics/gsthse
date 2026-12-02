/*
 * Data the setup jobs put in place once (see setup.service.ts). Editable
 * afterwards from the dashboard — these are only the starting values.
 */

/** Benefits per plan, matched by name. Prices and limits are not touched. */
export const PLAN_BENEFITS: Record<string, { perks: Record<string, unknown>; features: string[]; description?: string }> = {
  free: {
    perks: { verifiedBadge: false, teamMembers: 0, socialLinks: false, brandedProfile: false, autoPublish: false, spotlight: false, highlight: false },
    description: 'List your guest house today — no card needed. Your listing stays live for a month; renew it for free.',
    features: [
      '1 guest house listed at a time',
      'Photos and a walkthrough video',
      'A map pin so guests find you',
      'Shown on your city and area pages',
      'Call and WhatsApp buttons straight to you',
      'Views and enquiry stats',
      'No commission on bookings',
    ],
  },
  starter: {
    perks: { verifiedBadge: false, teamMembers: 0, socialLinks: true, brandedProfile: false, autoPublish: false, spotlight: false, highlight: false },
    description: 'For an owner with one or two guest houses.',
    features: [
      '5 live listings',
      '1 featured listing — pinned above the rest, with a Featured tag',
      'Photos and a walkthrough video on every listing',
      'Views and enquiry stats',
      'No commission on bookings',
      'Valid 1 month',
    ],
  },
  dealer: {
    perks: { verifiedBadge: false, teamMembers: 0, socialLinks: true, brandedProfile: true, autoPublish: false, spotlight: false, highlight: true },
    description: 'For owners running several guest houses.',
    features: [
      '15 live listings',
      '3 featured listings — pinned above the rest, with a Featured tag',
      'Photos and a walkthrough video on every listing',
      'Views and enquiry stats per listing',
      'No commission on bookings',
      'Valid 1 month',
    ],
  },
  agency: {
    perks: { verifiedBadge: true, teamMembers: 3, socialLinks: true, brandedProfile: true, autoPublish: true, spotlight: true, highlight: false },
    description: 'For guest house groups with staff.',
    features: [
      '40 live listings',
      '10 featured listings — pinned above the rest, with a Featured tag',
      'Verified badge on every listing and every card',
      'Listings go live instantly — no waiting for review',
      'Up to 3 staff accounts',
      'Views and enquiry stats per listing',
      'Valid 1 month',
    ],
  },
  'agency plus': {
    perks: { verifiedBadge: true, teamMembers: 10, socialLinks: true, brandedProfile: true, autoPublish: true, spotlight: true, highlight: false },
    description: 'For large guest house chains.',
    features: [
      '100 live listings, shared by your team',
      '25 featured listings — pinned above the rest, with a Featured tag',
      'Up to 10 staff accounts — each manages their own listings, you see all of them',
      'Verified badge on every listing',
      'Listings go live instantly — no waiting for review',
      'Views and enquiry stats per listing and per staff member',
      'Valid 1 month',
    ],
  },
};

const p = (text: string) => `<p>${text}</p>`;

export const STATIC_PAGES: { slug: string; title: string; metaTitle: string; metaDescription: string; content: string }[] = [
  {
    slug: 'about',
    title: 'About GuestHouse.com.pk',
    metaTitle: "About Us – Pakistan's Guest House Directory",
    metaDescription:
      "Who we are: Pakistan's guest house directory, where travellers compare guest houses by city and area and book directly with the owner — no booking fee.",
    content: [
      p('GuestHouse.com.pk is Pakistan’s guest house directory — guest houses and nothing else. Owners list their guest houses with photos, rooms, nightly prices and amenities, and travellers contact them directly by phone or WhatsApp, without signing up and without a booking fee.'),
      '<h2>What you will find here</h2>',
      p('Guest houses in Lahore, Islamabad, Karachi, Rawalpindi, Murree, Peshawar, Multan and other cities, searchable by city, area, nightly budget and amenities — family friendly, parking, WiFi, breakfast, power backup and more.'),
      '<h2>How listings work</h2>',
      '<ul><li>Every guest house is checked — by our system and by our team — and anything that looks suspicious waits for review.</li><li>Each listing shows its nightly price, rooms, check-in times, amenities and map pin.</li><li>A guest house that is temporarily closed is marked so, and its contact details are hidden.</li><li>Anything that looks wrong can be reported from the listing page, and we look at every report.</li></ul>',
      p('We are a directory, not a party to your booking. Confirm the room, dates and price with the guest house before you travel, and avoid large advances to accounts you cannot verify.'),
      '<h2>For guest house owners</h2>',
      p('Create an account and list your guest house; the first listing is free and we take no commission on your bookings. Owners with more than one guest house can choose a <a href="/packages">package</a> for more listings, featured placement and a verified badge.'),
    ].join('\n'),
  },
  {
    slug: 'contact',
    title: 'Contact us',
    metaTitle: 'Contact Us – Phone, WhatsApp & Email',
    metaDescription: 'Get in touch with GuestHouse.com.pk by phone, WhatsApp or email — for listing your guest house, plans for owners, advertising or to report a problem.',
    content: [
      p('We are happy to help — with listing your guest house, choosing a plan, a problem with a listing, or advertising on the site.'),
      '<h2>The quickest way</h2>',
      p('Message us on WhatsApp or call during office hours; our details are on this page. For anything to do with a particular guest house, please include its link.'),
      '<h2>Reporting a listing</h2>',
      p('If a listing looks wrong — closed, a wrong price or a suspected scam — use the <strong>Report this listing</strong> button on its page. Every report is reviewed.'),
    ].join('\n'),
  },
  {
    slug: 'privacy-policy',
    title: 'Privacy Policy',
    metaTitle: 'Privacy Policy',
    metaDescription: 'How GuestHouse.com.pk collects, uses and protects your information when you browse guest houses, create an account or list a guest house.',
    content: [
      p('This policy explains what information GuestHouse.com.pk collects, how it is used and the choices you have. By using the site you agree to it.'),
      '<h2>Information we collect</h2>',
      '<ul><li><strong>Account details</strong> — your name, email, phone and WhatsApp number, and anything you add to your profile.</li><li><strong>Listings</strong> — the details, photos, videos and location of guest houses you list. These are public.</li><li><strong>Usage</strong> — pages viewed, searches and clicks on call or WhatsApp buttons, used to show you and owners how listings perform.</li><li><strong>Cookies</strong> — to keep you signed in and to measure traffic (Google Analytics).</li></ul>',
      '<h2>How we use it</h2>',
      '<ul><li>To run your account and publish your listings.</li><li>To let guests contact you — your phone and WhatsApp number appear on your listings.</li><li>To review listings, prevent fraud and answer reports.</li><li>To improve the site.</li></ul>',
      p('We do not sell your personal information.'),
      '<h2>Sharing</h2>',
      p('Information you publish (listings and profile) is visible to everyone. We share other information only with service providers that help us run the site (hosting, analytics, email), or when required by law.'),
      '<h2>Your choices</h2>',
      p('You can edit your profile and listings at any time from your dashboard, mark a guest house closed or delete it, and ask us to close your account by contacting us.'),
      '<h2>Contact</h2>',
      p('Questions about this policy: see our <a href="/contact">contact page</a>.'),
    ].join('\n'),
  },
  {
    slug: 'terms',
    title: 'Terms of Service',
    metaTitle: 'Terms of Service',
    metaDescription: 'The terms for using GuestHouse.com.pk — listing a guest house, plans for owners, and finding or booking a stay through the site.',
    content: [
      p('These terms apply to everyone who uses GuestHouse.com.pk. By using the site you agree to them.'),
      '<h2>The service</h2>',
      p('GuestHouse.com.pk is a directory of guest houses. We are not a party to any booking between a guest and a guest house, and we do not guarantee any listing. Confirm the room, dates and price with the guest house before you travel.'),
      '<h2>Listing a guest house</h2>',
      '<ul><li>Only guest houses may be listed. You must own or manage the guest house, or be authorised to list it.</li><li>Listings must be accurate — real photos, nightly price, rooms, amenities and location — and kept up to date. Mark a guest house closed when it is not taking guests.</li><li>No duplicate, misleading or offensive listings, and no contact details inside descriptions or photos.</li><li>We may edit, hold or remove any listing, and suspend accounts that break these rules.</li></ul>',
      '<h2>Plans for owners</h2>',
      p("Plans are paid in advance for the period shown and start once payment is verified. Limits and benefits are as described on the <a href=\"/packages\">plans page</a> at the time of purchase. Fees are not refundable once a plan is active, unless the law requires otherwise. An owner is responsible for the accounts of their staff."),
      '<h2>Content</h2>',
      p('You keep ownership of what you post, and allow us to show it on the site and in our marketing. Do not upload material you do not have the right to use.'),
      '<h2>Liability</h2>',
      p('The site is provided as it is. To the extent the law allows, GuestHouse.com.pk is not liable for losses arising from listings, from dealings between users, or from the site being unavailable.'),
      '<h2>Changes</h2>',
      p('We may update these terms; the version on this page applies. Questions: see our <a href="/contact">contact page</a>.'),
    ].join('\n'),
  },
];
