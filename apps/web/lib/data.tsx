/** A listing as the cards and detail pages show it. */
export interface Property {
  id: string;
  name: string;
  slug: string;
  type: 'Guest House';
  city: string;
  citySlug?: string;
  location: string;
  price: number;
  /** Rooms the guest house lets out. */
  bedrooms: number;
  /** Rooms with an attached bathroom. */
  bathrooms: number;
  maxGuests?: number;
  checkInTime?: string;
  checkOutTime?: string;
  area: number;
  areaSlug?: string;
  marla?: number;
  kanal?: number;
  marlaSqft?: number;
  /** Always 'rent' — guest houses are let by the night. */
  purpose: 'rent';
  image: string;
  featured?: boolean;
  description?: string;
  features?: string[];
  areaId?: string; // Area ObjectId
  areaName?: string; // Area name
  longitude?: number;
  latitude?: number;
  whatsappNumber?: string;
  contactNumber?: string;
  /** Real photos on the listing — cover plus gallery. */
  photoCount?: number;
  postedAt?: string;
  /** Admin-pinned: shows a badge and sorts above the rest. */
  isFeatured?: boolean;
  /** Posted by a verified agency or one of its agents. */
  ownerVerified?: boolean;
  /** 'rented' = temporarily closed: badge on the card, phone number hidden. */
  availability?: 'available' | 'rented';
  videoUrl?: string | null;
  videoPosterUrl?: string | null;
  isVideoThumbnail?: boolean;
}
