(function () {
  "use strict";

  const CFG = window.SITE_CONFIG;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const money = (n) => n.toLocaleString("en-US") + " " + CFG.currency;

  const LS = {
    consent: "norde_loc_consent",   // "granted" | "denied" | "later"
    visitor: "norde_visitor_id",
    lastSent: "norde_loc_last_sent"
  };

  /* ---------------- Products ---------------- */
  const grid = $("#grid");
  const FALLBACK = "data:image/svg+xml;utf8," + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 4"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ece8e1"/><stop offset="1" stop-color="#cfc8bc"/></linearGradient></defs><rect width="3" height="4" fill="url(#g)"/></svg>'
  );

  function renderProducts(filter) {
    const list = CFG.products.filter((p) => filter === "all" || p.cat === filter);
    grid.innerHTML = list.map((p, i) => {
      const off = Math.round((1 - p.now / p.was) * 100);
      return `
        <article class="card" style="animation-delay:${i * 40}ms">
          <div class="card-media">
            <img src="${p.img}" alt="${p.name}" loading="lazy" onerror="this.onerror=null;this.src='${FALLBACK}'">
            <span class="badge">-${off}%</span>
            ${p.storeOnly ? '<span class="badge store">In store</span>' : ""}
            <button class="quick" data-add>Add to bag</button>
          </div>
          <div class="card-info">
            <div class="card-name">${p.name}</div>
            <div class="prices"><span class="old">${money(p.was)}</span><span class="new">${money(p.now)}</span></div>
          </div>
        </article>`;
    }).join("");
  }

  function setFilter(f) {
    $$(".tab").forEach((t) => t.classList.toggle("active", t.dataset.filter === f));
    renderProducts(f);
  }

  $$("[data-filter]").forEach((el) => el.addEventListener("click", () => setFilter(el.dataset.filter)));

  let bag = 0;
  grid.addEventListener("click", (e) => {
    if (!e.target.closest("[data-add]")) return;
    bag++;
    $(".bag-count").textContent = bag;
    toast("Added to bag");
  });

  /* ---------------- Stores ---------------- */
  const storeList = $("#store-list");
  const mapsUrl = (s) => `https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}`;
  const fmtDist = (m) => (m < 1000 ? Math.round(m) + " m" : (m / 1000).toFixed(m < 10000 ? 1 : 0) + " km");

  function renderStores(withDist) {
    const stores = withDist ? [...withDist].sort((a, b) => a.distance - b.distance) : CFG.stores;
    storeList.innerHTML = stores.map((s, i) => `
      <div class="store ${withDist && i === 0 ? "nearest" : ""}">
        ${withDist && i === 0 ? '<span class="tag">Nearest to you</span>' : ""}
        <h4>${s.name}</h4>
        <p>${s.address}<br>${s.city}</p>
        <p>Open ${s.hours}</p>
        ${s.distance != null ? `<span class="dist">${fmtDist(s.distance)} away</span>` : ""}
        <a href="${mapsUrl(s)}" target="_blank" rel="noopener">Get directions</a>
      </div>`).join("");
  }

  /* ---------------- Geo helpers ---------------- */
  function haversine(lat1, lng1, lat2, lng2) {
    const R = 6371000, toRad = (d) => (d * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1), dLng = toRad(lng2 - lng1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(a));
  }

  function evaluateGeofences(lat, lng) {
    const stores = CFG.stores.map((s) => {
      const distance = haversine(lat, lng, s.lat, s.lng);
      return { ...s, distance, inside: distance <= s.radiusMeters };
    });
    const nearest = stores.reduce((a, b) => (b.distance < a.distance ? b : a));
    return { stores, nearest, insideAny: stores.filter((s) => s.inside).map((s) => s.id) };
  }

  function visitorId() {
    let id = localStorage.getItem(LS.visitor);
    if (!id) {
      id = (crypto.randomUUID && crypto.randomUUID()) || "v-" + Date.now().toString(36) + Math.random().toString(36).slice(2);
      localStorage.setItem(LS.visitor, id);
    }
    return id;
  }

  /* ---------------- Tracking ----------------
     Sends a visit record to the backend. The server adds coarse,
     IP-based location on its own (no browser prompt). `precise`
     is included only when the visitor has opted in to GPS. */
  function sendVisit(precise, force) {
    const last = +localStorage.getItem(LS.lastSent) || 0;
    if (!force && Date.now() - last < CFG.resendAfterMinutes * 60000) return;

    const payload = {
      visitorId: visitorId(),
      page: location.pathname,
      referrer: document.referrer || null,
      language: navigator.language,
      precise: precise || null
    };

    console.info("[visit event]", payload);
    localStorage.setItem(LS.lastSent, String(Date.now()));

    if (!CFG.trackingEndpoint) return;
    fetch(CFG.trackingEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { if (data && data.ipGeo && data.ipGeo.city) greetByCity(data.ipGeo.city); })
      .catch((err) => console.warn("Tracking failed:", err));
  }

  function greetByCity(city) {
    const a = $("#announce-geo");
    if (a) a.textContent = "Offers available near " + city;
  }

  /* ---------------- UI for nearest store ---------------- */
  function showNearest(geo) {
    const n = geo.nearest;
    const strip = $("#near");
    strip.hidden = false;
    strip.classList.toggle("inside", n.inside);
    $("#near-dir").href = mapsUrl(n);
    if (n.inside) {
      $("#near-eyebrow").textContent = "You're near us";
      $("#near-title").textContent = `NORDE ${n.name} is ${fmtDist(n.distance)} away`;
      $("#near-text").textContent = "Drop in this weekend — show this page at the till for an extra 10% off.";
    } else {
      $("#near-eyebrow").textContent = "Your nearest store";
      $("#near-title").textContent = `${n.name}, ${n.city}`;
      $("#near-text").textContent = `${fmtDist(n.distance)} away · Open ${n.hours}`;
    }
    renderStores(geo.stores);
  }

  function locate() {
    if (!("geolocation" in navigator)) return toast("Location isn't supported on this browser");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        localStorage.setItem(LS.consent, "granted");
        if (gateActive) closeGate();   // unlock the site
        const geo = evaluateGeofences(pos.coords.latitude, pos.coords.longitude);
        showNearest(geo);
        // Precise location is always saved (force = true) — never throttled.
        sendVisit({
          lat: +pos.coords.latitude.toFixed(5),
          lng: +pos.coords.longitude.toFixed(5),
          accuracyMeters: Math.round(pos.coords.accuracy),
          nearestStoreId: geo.nearest.id,
          nearestStoreDistanceMeters: Math.round(geo.nearest.distance),
          insideGeofences: geo.insideAny
        }, true);
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          localStorage.setItem(LS.consent, "denied");
          if (gateActive) showDeniedState();
          else toast("Location blocked — you can enable it in your browser settings");
        } else {
          toast("Couldn't get your location");
          if (gateActive) showDeniedState();
        }
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 5 * 60000 }
    );
  }

  /* ---------------- Gate flow ----------------
     The offers stay hidden behind a full-screen gate until the
     visitor allows location. If they block it, we show how to
     re-enable instead of leaving a dead screen. */
  const sheet = $("#consent");
  let gateActive = false;

  function openGate() {
    gateActive = true;
    $("#gate-ask").hidden = false;
    $("#gate-denied").hidden = true;
    sheet.hidden = false;
    document.body.classList.add("gated");
  }
  function closeGate() {
    gateActive = false;
    sheet.hidden = true;
    document.body.classList.remove("gated");
  }
  function showDeniedState() {
    $("#gate-ask").hidden = true;
    $("#gate-denied").hidden = false;
  }

  $("#consent-yes").addEventListener("click", locate);
  $("#consent-retry").addEventListener("click", locate);
  $("#locate-btn").addEventListener("click", () => {
    localStorage.getItem(LS.consent) === "granted" ? locate() : openGate();
  });
  $("#privacy-reset").addEventListener("click", (e) => {
    e.preventDefault();
    localStorage.removeItem(LS.consent);
    localStorage.removeItem(LS.lastSent);
    $("#near").hidden = true;
    renderStores();
    openGate();
  });

  async function init() {
    renderProducts("all");
    renderStores();

    // Fill the gate teaser with the real store count.
    const tc = $("#teaser-count");
    if (tc) tc.textContent = CFG.stores.length;

    // 1) Always record the visit immediately. The server adds coarse
    //    IP-based location on its own — no browser prompt involved.
    sendVisit(null, false);

    // 2) Gate the offers behind precise location.
    let browserState = "prompt";
    try {
      if (navigator.permissions) browserState = (await navigator.permissions.query({ name: "geolocation" })).state;
    } catch (_) { /* some browsers don't support the query */ }

    if (browserState === "granted" || localStorage.getItem(LS.consent) === "granted") {
      locate();                 // already allowed — unlock silently
    } else {
      openGate();               // everyone else must allow to continue
      if (browserState === "denied") showDeniedState();
    }
  }

  /* ---------------- Toast ---------------- */
  let tt;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(tt);
    tt = setTimeout(() => t.classList.remove("show"), 2600);
  }

  init();
})();
