/* ── Types ─────────────────────────────────────────────────────── */

export type Trip = {
  id: string;
  name: string;
  createdAt: string; // ISO datetime
  updatedAt: string;
};

export type ChatMessage = {
  id: string;
  tripId: string;
  role: "user" | "ai";
  content: string;
  inlineSpots: InlineSpot[] | null;
  hasTripCard?: boolean;
  createdAt: string;
};

/* ── Trip Types ───────────────────────────────────────────────── */

export type SpotType =
  | "restaurant"
  | "cafe"
  | "bar"
  | "attraction"
  | "museum"
  | "park"
  | "shopping"
  | "entertainment"
  | "hotel"
  | "transit"
  | "beach"
  | "nightlife";

export type InlineSpot = {
  name: string;
  type: SpotType;
  typeLabel: string | null;
  address: string | null;
  suggestedDayDate: string | null;
};

export type Traveler = {
  id: string;
  name: string;
  avatarUrl: string | null;
};

export type TripDay = {
  id: string;
  tripId: string;
  date: string; // "2026-05-15" — derived from trip date range
  order: number;
};

export type TripSpot = {
  id: string;
  tripId: string;
  name: string;
  type: SpotType;
  typeLabel: string | null; // "Coffee Roastery", "Ramen Shop"
  address: string | null; // "Kinkerstraat 112, Amsterdam"
  dayId: string | null;
  slotIndex: number;
};

/* ── Landing page data ─────────────────────────────────────────── */

export const heroCyclerLines = [
  "Find the cheapest flights from Delhi to Tokyo next month",
  "Plan a 5-day Kyoto & Osaka trip with live flight options",
  "Flexible dates: cheapest weekend to fly from NYC to London?",
  "Build a 3-day Goa itinerary with beachfront stays and local food",
  "Compare direct flights to Singapore and plan a 4-day route",
];

export type FeatureTab = {
  id: string;
  title: string;
  heading: { line1: string; line2: string };
};

export const featureTabs: FeatureTab[] = [
  {
    id: "restaurants",
    title: "Restaurants",
    heading: {
      line1: "Curated restaurant picks",
      line2: "with cuisine, vibe, and price",
    },
  },
  {
    id: "activities",
    title: "Activities",
    heading: { line1: "Things to do matched", line2: "to your mood and time" },
  },
  {
    id: "itineraries",
    title: "Itineraries",
    heading: {
      line1: "Time-boxed plans that",
      line2: "fit your schedule perfectly",
    },
  },
  {
    id: "local-tips",
    title: "Local tips",
    heading: {
      line1: "Cultural etiquette, transit tips,",
      line2: "and hidden gems from locals",
    },
  },
];

export type Testimonial = {
  quote: string;
  name: string;
  title: string;
  initials: string;
  avatar: string;
};

export const testimonials: Testimonial[] = [
  {
    quote:
      "PathWeaver found the cheapest flight window from Delhi to Tokyo and built our entire 6-day itinerary in seconds.",
    name: "Sarah Kim",
    title: "Solo traveler",
    initials: "SK",
    avatar:
      "https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg?auto=compress&cs=tinysrgb&w=400",
  },
  {
    quote:
      "I had flexible dates for London and PathWeaver compared fares across the whole month before locking in direct booking links.",
    name: "Marcus Chen",
    title: "Weekend explorer",
    initials: "MC",
    avatar:
      "https://images.pexels.com/photos/415829/pexels-photo-415829.jpeg?auto=compress&cs=tinysrgb&w=400",
  },
  {
    quote:
      "We use PathWeaver for every family trip now. Flights, kid-friendly activities, and day-by-day pacing — all mapped out in one chat.",
    name: "Priya Sharma",
    title: "Family traveler",
    initials: "PS",
    avatar:
      "https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?auto=compress&cs=tinysrgb&w=400",
  },
  {
    quote:
      "Multi-city trip across Kyoto and Osaka — PathWeaver balanced our transit routes, stays, and local food stops effortlessly.",
    name: "Jake Morrison",
    title: "Multi-city explorer",
    initials: "JM",
    avatar:
      "https://images.pexels.com/photos/1043471/pexels-photo-1043471.jpeg?auto=compress&cs=tinysrgb&w=400",
  },
  {
    quote:
      "Instead of juggling five tabs for flights, hotels, and neighborhood guides, PathWeaver weaves everything into one structured plan.",
    name: "Olivia Torres",
    title: "Digital nomad",
    initials: "OT",
    avatar:
      "https://images.pexels.com/photos/2381069/pexels-photo-2381069.jpeg?auto=compress&cs=tinysrgb&w=400",
  },
  {
    quote:
      "Last-minute weekend escape — PathWeaver pulled live fares with direct airline links and had our 3-day route ready in two messages.",
    name: "David Okafor",
    title: "Spontaneous traveler",
    initials: "DO",
    avatar:
      "https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=400",
  },
];

export type PricingTier = {
  name: string;
  price: number;
  description: string;
  features: string[];
  highlighted: boolean;
};

export const pricingTiers: PricingTier[] = [
  {
    name: "Free",
    price: 0,
    description: "For weekend travelers",
    highlighted: false,
    features: ["5 messages per day", "3 trips", "Auto-organized trip canvas"],
  },
  {
    name: "Pro",
    price: 5,
    description: "For frequent travelers",
    highlighted: true,
    features: [
      "Unlimited messages",
      "Unlimited trips",
      "Auto-organized trip canvas",
      "Priority AI responses",
    ],
  },
];

export type FAQ = { question: string; answer: string };

export const faqColumns: FAQ[][] = [
  [
    {
      question: "How does PathWeaver work?",
      answer:
        "Tell PathWeaver your destination, dates, and travel style. Specialized AI agents work in parallel to search live flight fares, resolve airport routes, and weave a structured day-by-day itinerary — all in one conversation.",
    },
    {
      question: "What data do you store?",
      answer:
        "Your trip threads, saved itineraries, and travel preferences are stored securely so you can pick up planning right where you left off. We never sell or share your conversations with third parties.",
    },
    {
      question: "Which destinations are supported?",
      answer:
        "PathWeaver supports global flight routes and worldwide destinations. Simply enter any city or airport name and our agents automatically resolve airport codes, live fares, and local itineraries.",
    },
  ],
  [
    {
      question: "Are the flight prices and links live?",
      answer:
        "Yes — PathWeaver pulls real-time flight schedules, compares cheapest departure dates across flexible windows, and provides direct booking links to airline and travel partner pages.",
    },
    {
      question: "Is it free to use?",
      answer:
        "Yes — you can start planning trips and searching live flight routes for free. Upgrade anytime for higher daily agent runs, multi-city route optimization, and unlimited saved trips.",
    },
    {
      question: "Do I need an account?",
      answer:
        "Yes — sign in to save your multi-day trip canvases, revisit past flight searches, and keep your conversation history synced across sessions.",
    },
  ],
  [
    {
      question: "Can it handle flexible travel dates?",
      answer:
        "Absolutely. If your dates aren't locked in, PathWeaver scans fares across a 31-day window to pinpoint the cheapest departure dates before building your itinerary around them.",
    },
    {
      question: "Can I refine my itinerary after it's generated?",
      answer:
        "Yes. Follow up in the same chat to swap activities, adjust pacing, or search alternative flights — your trip state updates dynamically without starting over.",
    },
    {
      question: "How are my trip plans organized?",
      answer:
        "Every flight option, booking link, and daily activity is structured cleanly into your trip workspace, grouped by day so you can review or export your plan effortlessly.",
    },
  ],
];

export const companyLogos = [
  { name: "Airbnb", slug: "airbnb" },
  { name: "TravelPerk", slug: "travelperk" },
  { name: "Spotify", slug: "spotify" },
  { name: "Slack", slug: "slack" },
  { name: "Google", slug: "google" },
];
