/*
 * Instant Impact Media Group: site configuration.
 *
 * This is the one file to edit for day-to-day changes. Everything between the
 * CONFIG-START and CONFIG-END markers must stay valid JSON (double quotes, no
 * comments, no trailing commas) because tools/build.py reads it too.
 *
 * Changes that need no rebuild (the browser reads them directly):
 *   form.endpoint, form.turnstileSiteKey, contact, social, links, analytics,
 *   attribution, portfolio entries.
 * Changes that need `python3 tools/build.py` (they create or change HTML pages):
 *   industries (adds / updates industry landing pages, cards and sitemap),
 *   siteUrl (canonical links, Open Graph URLs, sitemap).
 *
 * Empty strings mean "not available yet": the matching link or feature stays hidden.
 * See README.md for field-by-field notes.
 */
window.IIMG_CONFIG = /*CONFIG-START*/{
  "siteName": "Instant Impact Media Group",
  "siteUrl": "https://thedurancode.github.io/instant-impact-media-group/",

  "form": {
    "endpoint": "",
    "turnstileSiteKey": ""
  },

  "contact": {
    "email": "",
    "phone": ""
  },

  "social": {
    "facebook": "",
    "instagram": "",
    "tiktok": "",
    "youtube": "",
    "linkedin": "",
    "x": ""
  },

  "links": {
    "careers": "",
    "clientLogin": "",
    "salesRepLogin": ""
  },

  "analytics": {
    "gtmContainerId": "",
    "ga4MeasurementId": "",
    "metaPixelId": ""
  },

  "attribution": {
    "days": 90
  },

  "portfolioCategories": [
    { "key": "business-promotions", "label": "Business Promotions" },
    { "key": "product-ads", "label": "Product Advertisements" },
    { "key": "social-reels", "label": "Social Media Reels" },
    { "key": "explainers", "label": "Explainer Videos" },
    { "key": "seasonal", "label": "Seasonal Campaigns" },
    { "key": "brand-storytelling", "label": "Brand Storytelling" },
    { "key": "industry-specific", "label": "Industry-Specific Content" }
  ],

  "portfolio": [
    {
      "id": "restaurant-weekend-promo",
      "title": "Weekend promotion reel",
      "summary": "A vertical reel that pushes weekend reservations with two quick scenes and a clear call to book.",
      "industry": "restaurants-hospitality",
      "categories": ["business-promotions", "social-reels", "industry-specific"],
      "format": "vertical",
      "source": { "type": "file", "src": "assets/video/demo/demo-restaurant-promo.mp4" },
      "poster": "assets/video/demo/demo-restaurant-promo.webp",
      "demo": true
    },
    {
      "id": "retail-new-arrivals",
      "title": "New arrivals product spot",
      "summary": "A square feed ad that announces new stock and invites shoppers in store and online.",
      "industry": "retail-ecommerce",
      "categories": ["product-ads"],
      "format": "square",
      "source": { "type": "file", "src": "assets/video/demo/demo-retail-product.mp4" },
      "poster": "assets/video/demo/demo-retail-product.webp",
      "demo": true
    },
    {
      "id": "real-estate-listing-reel",
      "title": "New listing reel",
      "summary": "A vertical listing teaser built for Reels, Shorts and TikTok that drives showing requests.",
      "industry": "real-estate",
      "categories": ["social-reels", "industry-specific"],
      "format": "vertical",
      "source": { "type": "file", "src": "assets/video/demo/demo-real-estate-reel.mp4" },
      "poster": "assets/video/demo/demo-real-estate-reel.webp",
      "demo": true
    },
    {
      "id": "dental-first-visit-explainer",
      "title": "First visit explainer",
      "summary": "A landscape explainer that walks new patients through what to expect at their first appointment.",
      "industry": "medical-dental",
      "categories": ["explainers", "industry-specific"],
      "format": "landscape",
      "source": { "type": "file", "src": "assets/video/demo/demo-dental-explainer.mp4" },
      "poster": "assets/video/demo/demo-dental-explainer.webp",
      "demo": true
    },
    {
      "id": "auto-winter-service",
      "title": "Seasonal service campaign",
      "summary": "A seasonal service-department spot that promotes winter inspections.",
      "industry": "automotive-dealerships",
      "categories": ["seasonal", "business-promotions"],
      "format": "landscape",
      "source": { "type": "file", "src": "assets/video/demo/demo-auto-seasonal.mp4" },
      "poster": "assets/video/demo/demo-auto-seasonal.webp",
      "demo": true
    },
    {
      "id": "local-brand-story",
      "title": "Neighborhood brand story",
      "summary": "A short brand story that introduces the people behind a local shop.",
      "industry": "local-businesses",
      "categories": ["brand-storytelling"],
      "format": "landscape",
      "source": { "type": "file", "src": "assets/video/demo/demo-local-story.mp4" },
      "poster": "assets/video/demo/demo-local-story.webp",
      "demo": true
    },
    {
      "id": "fitness-new-classes",
      "title": "New classes reel",
      "summary": "A vertical reel announcing a new class schedule with a first-session call to action.",
      "industry": "fitness-recreation",
      "categories": ["social-reels", "business-promotions"],
      "format": "vertical",
      "source": { "type": "file", "src": "assets/video/demo/demo-fitness-reel.mp4" },
      "poster": "assets/video/demo/demo-fitness-reel.webp",
      "demo": true
    },
    {
      "id": "salon-new-look",
      "title": "Salon booking spot",
      "summary": "A square post that showcases the salon and fills open appointment slots.",
      "industry": "beauty-wellness",
      "categories": ["business-promotions", "social-reels"],
      "format": "square",
      "source": { "type": "file", "src": "assets/video/demo/demo-salon-square.mp4" },
      "poster": "assets/video/demo/demo-salon-square.webp",
      "demo": true
    },
    {
      "id": "event-teaser",
      "title": "Live event teaser",
      "summary": "A vertical teaser that builds buzz for a one-night event and points to tickets.",
      "industry": "entertainment",
      "categories": ["business-promotions", "social-reels", "seasonal"],
      "format": "vertical",
      "source": { "type": "file", "src": "assets/video/demo/demo-event-teaser.mp4" },
      "poster": "assets/video/demo/demo-event-teaser.webp",
      "demo": true
    },
    {
      "id": "remodel-process-explainer",
      "title": "Remodel process explainer",
      "summary": "A landscape explainer that shows homeowners how a remodel moves from quote to finished room.",
      "industry": "home-improvement",
      "categories": ["explainers", "industry-specific"],
      "format": "landscape",
      "source": { "type": "file", "src": "assets/video/demo/demo-contractor-explainer.mp4" },
      "poster": "assets/video/demo/demo-contractor-explainer.webp",
      "demo": true
    }
  ],

  "industries": [
    {
      "slug": "restaurants-hospitality",
      "name": "Restaurants and Hospitality",
      "short": "Restaurants",
      "image": "assets/img/industries/restaurants-hospitality",
      "imageAlt": "Chef working over an open flame grill in a restaurant kitchen",
      "headline": "Video content that fills tables.",
      "intro": "Diners decide where to eat on their phones. We create mouth-watering video of your food, your space and your people, then keep it publishing across your social channels so you stay top of mind when guests are choosing where to go.",
      "challenges": [
        "Menus, specials and events change faster than most teams can post about them.",
        "Phone photos rarely capture the atmosphere that makes guests choose you.",
        "Busy service hours leave little time to plan, write and schedule content."
      ],
      "services": [
        { "title": "Menu and special promotions", "text": "Short videos for new dishes, seasonal menus, happy hours and limited-time specials." },
        { "title": "Atmosphere and experience content", "text": "Content that shows your dining room, bar, patio and team so guests know what to expect." },
        { "title": "Event and holiday campaigns", "text": "Promotional content for live music, private events, holidays and reservations." }
      ],
      "contentTypes": ["Dish and drink close-ups", "Weekly specials reels", "Behind-the-kitchen stories", "Event and holiday promotions", "Reservation and ordering reminders"]
    },
    {
      "slug": "automotive-dealerships",
      "name": "Automotive and Dealerships",
      "short": "Automotive",
      "image": "assets/img/industries/automotive-dealerships",
      "imageAlt": "Car dealership building lit up at dusk",
      "headline": "Put your inventory in motion.",
      "intro": "Car shoppers research online long before they visit the lot. We produce vehicle spotlights, service promotions and dealership stories, and publish them consistently so your showroom and service bays stay visible.",
      "challenges": [
        "Inventory turns over constantly, and every vehicle deserves attention.",
        "Service, parts and finance departments need their own promotions.",
        "Shoppers compare dealerships online before they ever call."
      ],
      "services": [
        { "title": "Vehicle spotlight videos", "text": "Walkaround-style content that highlights features, trims and new arrivals." },
        { "title": "Service department promotions", "text": "Seasonal service, maintenance reminders and service-lane promotions." },
        { "title": "Dealership brand content", "text": "Videos that introduce your team, your facility and what makes buying from you different." }
      ],
      "contentTypes": ["New arrival spotlights", "Seasonal service campaigns", "Sales event promotions", "Team introductions", "Trade-in and finance explainers"]
    },
    {
      "slug": "real-estate",
      "name": "Real Estate",
      "short": "Real Estate",
      "image": "assets/img/industries/real-estate",
      "imageAlt": "Modern home with warm interior lights at dusk",
      "headline": "Listings that stop the scroll.",
      "intro": "Buyers and sellers judge agents by what they see online. We create listing videos, neighborhood content and agent branding, and keep it publishing so your name comes up first when people think about moving.",
      "challenges": [
        "Every listing needs fast, polished content to stand out.",
        "Agents need a consistent personal brand, not just listing posts.",
        "Keeping social channels active between listings is hard."
      ],
      "services": [
        { "title": "Listing videos and reels", "text": "Vertical and landscape listing content for new listings, open houses and price updates." },
        { "title": "Agent and team branding", "text": "Introductions and expertise-driven videos that build trust with buyers and sellers." },
        { "title": "Neighborhood and market content", "text": "Community highlights and educational content that positions you as the local expert." }
      ],
      "contentTypes": ["Just listed and just sold reels", "Open house promotions", "Neighborhood guides", "Buyer and seller tips", "Agent introductions"]
    },
    {
      "slug": "medical-dental",
      "name": "Medical and Dental Practices",
      "short": "Medical and Dental",
      "image": "assets/img/industries/medical-dental",
      "imageAlt": "Dentist treating a patient in a bright dental clinic",
      "headline": "Help new patients feel at ease.",
      "intro": "Patients want to know who will care for them before they book. We create calm, professional video that introduces your practice, explains your services and keeps your social presence consistent and on-brand.",
      "challenges": [
        "New patients are nervous about providers they have never met.",
        "Services and procedures are hard to explain in a single post.",
        "Clinical teams have little time to manage social media."
      ],
      "services": [
        { "title": "Practice introductions", "text": "Videos that introduce your providers, staff and office so patients know what to expect." },
        { "title": "Service explainer videos", "text": "Clear, approachable explanations of the treatments and services you offer." },
        { "title": "Patient education content", "text": "Helpful tips and reminders that keep your practice visible between appointments." }
      ],
      "contentTypes": ["Provider introductions", "First-visit walkthroughs", "Treatment explainers", "Seasonal care reminders", "Office tours"]
    },
    {
      "slug": "home-improvement",
      "name": "Home Improvement",
      "short": "Home Improvement",
      "image": "assets/img/industries/home-improvement",
      "imageAlt": "Two workers renovating and painting a bright room",
      "headline": "Show the work. Win the job.",
      "intro": "Homeowners hire the company they trust to deliver. We turn your projects, process and people into video content that proves your quality, and publish it consistently so you are the name they remember.",
      "challenges": [
        "Great work goes unseen when projects are never documented.",
        "Homeowners need to trust you before they invite you in.",
        "Demand is seasonal, so promotions need to land at the right time."
      ],
      "services": [
        { "title": "Project showcase videos", "text": "Before-and-after and finished-project content that shows the quality of your work." },
        { "title": "Process explainers", "text": "Videos that walk homeowners through how a project works, from estimate to completion." },
        { "title": "Seasonal promotions", "text": "Timely campaigns for the services your customers need each season." }
      ],
      "contentTypes": ["Before-and-after reels", "Project walkthroughs", "Process explainers", "Seasonal offers", "Crew introductions"]
    },
    {
      "slug": "contractors-home-services",
      "name": "Contractors and Home Services",
      "short": "Contractors",
      "image": "assets/img/industries/contractors-home-services",
      "imageAlt": "Technician installing wiring at a wall outlet",
      "headline": "Be the first call they make.",
      "intro": "When something breaks, people call the company they have seen and trust. We create content for plumbers, electricians, HVAC, roofing, cleaning and other home service businesses, and keep it publishing so you stay top of mind.",
      "challenges": [
        "Customers often choose whoever they remember first in an urgent moment.",
        "Crews are in the field, not in front of a camera or a content calendar.",
        "Trust and professionalism are hard to prove in a static ad."
      ],
      "services": [
        { "title": "Service spotlight videos", "text": "Short videos that explain the services you offer and when to call you." },
        { "title": "Trust-building content", "text": "Team introductions, safety and quality standards, and how you treat a customer's home." },
        { "title": "Maintenance and tip content", "text": "Helpful seasonal tips that keep your business visible year-round." }
      ],
      "contentTypes": ["Service spotlights", "Seasonal maintenance tips", "Team and truck introductions", "Emergency service reminders", "Job-site walkthroughs"]
    },
    {
      "slug": "beauty-wellness",
      "name": "Beauty and Wellness",
      "short": "Beauty and Wellness",
      "image": "assets/img/industries/beauty-wellness",
      "imageAlt": "Hair stylist working with a client in a modern salon",
      "headline": "Make every look worth sharing.",
      "intro": "Beauty and wellness clients book with their eyes. We create polished video of your services, transformations and space, then publish it on the platforms your clients scroll every day.",
      "challenges": [
        "Clients expect fresh, visual content on Instagram and TikTok.",
        "Open appointment slots need to be filled quickly.",
        "Staff are booked with clients, not with content."
      ],
      "services": [
        { "title": "Transformation and service reels", "text": "Short-form content that shows off your services, results and stylists." },
        { "title": "Booking promotions", "text": "Promotional videos for open slots, new services, packages and seasonal offers." },
        { "title": "Brand and atmosphere content", "text": "Videos that capture the feel of your salon, spa or studio." }
      ],
      "contentTypes": ["Transformation reels", "New service launches", "Stylist and therapist introductions", "Seasonal promotions", "Studio tours"]
    },
    {
      "slug": "retail-ecommerce",
      "name": "Retail and E-Commerce",
      "short": "Retail",
      "image": "assets/img/industries/retail-ecommerce",
      "imageAlt": "Boutique clothing store with garments on display racks",
      "headline": "Turn products into must-haves.",
      "intro": "Shoppers discover products in their feeds. We create product videos, launch content and promotional campaigns for stores and online shops, and manage the publishing so your products keep showing up.",
      "challenges": [
        "New products need content the moment they arrive.",
        "Every platform wants a different format and length.",
        "Sales and promotions need fast, consistent messaging."
      ],
      "services": [
        { "title": "Product advertisement videos", "text": "Content that shows products in use and highlights what makes them worth buying." },
        { "title": "Launch and drop campaigns", "text": "Promotional content for new arrivals, collections and limited releases." },
        { "title": "Sale and holiday promotions", "text": "Campaigns for seasonal sales, holidays and special offers." }
      ],
      "contentTypes": ["Product spotlights", "New arrival reels", "Unboxing and styling content", "Holiday sale campaigns", "Store and brand stories"]
    },
    {
      "slug": "fitness-recreation",
      "name": "Fitness and Recreation",
      "short": "Fitness",
      "image": "assets/img/industries/fitness-recreation",
      "imageAlt": "Athletes training in a dark gym under spotlights",
      "headline": "Energy people can feel through the screen.",
      "intro": "Gyms, studios and recreation businesses grow through community. We create high-energy video that shows your classes, coaches and members' experience, and keep your channels active all year.",
      "challenges": [
        "Membership interest rises and falls with the seasons.",
        "Classes and schedules change often.",
        "Prospective members want to see the experience before they join."
      ],
      "services": [
        { "title": "Class and program promotions", "text": "Content for new classes, programs, challenges and schedules." },
        { "title": "Coach and community content", "text": "Videos that introduce your coaches and show the culture of your facility." },
        { "title": "Seasonal membership campaigns", "text": "Promotional content timed for the moments people decide to start." }
      ],
      "contentTypes": ["Class preview reels", "Coach introductions", "Workout tips", "Challenge and event promotions", "Facility tours"]
    },
    {
      "slug": "professional-services",
      "name": "Professional Services",
      "short": "Professional Services",
      "image": "assets/img/industries/professional-services",
      "imageAlt": "Team of professionals meeting around a conference table",
      "headline": "Expertise, made visible.",
      "intro": "Law firms, accountants, insurance agencies, consultants and other professional firms win clients on trust. We create clear, credible video that explains what you do and keeps your firm visible on the platforms your clients use.",
      "challenges": [
        "Complex services are hard to explain in a social post.",
        "Prospective clients need to trust you before they reach out.",
        "Professionals rarely have time to create content consistently."
      ],
      "services": [
        { "title": "Service explainer videos", "text": "Plain-language videos that explain your services and who they are for." },
        { "title": "Firm and team introductions", "text": "Content that puts faces to your firm and builds familiarity." },
        { "title": "Educational content", "text": "Timely tips and answers to common questions that demonstrate your expertise." }
      ],
      "contentTypes": ["Service explainers", "Team introductions", "Frequently asked questions", "Seasonal reminders", "Firm culture stories"]
    },
    {
      "slug": "entertainment",
      "name": "Entertainment",
      "short": "Entertainment",
      "image": "assets/img/industries/entertainment",
      "imageAlt": "Crowd at a concert under bright stage lights",
      "headline": "Build the buzz before the doors open.",
      "intro": "Venues, event organizers, attractions and performers live on excitement. We create teasers, event promotions and highlight content, and handle the publishing so every show and event gets the attention it deserves.",
      "challenges": [
        "Every event needs its own promotion on a tight timeline.",
        "Audiences expect bold, high-energy content.",
        "Momentum has to build before, during and after each event."
      ],
      "services": [
        { "title": "Event teasers and countdowns", "text": "Short-form content that builds anticipation and points to tickets or reservations." },
        { "title": "Venue and attraction content", "text": "Videos that show the experience guests can expect." },
        { "title": "Highlight and recap content", "text": "Content that keeps the energy going after each event." }
      ],
      "contentTypes": ["Event teasers", "Lineup and schedule announcements", "Venue tours", "Highlight reels", "Holiday and seasonal events"]
    },
    {
      "slug": "local-businesses",
      "name": "Local Businesses",
      "short": "Local Businesses",
      "image": "assets/img/industries/local-businesses",
      "imageAlt": "Shop owner holding a crate of fresh oranges",
      "headline": "Your neighborhood is scrolling. Be there.",
      "intro": "Local businesses are built on relationships. We tell the story of your business, promote what you offer and publish consistently so the people nearby know who you are and why to choose you.",
      "challenges": [
        "Owners wear every hat, and content is usually the first thing to slip.",
        "Bigger competitors have bigger marketing teams.",
        "Local customers want to know the people behind the business."
      ],
      "services": [
        { "title": "Brand story videos", "text": "Content that introduces you, your team and what makes your business part of the community." },
        { "title": "Offer and event promotions", "text": "Promotional videos for specials, new products, events and announcements." },
        { "title": "Consistent social presence", "text": "A steady schedule of content published to your channels so you stay visible." }
      ],
      "contentTypes": ["Owner and team stories", "Product and service spotlights", "Community event promotions", "Seasonal offers", "Business announcements"]
    }
  ]
}/*CONFIG-END*/;
