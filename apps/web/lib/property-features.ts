/**
 * What a guest house is described by — ticked, not typed, so the same amenity
 * is spelled the same way on every listing and the search can filter on it.
 *
 * Wording is the Pakistani one guests search with: "family guest house",
 * "UPS / generator backup", "hot water (geyser)". Anything an owner typed that
 * is not in this list is kept as a custom amenity (see FeaturesPicker).
 */

/** Kept for the shared picker's props: there is only one type here. */
export type PropertyTypeKey = "Guest House";

export interface FeatureGroup {
  title: string;
  /** Which types the group is for. Empty = all (there is one type). */
  types?: PropertyTypeKey[];
  purpose?: 'rent';
  features: string[];
}

export const FEATURE_GROUPS: FeatureGroup[] = [
  {
    title: "Popular amenities",
    features: [
      "Free WiFi",
      "Air conditioning",
      "Free parking",
      "Breakfast included",
      "Hot water (geyser)",
      "UPS / generator backup",
      "24/7 reception",
      "Room service",
    ],
  },
  {
    title: "Who it suits",
    features: [
      "Family friendly",
      "Couples welcome (with CNIC / Nikahnama)",
      "Ladies only",
      "Corporate stays",
      "Long stays (weekly / monthly)",
      "Foreigners welcome",
      "Students",
    ],
  },
  {
    title: "In the room",
    features: [
      "Attached bathroom",
      "LED TV",
      "Cable / satellite TV",
      "Fridge / mini bar",
      "Wardrobe",
      "Heater",
      "Work desk",
      "Iron & ironing board",
      "Fresh towels & toiletries",
      "Daily housekeeping",
    ],
  },
  {
    title: "Food & kitchen",
    features: [
      "Restaurant / dining hall",
      "Kitchen access",
      "Home-cooked meals on order",
      "Tea & coffee",
      "BBQ area",
    ],
  },
  {
    title: "Services",
    features: [
      "Airport pick & drop",
      "Rent a car",
      "Laundry service",
      "Tour arrangements",
      "Doctor on call",
      "Wheelchair accessible",
      "Lift / elevator",
      "Pet friendly",
    ],
  },
  {
    title: "Safety & location",
    features: [
      "CCTV",
      "Security guard",
      "Gated community",
      "Fire extinguisher",
      "First aid",
      "Near airport",
      "Near hospital",
      "Near main road",
      "Near market / shopping",
      "Mountain view",
      "Lawn / garden",
      "Rooftop terrace",
    ],
  },
];

/** The amenities most guests filter by — the chips on the results pages. */
export const QUICK_AMENITIES: { label: string; value: string }[] = [
  { label: "Family friendly", value: "Family friendly" },
  { label: "Free parking", value: "Free parking" },
  { label: "WiFi", value: "Free WiFi" },
  { label: "Breakfast", value: "Breakfast included" },
  { label: "AC", value: "Air conditioning" },
  { label: "Power backup", value: "UPS / generator backup" },
  { label: "Couples", value: "Couples welcome (with CNIC / Nikahnama)" },
  { label: "Long stays", value: "Long stays (weekly / monthly)" },
];

export function featureGroupsFor(_type?: string, _purpose?: 'rent'): FeatureGroup[] {
  return FEATURE_GROUPS;
}

/** Every amenity offered, flattened — used to spot custom ones. */
export function knownFeaturesFor(type?: string, purpose?: 'rent'): Set<string> {
  const all = new Set<string>();
  for (const group of featureGroupsFor(type, purpose)) {
    for (const feature of group.features) all.add(feature);
  }
  return all;
}

/** Every amenity in the catalogue. */
export const ALL_KNOWN_FEATURES: Set<string> = new Set(
  FEATURE_GROUPS.flatMap((group) => group.features),
);
