'use client'
import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SectionHeading } from '@/components/SectionHeading';

/*
 * Questions guests and guest house owners actually ask. They also go out as FAQPage
 * structured data, so every answer must stay true to what the site does.
 */
const FAQS = [
  {
    question: 'What is GuestHouse.com.pk?',
    answer:
      'GuestHouse.com.pk lists guest houses only — across Lahore, Islamabad, Karachi, Murree, Rawalpindi, Peshawar, Multan and the rest of Pakistan. Every result is a guest house with its nightly price, photos, amenities, location and the owner’s phone and WhatsApp number.',
  },
  {
    question: 'How do I book a guest house?',
    answer:
      'Open the guest house you like and call or WhatsApp the owner from its page to check the dates, the room and the final price. You deal with the guest house directly — there is no middleman.',
  },
  {
    question: 'Do I pay any booking fee?',
    answer:
      'No. Searching and contacting guest houses is free for guests, and you do not need an account. You pay the guest house directly for your stay.',
  },
  {
    question: 'Can families and couples stay?',
    answer:
      'Most guest houses welcome families — use the “Family friendly” filter to see them. Many also accept married couples on showing CNICs or a Nikahnama; filter by “Couples” or ask the owner before you book. Carry your CNIC (or passport) for check-in.',
  },
  {
    question: 'How much does a guest house cost per night?',
    answer:
      'It depends on the city, the area, the room and the season — every guest house shows its own starting price per night, and each city page shows the lowest rate listed there. Hill stations and the northern areas cost more in the summer holidays; ask the owner about weekly rates for longer stays.',
  },
  {
    question: 'Can foreigners stay in a guest house in Pakistan?',
    answer:
      'Yes. Many guest houses welcome foreign guests — look for "Foreigners welcome" in the amenities, and carry your passport and visa for check-in, as guest houses must record guest details.',
  },
  {
    question: 'How do I stay safe when booking?',
    answer:
      'Confirm the room, dates and price on call or WhatsApp before you travel, and avoid paying a large advance to an account you cannot verify — pay on arrival where you can. If a listing looks wrong, use “Report this listing” on its page.',
  },
  {
    question: 'I own a guest house. How do I list it?',
    answer:
      'Create a free account and add your guest house with photos, rooms, nightly price, amenities and location. Guests call or WhatsApp you directly — we take no commission on your bookings. Owners with several guest houses can choose a package for more listings and featured placement.',
  },
];

const FAQSection = () => {
  const [open, setOpen] = useState<number | null>(0);

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: { '@type': 'Answer', text: faq.answer },
    })),
  };

  return (
    <section className="py-5 sm:py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      <div className="container mx-auto grid gap-6 px-4 lg:grid-cols-[320px_1fr] lg:gap-12">
        <SectionHeading
          title="Frequently asked questions"
          description="Booking a guest house, or listing yours, in Pakistan."
          className="mb-0 items-start"
        />

        <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
          {FAQS.map((faq, index) => {
            const isOpen = open === index;
            return (
              <div key={faq.question}>
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? null : index)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left hover:bg-slate-50 sm:px-5"
                >
                  <span className="text-[15px] font-semibold text-slate-900">
                    {faq.question}
                  </span>
                  <ChevronDown
                    className={cn(
                      'h-4 w-4 shrink-0 text-slate-400 transition-transform',
                      isOpen && 'rotate-180',
                    )}
                  />
                </button>
                {/* Always in the HTML, only hidden: FAQPage structured data
                    should match content that is on the page, collapsed or not. */}
                <p
                  hidden={!isOpen}
                  className="px-4 pb-4 text-[14px] leading-relaxed text-slate-600 sm:px-5"
                >
                  {faq.answer}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default FAQSection;
