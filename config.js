/* =========================================================
   SITE CONFIG — edit this file, no other code changes needed
   ========================================================= */
window.SITE_CONFIG = {
  currency: "EGP",

  /* Where visit events are sent (POST JSON).
     "/api/visits" works when the page is served by the backend in /server.
     Leave empty ("") to only log to the browser console.
     Example: "https://your-api.example.com/api/visits"            */
  trackingEndpoint: "/api/visits",

  /* How often (minutes) a returning visitor's location is re-sent.  */
  resendAfterMinutes: 30,

  /* Your stores. radiusMeters = the geofence around each store.
     Sample coordinates — replace with your real stores.           */
  stores: [
    { id: "cai-moe",  name: "Mall of Egypt",      city: "6th of October", address: "Wahat Rd, Mall of Egypt, Level 1", lat: 29.9727, lng: 31.0170, radiusMeters: 1500, hours: "10:00 – 23:00" },
    { id: "cai-cfc",  name: "Cairo Festival City", city: "New Cairo",      address: "Ring Rd, CFC Mall, Ground Floor",  lat: 30.0287, lng: 31.4085, radiusMeters: 1500, hours: "10:00 – 24:00" },
    { id: "cai-citystars", name: "City Stars",     city: "Nasr City",      address: "Omar Ibn El Khattab St, Phase 2",  lat: 30.0730, lng: 31.3462, radiusMeters: 1200, hours: "10:00 – 24:00" },
    { id: "alx-sanstefano", name: "San Stefano",   city: "Alexandria",     address: "El Geish Rd, San Stefano Mall",    lat: 31.2457, lng: 29.9667, radiusMeters: 1200, hours: "10:00 – 23:00" }
  ],

  /* Offers. storeOnly: true shows an "In store" badge.            */
  products: [
    { name: "Wool blend long coat",   cat: "woman", was: 4990, now: 2495, img: "https://images.unsplash.com/photo-1539533018447-63fcce2678e3?w=700&q=80" },
    { name: "Oversize knit sweater",  cat: "woman", was: 1990, now: 1190, img: "https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=700&q=80" },
    { name: "Satin midi skirt",       cat: "woman", was: 1590, now: 950,  img: "https://images.unsplash.com/photo-1583496661160-fb5886a0aaaa?w=700&q=80", storeOnly: true },
    { name: "Leather ankle boots",    cat: "woman", was: 3290, now: 1990, img: "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=700&q=80" },
    { name: "Tailored wool blazer",   cat: "man",   was: 3990, now: 2390, img: "https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=700&q=80" },
    { name: "Cotton overshirt",       cat: "man",   was: 1490, now: 890,  img: "https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?w=700&q=80" },
    { name: "Puffer jacket",          cat: "man",   was: 2990, now: 1790, img: "https://images.unsplash.com/photo-1544022613-e87ca75a784a?w=700&q=80", storeOnly: true },
    { name: "Straight fit jeans",     cat: "man",   was: 1290, now: 790,  img: "https://images.unsplash.com/photo-1542272604-787c3835535d?w=700&q=80" },
    { name: "Kids hooded parka",      cat: "kids",  was: 1690, now: 1150, img: "https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?w=700&q=80" },
    { name: "Knit cardigan",          cat: "kids",  was: 890,  now: 620,  img: "https://images.unsplash.com/photo-1503919005314-30d93d07d823?w=700&q=80" },
    { name: "Corduroy trousers",      cat: "kids",  was: 790,  now: 550,  img: "https://images.unsplash.com/photo-1471286174890-9c112ffca5b4?w=700&q=80" },
    { name: "Printed sweatshirt",     cat: "kids",  was: 690,  now: 480,  img: "https://images.unsplash.com/photo-1622290291468-a28f7a7dc6a8?w=700&q=80", storeOnly: true }
  ]
};
