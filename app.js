/* Titik Temu — prototype
   Single-page app in plain JavaScript. All data lives in localStorage, so it runs without a server.
   Two roles: event organizer and business. Passwords are stored as plain text because this is a demo only. */
(() => {
  'use strict';

  /* ======================= storage ======================= */
  const KEY = 'titiktemu.v1';
  const SESSION_KEY = 'titiktemu.session';
  const mem = {};
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (_) { return mem[k] ?? null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (_) { mem[k] = v; } },
    del(k) { try { localStorage.removeItem(k); } catch (_) { delete mem[k]; } }
  };

  /* ======================= constants ======================= */
  const CITIES = {
    Surabaya: [-7.2575, 112.7521], Jakarta: [-6.2088, 106.8456], Bandung: [-6.9175, 107.6191],
    Yogyakarta: [-7.7956, 110.3695], Semarang: [-6.9667, 110.4167], Malang: [-7.9666, 112.6326],
    Denpasar: [-8.6705, 115.2126], Medan: [3.5952, 98.6722], Makassar: [-5.1477, 119.4327],
    Balikpapan: [-1.2379, 116.8529]
  };
  const EVENT_CATEGORIES = ['Exhibition', 'Bazaar', 'Music & arts', 'Campus', 'Community', 'Sports', 'Other'];
  const SPONSOR_TYPES = ['Financial', 'Product', 'Service', 'Media partnership'];
  const ORGANIZER_KINDS = ['Student organization', 'Event organizer', 'Community', 'Institution'];
  const BUSINESS_KINDS = ['MSME', 'Local brand', 'Franchise', 'Corporate brand'];

  /* ======================= helpers ======================= */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = () => ymd(new Date());
  const inDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return ymd(d); };
  const parseDay = s => new Date(s + 'T00:00:00');
  const fmtDate = s => parseDay(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const dayParts = s => { const d = parseDay(s); return { d: d.getDate(), m: d.toLocaleDateString('en-GB', { month: 'short' }) }; };
  const idr = n => 'Rp ' + Number(n).toLocaleString('id-ID');
  const mill = n => String(Math.round(n / 1e5) / 10).replace('.', ',');
  const budgetRange = (a, b) => (a >= 1e6 && b >= 1e6) ? `Rp ${mill(a)} to ${mill(b)} million` : `${idr(a)} to ${idr(b)}`;
  const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const plural = (n, one, many) => `${n} ${n === 1 ? one : (many || one + 's')}`;
  const initial = s => (String(s).trim()[0] || '?').toUpperCase();

  function distanceKm(a, b) {
    const R = 6371, rad = x => x * Math.PI / 180;
    const dLat = rad(b[0] - a[0]), dLng = rad(b[1] - a[1]);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }

  /* ======================= seed data ======================= */
  function seed() {
    const users = [
      { id: 'u1', role: 'organizer', name: 'Rina Wijaya', org: 'Kampus Vibes Committee', kind: 'Student organization', city: 'Surabaya', email: 'organizer@demo.com', password: 'demo123' },
      { id: 'u2', role: 'organizer', name: 'Dimas Pratama', org: 'Nusantara Expo Co.', kind: 'Event organizer', city: 'Jakarta', email: 'dimas@demo.com', password: 'demo123' },
      { id: 'u3', role: 'organizer', name: 'Sari Lestari', org: 'Bandung Creative Collective', kind: 'Community', city: 'Bandung', email: 'sari@demo.com', password: 'demo123' },
      { id: 'u4', role: 'business', name: 'Budi Santoso', org: 'Warung Senja', kind: 'MSME', city: 'Surabaya', email: 'business@demo.com', password: 'demo123' },
      { id: 'u5', role: 'business', name: 'Maya Putri', org: 'Nusa Snacks', kind: 'Local brand', city: 'Malang', email: 'maya@demo.com', password: 'demo123' },
      { id: 'u6', role: 'business', name: 'Andre Kusuma', org: 'BrightNet Telecom', kind: 'Corporate brand', city: 'Jakarta', email: 'andre@demo.com', password: 'demo123' },
      { id: 'u7', role: 'business', name: 'Lina Hartono', org: 'FreshBite Express', kind: 'Franchise', city: 'Bandung', email: 'lina@demo.com', password: 'demo123' }
    ];
    const booths = (id, list) => list.map((b, i) => ({ id: `${id}-${i + 1}`, type: b[0], price: b[1], slots: b[2], taken: b[3] }));
    const events = [
      { id: 'e1', ownerId: 'u1', name: 'Campus Creative Expo', category: 'Exhibition', date: inDays(12), city: 'Surabaya', venue: 'Graha Kampus Hall', audience: 1500,
        description: 'A two-day expo where student studios, local brands, and small food sellers meet 1,500 visitors from nearby campuses.\nBooths sit along one main hall with power and seating included.',
        booths: booths('e1', [['Food and beverage 3x3', 750000, 6, 1], ['Merchandise 2x2', 450000, 8, 0], ['Brand activation 4x4', 2500000, 2, 0]]) },
      { id: 'e2', ownerId: 'u1', name: 'Sunday Night Market', category: 'Bazaar', date: inDays(5), city: 'Surabaya', venue: 'Taman Kota Ground', audience: 800,
        description: 'A weekly open-air night market for food, crafts, and live acoustic sets. Good for first-time sellers.',
        booths: booths('e2', [['Food cart', 300000, 10, 0], ['Craft table', 200000, 6, 0]]) },
      { id: 'e3', ownerId: 'u2', name: 'Jakarta Startup and MSME Fair', category: 'Exhibition', date: inDays(20), city: 'Jakarta', venue: 'Convention Hall B', audience: 5000,
        description: 'Three days of pitches, product showcases, and buyer meetings. Booths come with two exhibitor passes.',
        booths: booths('e3', [['Standard booth 3x3', 3500000, 12, 1], ['Premium corner 6x3', 8000000, 4, 0]]) },
      { id: 'e4', ownerId: 'u3', name: 'Bandung Art and Zine Fest', category: 'Music & arts', date: inDays(9), city: 'Bandung', venue: 'Gedung Seni Kota', audience: 1200,
        description: 'Independent artists, zine makers, and small record labels in one building, with an evening showcase.',
        booths: booths('e4', [['Table 2x1', 250000, 20, 0], ['Wall space', 400000, 6, 0]]) },
      { id: 'e5', ownerId: 'u2', name: 'Malang Run and Wellness Day', category: 'Sports', date: inDays(30), city: 'Malang', venue: 'Alun-Alun Tugu', audience: 2000,
        description: 'A 5K fun run followed by a wellness fair. Healthy food, sportswear, and gear brands are welcome.',
        booths: booths('e5', [['Food stall 3x2', 500000, 8, 0], ['Gear display 3x3', 900000, 5, 0]]) },
      { id: 'e6', ownerId: 'u3', name: 'Yogyakarta Culture Week', category: 'Community', date: inDays(16), city: 'Yogyakarta', venue: 'Pelataran Kampung Budaya', audience: 2500,
        description: 'Seven evenings of traditional performances with a craft and food market around the stage.',
        booths: booths('e6', [['Craft stall', 350000, 14, 0], ['Food stall', 450000, 10, 0]]) }
    ];
    const offers = [
      { id: 'o1', ownerId: 'u6', title: 'Campus event sponsorship', type: 'Financial', min: 5000000, max: 20000000, deadline: inDays(25),
        benefits: 'Your logo on the stage backdrop and printed materials, three social media mentions, and a free booth.',
        requirements: 'At least 1,000 expected visitors, mostly aged 18 to 25.\nA short proposal with a budget breakdown.' },
      { id: 'o2', ownerId: 'u4', title: 'Iced coffee for committee crews', type: 'Product', min: 500000, max: 2000000, deadline: inDays(14),
        benefits: 'Logo mention at the coffee station and one thank-you post on our page.',
        requirements: 'Events in Surabaya with 500 or more visitors.' },
      { id: 'o3', ownerId: 'u5', title: 'Snack packs for goodie bags', type: 'Product', min: 1000000, max: 3000000, deadline: inDays(21),
        benefits: 'We supply up to 1,000 snack packs. In return we ask for our brand on the goodie bag insert.',
        requirements: 'A goodie bag handed out at entry.\nEvents in East Java.' },
      { id: 'o4', ownerId: 'u7', title: 'Social media shoutout package', type: 'Media partnership', min: 750000, max: 1500000, deadline: inDays(18),
        benefits: 'We post about your event on our franchise accounts, reaching about 40,000 followers.',
        requirements: 'Food, music, or community events in Bandung.' },
      { id: 'o5', ownerId: 'u6', title: 'Free event Wi-Fi hotspot', type: 'Service', min: 2000000, max: 6000000, deadline: inDays(28),
        benefits: 'We set up and run Wi-Fi for the whole venue, with our brand on the login page.',
        requirements: 'Indoor or covered venue.\nInstallation access the day before.' }
    ];
    const boothApps = [
      { id: 'a1', eventId: 'e1', boothId: 'e1-1', businessId: 'u4', message: 'We sell home-style snacks and iced coffee. We can bring our own cart and power plug.', status: 'accepted', created: Date.now() - 6e5 },
      { id: 'a2', eventId: 'e2', boothId: 'e2-1', businessId: 'u4', message: 'Our cart fits the food cart size. We would like to join the first night.', status: 'pending', created: Date.now() - 5e5 },
      { id: 'a3', eventId: 'e1', boothId: 'e1-2', businessId: 'u5', message: 'Nusa Snacks would like to sell and sample our products. We bring our own table.', status: 'pending', created: Date.now() - 4e5 },
      { id: 'a4', eventId: 'e1', boothId: 'e1-3', businessId: 'u6', message: 'We want a larger booth to run a live SIM and Wi-Fi demo for students.', status: 'pending', created: Date.now() - 3e5 },
      { id: 'a5', eventId: 'e3', boothId: 'e3-1', businessId: 'u7', message: 'FreshBite is opening a Jakarta outlet and wants to meet local buyers.', status: 'accepted', created: Date.now() - 2e5 },
      { id: 'a6', eventId: 'e4', boothId: 'e4-1', businessId: 'u5', message: 'We would like a table for snack tasting.', status: 'rejected', created: Date.now() - 1e5 }
    ];
    const sponsorApps = [
      { id: 's1', offerId: 'o1', organizerId: 'u1', eventId: 'e1', message: 'Campus Creative Expo expects 1,500 visitors from five campuses. We can place your logo on the main stage and in our program.', status: 'pending', created: Date.now() - 4e5 },
      { id: 's2', offerId: 'o2', organizerId: 'u1', eventId: 'e2', message: 'Our crew of 25 volunteers works through the night. Coffee would help a lot, and we will thank you on stage.', status: 'accepted', created: Date.now() - 3e5 }
    ];
    return { users, events, offers, boothApps, sponsorApps };
  }

  let db = load();
  function load() {
    try { const raw = store.get(KEY); if (raw) { const d = JSON.parse(raw); if (d && d.users) return d; } } catch (_) { /* fall through */ }
    const d = seed(); store.set(KEY, JSON.stringify(d)); return d;
  }
  const save = () => store.set(KEY, JSON.stringify(db));

  /* ======================= lookups ======================= */
  const userById = id => db.users.find(u => u.id === id);
  const eventById = id => db.events.find(e => e.id === id);
  const offerById = id => db.offers.find(o => o.id === id);
  const currentUser = () => { const id = store.get(SESSION_KEY); return id ? userById(id) : null; };
  const slotsTotal = e => e.booths.reduce((n, b) => n + b.slots, 0);
  const slotsTaken = e => e.booths.reduce((n, b) => n + b.taken, 0);
  const slotsOpen = e => slotsTotal(e) - slotsTaken(e);
  const minPrice = e => Math.min(...e.booths.map(b => b.price));
  const upcomingEvents = () => db.events.filter(e => e.date >= today()).sort((a, b) => a.date.localeCompare(b.date));
  const openOffers = () => db.offers.filter(o => o.deadline >= today()).sort((a, b) => a.deadline.localeCompare(b.deadline));
  const cityPos = c => CITIES[c] || null;
  // const upcomingEvents = () => db.events.filter(e => e.date >= today() && !(window.TT_hidden && window.TT_hidden(e))).sort(...)  // sort tetap seperti aslinya
  // const openOffers = () => db.offers.filter(o => o.deadline >= today() && !(window.TT_hidden && window.TT_hidden(o))).sort(...)

  /* ======================= view helpers ======================= */
  const chip = s => `<span class="chip ${esc(s)}">${s === 'pending' ? 'Pending' : s === 'accepted' ? 'Accepted' : 'Rejected'}</span>`;

  function slotStrip(e, opts = {}) {
    const total = slotsTotal(e), taken = slotsTaken(e);
    const max = opts.max || 16;
    const n = Math.min(total, max);
    const tn = total > max ? Math.round(taken / total * n) : taken;
    let h = '';
    for (let i = 0; i < n; i++) {
      const d = opts.delay != null ? ` style="--d:${opts.delay + i * 22}ms"` : '';
      h += `<i class="${i < tn ? 't' : 'o'}"${d}></i>`;
    }
    return `<span class="slots" role="img" aria-label="${slotsOpen(e)} of ${total} booths open">${h}</span>`;
  }
  function boothSquares(b) {
    let h = '';
    for (let i = 0; i < b.slots; i++) h += `<i class="${i < b.taken ? 't' : 'o'}"></i>`;
    return `<span class="slots big" role="img" aria-label="${b.slots - b.taken} of ${b.slots} open">${h}</span>`;
  }
  const legend = () => `<div class="legend"><span><i></i>Open</span><span><i class="t"></i>Taken</span></div>`;

  const field = (label, input, hint) => `<label class="field"><span>${label}</span>${input}${hint ? `<small>${hint}</small>` : ''}</label>`;
  const options = (list, sel, placeholder) =>
    (placeholder ? `<option value="">${esc(placeholder)}</option>` : '') +
    list.map(v => `<option value="${esc(v)}"${v === sel ? ' selected' : ''}>${esc(v)}</option>`).join('');

  function toast(msg, type = '') {
    const el = document.createElement('div');
    el.className = 'toast' + (type ? ' ' + type : '');
    el.textContent = msg;
    $('#toasts').appendChild(el);
    setTimeout(() => el.remove(), 4200);
  }
  function showError(form, msg) {
    const box = $('.form-error', form);
    if (box) { box.textContent = msg; box.hidden = false; box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  }

  /* ======================= router ======================= */
  function parseHash() {
    const raw = location.hash.replace(/^#/, '') || '/';
    const [path, qs] = raw.split('?');
    return { path, parts: path.split('/').filter(Boolean), query: new URLSearchParams(qs || '') };
  }
  const go = h => { location.hash = h; };
  let lastPath = null;

  function render() {
    const { path, parts, query } = parseHash();
    const u = currentUser();
    const [a, b] = parts;
    const needLogin = (role) => {
      if (!u) { go('#/login?next=' + encodeURIComponent(path)); return true; }
      if (role && u.role !== role) { go('#/dashboard'); return true; }
      return false;
    };

    let html;
    if (!a) html = viewHome();
    else if (a === 'events') html = b ? viewEvent(b) : viewEvents();
    else if (a === 'offers') html = b ? viewOffer(b) : viewOffers();
    else if (a === 'login') html = viewLogin(query);
    else if (a === 'register') html = viewRegister(query);
    else if (a === 'dashboard') { if (needLogin()) return; html = viewDashboard(u); }
    else if (a === 'new-event') { if (needLogin('organizer')) return; html = viewNewEvent(); }
    else if (a === 'new-offer') { if (needLogin('business')) return; html = viewNewOffer(); }
    // else if (window.TT_routes && window.TT_routes[a]) { html = window.TT_routes[a](parts, query, u); if (html === false) return; }
    else html = view404();

    $('#main').innerHTML = html;
    renderNav(path);
    $('#site-header').classList.remove('open');
    $('.nav-toggle').setAttribute('aria-expanded', 'false');
    if (a === 'events' && !b) renderEventResults();
    if (a === 'offers' && !b) renderOfferResults();
    document.title = pageTitle(a, b);
    if (lastPath !== path) { window.scrollTo(0, 0); $('#main').focus({ preventScroll: true }); }
    lastPath = path;
    // if (window.TT_after) window.TT_after(path, u);
  }
  function pageTitle(a, b) {
    const base = 'Titik Temu';
    if (a === 'events' && b) return (eventById(b)?.name || 'Event') + ' | ' + base;
    if (a === 'offers' && b) return (offerById(b)?.title || 'Offer') + ' | ' + base;
    const map = { events: 'Events', offers: 'Sponsorship offers', login: 'Log in', register: 'Join', dashboard: 'Dashboard', 'new-event': 'Publish an event', 'new-offer': 'Post a sponsorship offer' };
    return map[a] ? map[a] + ' | ' + base : base;
  }

  function renderNav(path) {
    const u = currentUser();
    const link = (href, label, active) => `<a href="${href}"${active ? ' aria-current="page"' : ''}>${label}</a>`;
    let h = link('#/events', 'Events', path.startsWith('/events')) + link('#/offers', 'Sponsorship offers', path.startsWith('/offers'));
    if (u) {
      h += link('#/dashboard', 'Dashboard', path === '/dashboard');
      h += u.role === 'organizer'
        ? `<a class="btn btn-primary btn-sm" href="#/new-event">Publish event</a>`
        : `<a class="btn btn-primary btn-sm" href="#/new-offer">Post offer</a>`;
      h += `<span class="user-chip"><b aria-hidden="true">${esc(initial(u.org))}</b><span>${esc(u.org)}</span></span>`;
      h += `<button class="link-btn" type="button" data-action="logout">Log out</button>`;
    } else {
      h += link('#/login', 'Log in', path === '/login') + `<a class="btn btn-primary btn-sm" href="#/register">Join free</a>`;
    }
    $('#nav').innerHTML = h;
  }

  /* ======================= views: home ======================= */
  function viewHome() {
    const ups = upcomingEvents();
    const board = ups.slice(0, 5);
    const offers = openOffers();
    const totalOpen = ups.reduce((n, e) => n + slotsOpen(e), 0);
    return `
    <section class="hero">
      <div class="wrap">
        <div>
          <h1>Fill every booth. Find every sponsor.</h1>
          <p class="lede">Organizers publish an event and review booth applications. Businesses find events near them and post sponsorship offers. Nobody has to message one by one.</p>
          <div class="cta">
            <a class="btn btn-primary" href="#/events">Find events near you</a>
            <a class="btn btn-line" href="#/offers">Browse sponsorship offers</a>
          </div>
          <p class="tally"><b>${plural(ups.length, 'upcoming event')}</b> with <b>${plural(totalOpen, 'open booth')}</b>, and <b>${plural(offers.length, 'sponsorship offer')}</b> waiting for applicants.</p>
        </div>
        <div class="board">
          <h2>Open booths right now</h2>
          <p>Soonest events first. Pick one to see the booths.</p>
          ${board.map((e, i) => `
            <a class="board-row" href="#/events/${esc(e.id)}">
              <div class="top"><span class="bn">${esc(e.name)}</span><span class="open-n">${slotsOpen(e)} open</span></div>
              ${slotStrip(e, { max: 20, delay: i * 140 })}
              <span class="sub">${esc(e.city)}, ${fmtDate(e.date)}</span>
            </a>`).join('') || '<p>No upcoming events yet.</p>'}
          ${legend()}
        </div>
      </div>
    </section>

    <section class="section">
      <div class="wrap">
        <div class="head"><div><h2>How it works</h2><p>Pick the side that fits you. Both sides use the same account type with a different role.</p></div></div>
        <div class="paths">
          <div class="path">
            <h3>If you run an event</h3>
            <ol>
              <li>Publish your event with its date, location, and booth types.</li>
              <li>Accept or reject the booth applications that come in.</li>
              <li>Browse sponsorship offers and apply with the event that fits.</li>
            </ol>
          </div>
          <div class="path alt">
            <h3>If you run a business</h3>
            <ol>
              <li>Search events near you and open the ones with free booths.</li>
              <li>Apply for a booth and wait for the organizer's decision.</li>
              <li>Post a sponsorship offer and review the organizers who apply.</li>
            </ol>
          </div>
        </div>
      </div>
    </section>

    <section class="section tight">
      <div class="wrap">
        <div class="head"><h2>Newest sponsorship offers</h2><a href="#/offers">See all offers</a></div>
        <div class="listing">${offers.slice(0, 3).map(offerRow).join('') || '<div class="empty"><h3>No open offers</h3><p>Businesses can post the first one.</p></div>'}</div>
      </div>
    </section>`;
  }

  /* ======================= views: events ======================= */
  const evFilter = { q: '', cat: '', city: '', radius: '', sort: 'soonest' };
  let userPos = null;
  const refPos = () => (evFilter.city ? cityPos(evFilter.city) : userPos);

  function viewEvents() {
    return `
    <section class="section">
      <div class="wrap">
        <div class="head"><div><h1 style="font-size:clamp(2rem,4vw,3rem)">Events</h1><p>Find events with open booths. Use your location or pick a city to see what is nearby.</p></div></div>
        <form class="filters" role="search" aria-label="Filter events" onsubmit="return false">
          ${field('Search', `<input type="search" data-filter="q" value="${esc(evFilter.q)}" placeholder="Event, organizer, or place">`)}
          ${field('Category', `<select data-filter="cat">${options(EVENT_CATEGORIES, evFilter.cat, 'All categories')}</select>`)}
          ${field('City', `<select data-filter="city">${options(Object.keys(CITIES), evFilter.city, 'All cities')}</select>`)}
          ${field('Within', `<select data-filter="radius">${[['', 'Any distance'], ['25', '25 km'], ['50', '50 km'], ['100', '100 km'], ['300', '300 km']].map(([v, l]) => `<option value="${v}"${evFilter.radius === v ? ' selected' : ''}>${l}</option>`).join('')}</select>`)}
          ${field('Sort by', `<select data-filter="sort">${[['soonest', 'Soonest'], ['nearest', 'Nearest'], ['cheapest', 'Lowest booth price']].map(([v, l]) => `<option value="${v}"${evFilter.sort === v ? ' selected' : ''}>${l}</option>`).join('')}</select>`)}
          <button type="button" class="btn btn-accent" data-action="near-me">Use my location</button>
        </form>
        <div id="ev-results"></div>
      </div>
    </section>`;
  }

  function filteredEvents() {
    const q = evFilter.q.trim().toLowerCase();
    const ref = refPos();
    let list = upcomingEvents().map(e => ({ e, km: ref ? distanceKm(ref, cityPos(e.city)) : null }));
    if (q) list = list.filter(({ e }) => [e.name, e.city, e.venue, e.description, userById(e.ownerId)?.org].join(' ').toLowerCase().includes(q));
    if (evFilter.cat) list = list.filter(({ e }) => e.category === evFilter.cat);
    if (evFilter.radius && ref) list = list.filter(x => x.km <= Number(evFilter.radius));
    else if (evFilter.city) list = list.filter(({ e }) => e.city === evFilter.city);
    if (evFilter.sort === 'nearest' && ref) list.sort((a, b) => a.km - b.km);
    else if (evFilter.sort === 'cheapest') list.sort((a, b) => minPrice(a.e) - minPrice(b.e));
    else list.sort((a, b) => a.e.date.localeCompare(b.e.date));
    return list;
  }

  function renderEventResults() {
    const box = $('#ev-results'); if (!box) return;
    const list = filteredEvents();
    const note = evFilter.radius && !refPos() ? 'Pick a city or use your location to apply the distance filter.'
      : userPos && !evFilter.city ? 'Distances are measured from your location.'
      : (evFilter.city ? `Distances are measured from ${esc(evFilter.city)}.` : '');
    box.innerHTML = list.length
      ? `<p class="results-note">${plural(list.length, 'event')} found. ${note}</p><div class="listing">${list.map(({ e, km }) => eventRow(e, km)).join('')}</div>`
      : `<div class="empty"><h3>No events match these filters</h3><p>Try a wider distance or clear the search. You can also <a href="#/offers">browse sponsorship offers</a> instead.</p></div>`;
  }

  function eventRow(e, km) {
    const dp = dayParts(e.date), owner = userById(e.ownerId);
    return `
    <article class="ev-row">
      <div class="ev-date" aria-label="${fmtDate(e.date)}"><b>${dp.d}</b><span>${dp.m}</span></div>
      <div>
        <h3><a href="#/events/${esc(e.id)}">${esc(e.name)}</a></h3>
        <p class="ev-meta"><span>${esc(e.city)}, ${esc(e.venue)}</span><span>${esc(e.category)}</span><span>By ${esc(owner?.org || 'Unknown')}</span></p>
      </div>
      <div class="ev-slots">${slotStrip(e)}<p>${slotsOpen(e)} of ${slotsTotal(e)} booths open</p></div>
      <div class="ev-price">From ${idr(minPrice(e))}${km != null ? `<small>${Math.round(km)} km away</small>` : ''}</div>
    </article>`;
  }

  function viewEvent(id) {
    const e = eventById(id);
    if (!e) return view404();
    const u = currentUser(), owner = userById(e.ownerId), dp = dayParts(e.date);
    const past = e.date < today();
    return `
    <section class="page-head">
      <div class="wrap">
        <a class="back" href="#/events">Back to all events</a>
        <div class="row">
          <div class="ev-date"><b>${dp.d}</b><span>${dp.m}</span></div>
          <div>
            <h1>${esc(e.name)}</h1>
            <p class="meta"><span>${esc(e.city)}, ${esc(e.venue)}</span><span>${esc(e.category)}</span><span>${fmtDate(e.date)}</span></p>
          </div>
        </div>
      </div>
    </section>
    <div class="wrap detail">
      <div>
        <section>
          <h2>About this event</h2>
          <p class="long">${esc(e.description)}</p>
          <dl class="facts">
            <dt>Date</dt><dd>${fmtDate(e.date)}${past ? ' (finished)' : ''}</dd>
            <dt>Location</dt><dd>${esc(e.venue)}, ${esc(e.city)}</dd>
            <dt>Expected visitors</dt><dd>${Number(e.audience).toLocaleString('id-ID')}</dd>
            <dt>Organizer</dt><dd>${esc(owner?.org)} (${esc(owner?.kind)})</dd>
          </dl>
        </section>
        <section>
          <h2>Booths</h2>
          ${legend()}
          <div style="height:12px"></div>
          ${e.booths.map(b => `
            <div class="booth">
              <div class="top"><h3>${esc(b.type)}</h3><span class="price">${idr(b.price)}</span></div>
              ${boothSquares(b)}
              <p>${b.slots - b.taken === 0 ? 'Full' : `${b.slots - b.taken} of ${b.slots} open`}</p>
            </div>`).join('')}
        </section>
      </div>
      <aside class="aside"><div class="panel ink">${boothPanel(e, u, past)}</div></aside>
    </div>`;
  }

  function boothPanel(e, u, past) {
    const next = encodeURIComponent('/events/' + e.id);
    if (!u) return `<h2>Apply for a booth</h2><p class="hint">Log in with a business account to apply.</p>
      <div class="stack"><a class="btn btn-primary btn-block" href="#/login?next=${next}">Log in</a><a class="btn btn-line btn-block" href="#/register?next=${next}">Join free</a></div>`;
    if (u.id === e.ownerId) return `<h2>Your event</h2><p class="hint">Review booth applications for this event on your dashboard.</p><a class="btn btn-primary btn-block" href="#/dashboard">Open dashboard</a>`;
    if (u.role === 'organizer') return `<h2>Booths are for businesses</h2><p class="hint">Organizers can look for sponsors instead.</p><a class="btn btn-primary btn-block" href="#/offers">Browse sponsorship offers</a>`;
    const mine = db.boothApps.filter(a => a.eventId === e.id && a.businessId === u.id);
    const mineHtml = mine.length ? `<ul class="mine">${mine.map(a => `<li><span>${esc(e.booths.find(b => b.id === a.boothId)?.type)}</span>${chip(a.status)}</li>`).join('')}</ul>` : '';
    if (past) return `<h2>Applications closed</h2><p class="hint">This event has finished.</p>${mineHtml}`;
    const blocked = new Set(mine.filter(a => a.status !== 'rejected').map(a => a.boothId));
    const avail = e.booths.filter(b => b.taken < b.slots && !blocked.has(b.id));
    return `<h2>Apply for a booth</h2>
      ${mineHtml}
      ${avail.length ? `<form class="form" data-form="apply-booth" data-event="${esc(e.id)}" novalidate>
        ${field('Booth type', `<select name="booth">${avail.map(b => `<option value="${esc(b.id)}">${esc(b.type)}, ${idr(b.price)}</option>`).join('')}</select>`)}
        ${field('Message to the organizer', `<textarea name="message" placeholder="What will you sell or show? Any setup needs?"></textarea>`, 'At least 10 characters.')}
        <p class="form-error" role="alert" hidden></p>
        <button class="btn btn-primary btn-block" type="submit">Apply for booth</button>
      </form>` : `<p class="hint">${e.booths.every(b => b.taken >= b.slots) ? 'Every booth is taken.' : 'You already applied for the open booth types.'}</p>`}`;
  }

  /* ======================= views: offers ======================= */
  const ofFilter = { q: '', type: '', budget: '' };

  function viewOffers() {
    return `
    <section class="section">
      <div class="wrap">
        <div class="head"><div><h1 style="font-size:clamp(2rem,4vw,3rem)">Sponsorship offers</h1><p>Brands and MSMEs say what they can give. Organizers apply with the event that fits.</p></div></div>
        <form class="filters offer" role="search" aria-label="Filter offers" onsubmit="return false">
          ${field('Search', `<input type="search" data-ofilter="q" value="${esc(ofFilter.q)}" placeholder="Offer or business name">`)}
          ${field('Type', `<select data-ofilter="type">${options(SPONSOR_TYPES, ofFilter.type, 'All types')}</select>`)}
          ${field('Budget up to at least', `<select data-ofilter="budget">${[['', 'Any budget'], ['1000000', 'Rp 1 million'], ['5000000', 'Rp 5 million'], ['10000000', 'Rp 10 million']].map(([v, l]) => `<option value="${v}"${ofFilter.budget === v ? ' selected' : ''}>${l}</option>`).join('')}</select>`)}
          <div></div>
        </form>
        <div id="of-results"></div>
      </div>
    </section>`;
  }

  function renderOfferResults() {
    const box = $('#of-results'); if (!box) return;
    const q = ofFilter.q.trim().toLowerCase();
    let list = openOffers();
    if (q) list = list.filter(o => [o.title, o.benefits, userById(o.ownerId)?.org].join(' ').toLowerCase().includes(q));
    if (ofFilter.type) list = list.filter(o => o.type === ofFilter.type);
    if (ofFilter.budget) list = list.filter(o => o.max >= Number(ofFilter.budget));
    box.innerHTML = list.length
      ? `<p class="results-note">${plural(list.length, 'offer')} open.</p><div class="listing">${list.map(offerRow).join('')}</div>`
      : `<div class="empty"><h3>No offers match these filters</h3><p>Clear a filter to see more, or check back soon. Businesses post new offers every week.</p></div>`;
  }

  function offerRow(o) {
    const owner = userById(o.ownerId);
    return `
    <article class="of-row">
      <div><span class="tag${o.type === 'Financial' ? '' : ' marigold'}">${esc(o.type)}</span></div>
      <div>
        <h3><a href="#/offers/${esc(o.id)}">${esc(o.title)}</a></h3>
        <p class="sub">${esc(owner?.org)}, ${esc(owner?.kind)}, ${esc(owner?.city)}</p>
      </div>
      <div class="of-side">${budgetRange(o.min, o.max)}<small>Apply by ${fmtDate(o.deadline)}</small></div>
    </article>`;
  }

  function viewOffer(id) {
    const o = offerById(id);
    if (!o) return view404();
    const u = currentUser(), owner = userById(o.ownerId);
    const closed = o.deadline < today();
    return `
    <section class="page-head">
      <div class="wrap">
        <a class="back" href="#/offers">Back to all offers</a>
        <p style="margin:0 0 10px"><span class="tag${o.type === 'Financial' ? '' : ' marigold'}">${esc(o.type)}</span></p>
        <h1>${esc(o.title)}</h1>
        <p class="meta" style="margin-top:10px"><span>${esc(owner?.org)}, ${esc(owner?.kind)}</span><span>${esc(owner?.city)}</span></p>
      </div>
    </section>
    <div class="wrap detail">
      <div>
        <section>
          <h2>What the sponsor offers</h2>
          <p class="long">${esc(o.benefits)}</p>
          <dl class="facts">
            <dt>Sponsorship type</dt><dd>${esc(o.type)}</dd>
            <dt>Budget range</dt><dd>${budgetRange(o.min, o.max)}</dd>
            <dt>Apply by</dt><dd>${fmtDate(o.deadline)}${closed ? ' (closed)' : ''}</dd>
          </dl>
        </section>
        <section>
          <h2>What the sponsor asks for</h2>
          <p class="long">${esc(o.requirements)}</p>
        </section>
      </div>
      <aside class="aside"><div class="panel ink">${offerPanel(o, u, closed)}</div></aside>
    </div>`;
  }

  function offerPanel(o, u, closed) {
    const next = encodeURIComponent('/offers/' + o.id);
    if (!u) return `<h2>Apply as an organizer</h2><p class="hint">Log in with an organizer account to apply.</p>
      <div class="stack"><a class="btn btn-primary btn-block" href="#/login?next=${next}">Log in</a><a class="btn btn-line btn-block" href="#/register?next=${next}">Join free</a></div>`;
    if (u.id === o.ownerId) return `<h2>Your offer</h2><p class="hint">Review applications for this offer on your dashboard.</p><a class="btn btn-primary btn-block" href="#/dashboard">Open dashboard</a>`;
    if (u.role === 'business') return `<h2>Offers are applied to by organizers</h2><p class="hint">Businesses can look for events with open booths.</p><a class="btn btn-primary btn-block" href="#/events">Find events</a>`;
    const mine = db.sponsorApps.filter(a => a.offerId === o.id && a.organizerId === u.id);
    const mineHtml = mine.length ? `<ul class="mine">${mine.map(a => `<li><span>${esc(eventById(a.eventId)?.name)}</span>${chip(a.status)}</li>`).join('')}</ul>` : '';
    if (closed) return `<h2>Applications closed</h2><p class="hint">The deadline has passed.</p>${mineHtml}`;
    const taken = new Set(mine.filter(a => a.status !== 'rejected').map(a => a.eventId));
    const evs = upcomingEvents().filter(e => e.ownerId === u.id && !taken.has(e.id));
    if (!evs.length) return `<h2>Apply with an event</h2>${mineHtml}<p class="hint">${taken.size ? 'You applied with all your upcoming events.' : 'You need a published event to apply.'}</p><a class="btn btn-primary btn-block" href="#/new-event">Publish an event</a>`;
    return `<h2>Apply with an event</h2>${mineHtml}
      <form class="form" data-form="apply-sponsor" data-offer="${esc(o.id)}" novalidate>
        ${field('Your event', `<select name="event">${evs.map(e => `<option value="${esc(e.id)}">${esc(e.name)}, ${fmtDate(e.date)}</option>`).join('')}</select>`)}
        ${field('Message to the sponsor', `<textarea name="message" placeholder="Who attends, and what will the sponsor get in return?"></textarea>`, 'At least 20 characters.')}
        <p class="form-error" role="alert" hidden></p>
        <button class="btn btn-primary btn-block" type="submit">Apply for sponsorship</button>
      </form>`;
  }

  /* ======================= views: auth ======================= */
  const demoBox = () => `
    <div class="demo-box">
      <p><b>Trying the prototype?</b> Fill in a demo account.</p>
      <div class="row">
        <button type="button" class="link-btn" data-action="fill-demo" data-email="organizer@demo.com">Organizer demo</button>
        <button type="button" class="link-btn" data-action="fill-demo" data-email="business@demo.com">Business demo</button>
      </div>
    </div>`;

  function viewLogin(q) {
    const next = q.get('next') || '';
    return `
    <section class="section"><div class="narrow">
      <div class="panel ink">
        <h1 style="font-size:2rem;margin-bottom:6px">Log in</h1>
        <p style="color:var(--ink-2)">No account yet? <a href="#/register${next ? '?next=' + encodeURIComponent(next) : ''}">Join free</a>.</p>
        <form class="form" data-form="login" data-next="${esc(next)}" novalidate>
          ${field('Email', `<input type="email" name="email" autocomplete="email" required>`)}
          ${field('Password', `<input type="password" name="password" autocomplete="current-password" required>`)}
          <p class="form-error" role="alert" hidden></p>
          <button class="btn btn-primary btn-block" type="submit">Log in</button>
        </form>
        ${demoBox()}
      </div>
    </div></section>`;
  }

  function viewRegister(q) {
    const next = q.get('next') || '';
    return `
    <section class="section"><div class="narrow">
      <div class="panel ink">
        <h1 style="font-size:2rem;margin-bottom:6px">Join Titik Temu</h1>
        <p style="color:var(--ink-2)">Already have an account? <a href="#/login${next ? '?next=' + encodeURIComponent(next) : ''}">Log in</a>.</p>
        <form class="form" data-form="register" data-next="${esc(next)}" novalidate>
          <fieldset class="role-pick">
            <legend>I am joining as</legend>
            <label><input type="radio" name="role" value="organizer" checked><span class="opt"><b>An event organizer</b><small>I publish events and look for sponsors.</small></span></label>
            <label><input type="radio" name="role" value="business"><span class="opt"><b>A business</b><small>I look for booths and offer sponsorship.</small></span></label>
          </fieldset>
          <div class="two">
            ${field('Your name', `<input name="name" autocomplete="name">`)}
            ${field('<span id="org-label">Organization name</span>', `<input name="org" autocomplete="organization">`)}
          </div>
          <div class="two">
            ${field('Type', `<select name="kind" id="kind-select">${options(ORGANIZER_KINDS)}</select>`)}
            ${field('City', `<select name="city">${options(Object.keys(CITIES), '', 'Choose a city')}</select>`)}
          </div>
          ${field('Email', `<input type="email" name="email" autocomplete="email">`)}
          <div class="two">
            ${field('Password', `<input type="password" name="password" autocomplete="new-password">`, 'At least 6 characters.')}
            ${field('Confirm password', `<input type="password" name="confirm" autocomplete="new-password">`)}
          </div>
          <p class="form-error" role="alert" hidden></p>
          <button class="btn btn-primary btn-block" type="submit">Create account</button>
        </form>
      </div>
    </div></section>`;
  }

  /* ======================= views: dashboard ======================= */
  function viewDashboard(u) { return u.role === 'organizer' ? organizerDash(u) : businessDash(u); }

  const strip = items => `<div class="strip">${items.map(([n, l]) => `<div><b>${n}</b><span>${l}</span></div>`).join('')}</div>`;

  function organizerDash(u) {
    const myEvents = db.events.filter(e => e.ownerId === u.id).sort((a, b) => a.date.localeCompare(b.date));
    const ids = new Set(myEvents.map(e => e.id));
    const incoming = db.boothApps.filter(a => ids.has(a.eventId));
    const sent = db.sponsorApps.filter(a => a.organizerId === u.id);
    return `
    <div class="wrap">
      <div class="dash-head">
        <h1 style="font-size:clamp(1.8rem,3.5vw,2.6rem)">${esc(u.org)}</h1>
        <p>Event organizer in ${esc(u.city)}. Review booth applications and track your sponsorship applications here.</p>
        <div class="dash-actions">
          <a class="btn btn-primary" href="#/new-event">Publish an event</a>
          <a class="btn btn-line" href="#/offers">Browse sponsorship offers</a>
        </div>
      </div>
      ${strip([
        [myEvents.length, 'Events published'],
        [incoming.filter(a => a.status === 'pending').length, 'Booth applications to review'],
        [sent.length, 'Sponsorship applications sent'],
        [sent.filter(a => a.status === 'accepted').length, 'Sponsors confirmed']
      ])}

      <div class="block">
        <h2>My events and booth applications</h2>
        ${myEvents.length ? myEvents.map(e => {
          const apps = db.boothApps.filter(a => a.eventId === e.id).sort((a, b) => b.created - a.created);
          return `
          <section class="manage">
            <header>
              <div><h3><a href="#/events/${esc(e.id)}" style="color:inherit">${esc(e.name)}</a></h3><p class="sub">${fmtDate(e.date)}, ${esc(e.city)}</p></div>
              <div class="count">${slotStrip(e, { max: 30 })}<div>${slotsOpen(e)} of ${slotsTotal(e)} booths open</div></div>
            </header>
            ${apps.length ? `<ul class="apps">${apps.map(a => {
              const biz = userById(a.businessId), b = e.booths.find(x => x.id === a.boothId);
              const full = b && b.taken >= b.slots;
              return `<li class="app">
                <div class="who"><b>${esc(biz?.org)}</b><small>${esc(biz?.kind)}, ${esc(b?.type)}</small></div>
                <p class="msg">${esc(a.message)}</p>
                <div class="act">${a.status === 'pending'
                  ? `<button class="btn btn-ok btn-sm" type="button" data-action="decide-booth" data-id="${esc(a.id)}" data-decision="accepted"${full ? ' disabled title="This booth type is full"' : ''}>Accept</button>
                     <button class="btn btn-no btn-sm" type="button" data-action="decide-booth" data-id="${esc(a.id)}" data-decision="rejected">Reject</button>`
                  : chip(a.status)}</div>
              </li>`;
            }).join('')}</ul>` : `<p class="none">No booth applications yet. Share the event link with businesses to get the first one.</p>`}
          </section>`;
        }).join('') : `<div class="empty"><h3>You have not published an event</h3><p>Publish one to start receiving booth applications.</p><a class="btn btn-primary" href="#/new-event">Publish an event</a></div>`}
      </div>

      <div class="block" style="margin-bottom:64px">
        <h2>My sponsorship applications</h2>
        ${sent.length ? `<section class="manage"><ul class="apps">${sent.sort((a, b) => b.created - a.created).map(a => {
          const o = offerById(a.offerId), ev = eventById(a.eventId), biz = userById(o?.ownerId);
          return `<li class="app plain">
            <div class="who"><b><a href="#/offers/${esc(a.offerId)}">${esc(o?.title)}</a></b><small>${esc(biz?.org)}, ${o ? budgetRange(o.min, o.max) : ''}</small></div>
            <p class="msg">For ${esc(ev?.name)}</p>
            <div class="act">${chip(a.status)}</div>
          </li>`;
        }).join('')}</ul></section>` : `<div class="empty"><h3>No sponsorship applications yet</h3><p>Find an offer that fits one of your events and apply.</p><a class="btn btn-primary" href="#/offers">Browse sponsorship offers</a></div>`}
      </div>
    </div>`;
  }

  function businessDash(u) {
    const myOffers = db.offers.filter(o => o.ownerId === u.id).sort((a, b) => a.deadline.localeCompare(b.deadline));
    const oids = new Set(myOffers.map(o => o.id));
    const incoming = db.sponsorApps.filter(a => oids.has(a.offerId));
    const sent = db.boothApps.filter(a => a.businessId === u.id).sort((a, b) => b.created - a.created);
    return `
    <div class="wrap">
      <div class="dash-head">
        <h1 style="font-size:clamp(1.8rem,3.5vw,2.6rem)">${esc(u.org)}</h1>
        <p>${esc(u.kind)} in ${esc(u.city)}. Track your booth applications and review organizers who apply for your sponsorship.</p>
        <div class="dash-actions">
          <a class="btn btn-primary" href="#/events">Find events near you</a>
          <a class="btn btn-line" href="#/new-offer">Post a sponsorship offer</a>
        </div>
      </div>
      ${strip([
        [sent.length, 'Booth applications sent'],
        [sent.filter(a => a.status === 'accepted').length, 'Booths confirmed'],
        [myOffers.length, 'Sponsorship offers posted'],
        [incoming.filter(a => a.status === 'pending').length, 'Organizer applications to review']
      ])}

      <div class="block">
        <h2>My booth applications</h2>
        ${sent.length ? `<section class="manage"><ul class="apps">${sent.map(a => {
          const e = eventById(a.eventId), b = e?.booths.find(x => x.id === a.boothId);
          return `<li class="app plain">
            <div class="who"><b><a href="#/events/${esc(a.eventId)}">${esc(e?.name)}</a></b><small>${esc(b?.type)}, ${b ? idr(b.price) : ''}</small></div>
            <p class="msg">${e ? fmtDate(e.date) + ', ' + esc(e.city) : ''}</p>
            <div class="act">${chip(a.status)}</div>
          </li>`;
        }).join('')}</ul></section>` : `<div class="empty"><h3>No booth applications yet</h3><p>Find an event with open booths and apply.</p><a class="btn btn-primary" href="#/events">Find events</a></div>`}
      </div>

      <div class="block" style="margin-bottom:64px">
        <h2>My sponsorship offers</h2>
        ${myOffers.length ? myOffers.map(o => {
          const apps = db.sponsorApps.filter(a => a.offerId === o.id).sort((a, b) => b.created - a.created);
          return `
          <section class="manage">
            <header>
              <div><h3><a href="#/offers/${esc(o.id)}" style="color:inherit">${esc(o.title)}</a></h3><p class="sub">${esc(o.type)}, ${budgetRange(o.min, o.max)}</p></div>
              <div class="count">${plural(apps.length, 'application')}<div>${o.deadline < today() ? 'Closed on ' : 'Open until '}${fmtDate(o.deadline)}</div></div>
            </header>
            ${apps.length ? `<ul class="apps">${apps.map(a => {
              const org = userById(a.organizerId), ev = eventById(a.eventId);
              return `<li class="app">
                <div class="who"><b>${esc(org?.org)}</b><small>${esc(org?.kind)}, ${esc(ev?.name)}</small></div>
                <p class="msg">${esc(a.message)}</p>
                <div class="act">${a.status === 'pending'
                  ? `<button class="btn btn-ok btn-sm" type="button" data-action="decide-sponsor" data-id="${esc(a.id)}" data-decision="accepted">Accept</button>
                     <button class="btn btn-no btn-sm" type="button" data-action="decide-sponsor" data-id="${esc(a.id)}" data-decision="rejected">Reject</button>`
                  : chip(a.status)}</div>
              </li>`;
            }).join('')}</ul>` : `<p class="none">No organizers have applied yet.</p>`}
          </section>`;
        }).join('') : `<div class="empty"><h3>You have not posted an offer</h3><p>Describe what you can give, and organizers will apply with their events.</p><a class="btn btn-primary" href="#/new-offer">Post a sponsorship offer</a></div>`}
      </div>
    </div>`;
  }

  /* ======================= views: forms ======================= */
  const boothRow = (b = {}) => `
    <div class="booth-row">
      <input name="btype" aria-label="Booth type" placeholder="Booth type, such as Food stall 3x3" value="${esc(b.type || '')}">
      <input name="bprice" type="number" min="0" step="10000" aria-label="Price in rupiah" placeholder="Price (Rp)" value="${esc(b.price ?? '')}">
      <input name="bslots" type="number" min="1" max="200" aria-label="Number of booths" placeholder="Booths" value="${esc(b.slots ?? '')}">
      <button type="button" class="icon-btn" data-action="remove-booth" aria-label="Remove this booth type">&times;</button>
    </div>`;

  function viewNewEvent() {
    const u = currentUser();
    return `
    <section class="section"><div class="narrow" style="width:min(760px,100% - 40px)">
      <div class="panel ink">
        <h1 style="font-size:2rem;margin-bottom:6px">Publish an event</h1>
        <p style="color:var(--ink-2)">Businesses nearby will see it right away and can apply for the booths you list.</p>
        <form class="form" data-form="new-event" novalidate>
          ${field('Event name', `<input name="name">`)}
          <div class="two">
            ${field('Category', `<select name="category">${options(EVENT_CATEGORIES)}</select>`)}
            ${field('Date', `<input type="date" name="date" min="${today()}">`)}
          </div>
          <div class="two">
            ${field('City', `<select name="city">${options(Object.keys(CITIES), u.city)}</select>`)}
            ${field('Venue', `<input name="venue" placeholder="Hall, ground, or street name">`)}
          </div>
          ${field('Expected visitors', `<input type="number" name="audience" min="1" placeholder="For example 800">`)}
          ${field('Description', `<textarea name="description" placeholder="What is the event, who comes, and what do booths get?"></textarea>`)}
          <fieldset class="group">
            <legend>Booth types</legend>
            <div class="booth-rows" id="booth-rows">${boothRow({ slots: '' })}</div>
            <div><button type="button" class="btn btn-line btn-sm" data-action="add-booth">Add another booth type</button></div>
          </fieldset>
          <p class="form-error" role="alert" hidden></p>
          <button class="btn btn-primary" type="submit">Publish event</button>
        </form>
      </div>
    </div></section>`;
  }

  function viewNewOffer() {
    return `
    <section class="section"><div class="narrow" style="width:min(760px,100% - 40px)">
      <div class="panel ink">
        <h1 style="font-size:2rem;margin-bottom:6px">Post a sponsorship offer</h1>
        <p style="color:var(--ink-2)">Say what you can give and what you expect. Organizers will apply with their events.</p>
        <form class="form" data-form="new-offer" novalidate>
          ${field('Offer title', `<input name="title" placeholder="For example Snack packs for goodie bags">`)}
          <div class="two">
            ${field('Sponsorship type', `<select name="type">${options(SPONSOR_TYPES)}</select>`)}
            ${field('Apply by', `<input type="date" name="deadline" min="${today()}">`)}
          </div>
          <div class="two">
            ${field('Budget from (Rp)', `<input type="number" name="min" min="0" step="100000">`)}
            ${field('Budget up to (Rp)', `<input type="number" name="max" min="0" step="100000">`)}
          </div>
          ${field('What you offer', `<textarea name="benefits" placeholder="What does the organizer receive, and what do you get in return?"></textarea>`)}
          ${field('What you require', `<textarea name="requirements" placeholder="Event size, audience, location, or documents you need."></textarea>`)}
          <p class="form-error" role="alert" hidden></p>
          <button class="btn btn-primary" type="submit">Post offer</button>
        </form>
      </div>
    </div></section>`;
  }

  const view404 = () => `<section class="section"><div class="wrap"><div class="empty"><h1 style="font-size:2.2rem;margin-bottom:10px">Page not found</h1><p>This page does not exist or was removed.</p><a class="btn btn-primary" href="#/events">Browse events</a></div></div></section>`;

  /* ======================= form handlers ======================= */
  const val = (f, n) => (f.elements[n]?.value ?? '').trim();
  const emailOk = s => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);

  const handlers = {
    login(f) {
      const email = val(f, 'email').toLowerCase(), pw = f.elements.password.value;
      if (!email || !pw) return showError(f, 'Enter your email and password.');
      const u = db.users.find(x => x.email === email && x.password === pw);
      if (!u) return showError(f, 'Email or password is not right. Check both, or join if you are new.');
      store.set(SESSION_KEY, u.id);
      toast(`Welcome back, ${u.name.split(' ')[0]}.`);
      go(f.dataset.next ? '#' + f.dataset.next : '#/dashboard');
      render();
    },

    register(f) {
      const d = { role: val(f, 'role'), name: val(f, 'name'), org: val(f, 'org'), kind: val(f, 'kind'), city: val(f, 'city'), email: val(f, 'email').toLowerCase(), pw: f.elements.password.value, confirm: f.elements.confirm.value };
      if (d.name.length < 2) return showError(f, 'Enter your name.');
      if (d.org.length < 2) return showError(f, `Enter your ${d.role === 'business' ? 'business' : 'organization'} name.`);
      if (!d.city) return showError(f, 'Choose the city you are based in.');
      if (!emailOk(d.email)) return showError(f, 'Enter a valid email address, like name@example.com.');
      if (d.pw.length < 6) return showError(f, 'Use a password with at least 6 characters.');
      if (d.pw !== d.confirm) return showError(f, 'The two passwords do not match.');
      if (db.users.some(x => x.email === d.email)) return showError(f, 'This email already has an account. Log in instead.');
      const u = { id: uid('u'), role: d.role, name: d.name, org: d.org, kind: d.kind, city: d.city, email: d.email, password: d.pw };
      db.users.push(u); save();
      store.set(SESSION_KEY, u.id);
      toast('Account created. Welcome to Titik Temu.');
      go(f.dataset.next ? '#' + f.dataset.next : '#/dashboard');
      render();
    },

    'new-event'(f) {
      const u = currentUser();
      const d = { name: val(f, 'name'), category: val(f, 'category'), date: val(f, 'date'), city: val(f, 'city'), venue: val(f, 'venue'), audience: Number(val(f, 'audience')), description: val(f, 'description') };
      if (d.name.length < 3) return showError(f, 'Give the event a name.');
      if (!d.date) return showError(f, 'Pick the event date.');
      if (d.date < today()) return showError(f, 'The date has already passed. Pick today or a later date.');
      if (!d.venue) return showError(f, 'Enter the venue.');
      if (!(d.audience > 0)) return showError(f, 'Enter how many visitors you expect.');
      if (d.description.length < 20) return showError(f, 'Describe the event in at least 20 characters.');
      const rows = $$('.booth-row', f).map(r => ({ type: $('[name=btype]', r).value.trim(), priceRaw: $('[name=bprice]', r).value.trim(), price: Number($('[name=bprice]', r).value), slots: Number($('[name=bslots]', r).value) }));
      if (!rows.length) return showError(f, 'Add at least one booth type.');
      if (rows.some(r => !r.type || !(r.slots >= 1) || r.priceRaw === '' || !(r.price >= 0))) return showError(f, 'Fill in the type, price, and number of booths for every booth row.');
      const id = uid('e');
      db.events.push({ id, ownerId: u.id, ...d, booths: rows.map((r, i) => ({ id: `${id}-${i + 1}`, type: r.type, price: r.price, slots: r.slots, taken: 0 })) });
      save(); toast('Event published. Businesses can now apply for booths.');
      go('#/events/' + id);
    },

    'new-offer'(f) {
      const u = currentUser();
      const d = { title: val(f, 'title'), type: val(f, 'type'), deadline: val(f, 'deadline'), min: Number(val(f, 'min')), max: Number(val(f, 'max')), benefits: val(f, 'benefits'), requirements: val(f, 'requirements') };
      if (d.title.length < 5) return showError(f, 'Give the offer a title of at least 5 characters.');
      if (!d.deadline) return showError(f, 'Pick the application deadline.');
      if (d.deadline < today()) return showError(f, 'The deadline has already passed. Pick today or a later date.');
      if (val(f, 'min') === '' || val(f, 'max') === '') return showError(f, 'Enter both the lowest and highest budget.');
      if (d.max < d.min) return showError(f, 'The highest budget must be at least the lowest budget.');
      if (d.benefits.length < 20) return showError(f, 'Describe what you offer in at least 20 characters.');
      if (d.requirements.length < 10) return showError(f, 'Describe what you require in at least 10 characters.');
      const id = uid('o');
      db.offers.push({ id, ownerId: u.id, ...d });
      save(); toast('Offer posted. Organizers can now apply.');
      go('#/offers/' + id);
    },

    'apply-booth'(f) {
      const u = currentUser(), e = eventById(f.dataset.event);
      const boothId = val(f, 'booth'), message = val(f, 'message');
      const b = e?.booths.find(x => x.id === boothId);
      if (!u || u.role !== 'business' || !e || !b) return showError(f, 'This application cannot be sent. Reload the page and try again.');
      if (message.length < 10) return showError(f, 'Write a message of at least 10 characters.');
      if (b.taken >= b.slots) return showError(f, 'This booth type just filled up. Pick another one.');
      if (db.boothApps.some(a => a.eventId === e.id && a.boothId === boothId && a.businessId === u.id && a.status !== 'rejected')) return showError(f, 'You already applied for this booth type.');
      db.boothApps.push({ id: uid('a'), eventId: e.id, boothId, businessId: u.id, message, status: 'pending', created: Date.now() });
      save(); toast('Application sent. The organizer will review it.');
      render();
    },

    'apply-sponsor'(f) {
      const u = currentUser(), o = offerById(f.dataset.offer);
      const eventId = val(f, 'event'), message = val(f, 'message');
      if (!u || u.role !== 'organizer' || !o || !eventById(eventId)) return showError(f, 'This application cannot be sent. Reload the page and try again.');
      if (message.length < 20) return showError(f, 'Write a message of at least 20 characters.');
      if (db.sponsorApps.some(a => a.offerId === o.id && a.eventId === eventId && a.status !== 'rejected')) return showError(f, 'You already applied to this offer with that event.');
      db.sponsorApps.push({ id: uid('s'), offerId: o.id, organizerId: u.id, eventId, message, status: 'pending', created: Date.now() });
      save(); toast('Application sent. The sponsor will review it.');
      render();
    }
  };

  /* ======================= decisions ======================= */
  function decideBooth(id, decision) {
    const u = currentUser();
    const a = db.boothApps.find(x => x.id === id);
    const e = a && eventById(a.eventId);
    if (!u || !e || e.ownerId !== u.id || a.status !== 'pending') return;
    if (decision === 'accepted') {
      const b = e.booths.find(x => x.id === a.boothId);
      if (!b || b.taken >= b.slots) return toast('That booth type is full. Reject the application or ask the business to pick another type.', 'error');
      b.taken += 1;
    }
    a.status = decision;
    save(); render();
    toast(decision === 'accepted' ? 'Booth application accepted. Open booths updated.' : 'Booth application rejected.');
  }
  function decideSponsor(id, decision) {
    const u = currentUser();
    const a = db.sponsorApps.find(x => x.id === id);
    const o = a && offerById(a.offerId);
    if (!u || !o || o.ownerId !== u.id || a.status !== 'pending') return;
    a.status = decision;
    save(); render();
    toast(decision === 'accepted' ? 'Sponsorship application accepted.' : 'Sponsorship application rejected.');
  }

  /* ======================= events (delegated) ======================= */
  document.addEventListener('click', ev => {
    const el = ev.target.closest('[data-action]');
    if (!el) return;
    const act = el.dataset.action;
    if (act === 'logout') { store.del(SESSION_KEY); toast('You are logged out.'); go('#/'); render(); }
    else if (act === 'toggle-nav') { const h = $('#site-header'); const open = h.classList.toggle('open'); el.setAttribute('aria-expanded', String(open)); }
    else if (act === 'reset-demo') {
      if (confirm('Reset all demo data and log out? Anything you added will be removed.')) { store.del(KEY); store.del(SESSION_KEY); db = load(); toast('Demo data restored.'); go('#/'); render(); }
    }
    else if (act === 'fill-demo') {
      const f = $('form[data-form=login]'); if (!f) return;
      f.elements.email.value = el.dataset.email; f.elements.password.value = 'demo123'; f.elements.password.focus();
    }
    else if (act === 'near-me') {
      if (!navigator.geolocation) return toast('Your browser cannot share location. Pick a city instead.', 'error');
      el.disabled = true; el.textContent = 'Finding you...';
      navigator.geolocation.getCurrentPosition(p => {
        userPos = [p.coords.latitude, p.coords.longitude];
        evFilter.city = ''; evFilter.sort = 'nearest'; evFilter.radius = evFilter.radius || '100';
        render(); toast('Showing events near you.');
      }, () => {
        el.disabled = false; el.textContent = 'Use my location';
        toast('Location is not available. Pick a city instead.', 'error');
      }, { timeout: 8000 });
    }
    else if (act === 'add-booth') { $('#booth-rows').insertAdjacentHTML('beforeend', boothRow()); $$('.booth-row input', $('#booth-rows')).slice(-3)[0].focus(); }
    else if (act === 'remove-booth') { const rows = $$('.booth-row'); if (rows.length > 1) el.closest('.booth-row').remove(); else toast('An event needs at least one booth type.', 'error'); }
    else if (act === 'decide-booth') decideBooth(el.dataset.id, el.dataset.decision);
    else if (act === 'decide-sponsor') decideSponsor(el.dataset.id, el.dataset.decision);
  });

  document.addEventListener('submit', ev => {
    const f = ev.target.closest('form[data-form]');
    if (!f) return;
    ev.preventDefault();
    const h = handlers[f.dataset.form];
    if (h) h(f);
  });

  const onFilter = ev => {
    const t = ev.target;
    if (t.dataset.filter) {
      evFilter[t.dataset.filter] = t.value;
      if (t.dataset.filter === 'city' && t.value) { userPos = null; if (evFilter.sort === 'soonest' && evFilter.radius) evFilter.sort = 'nearest'; }
      renderEventResults();
    } else if (t.dataset.ofilter) {
      ofFilter[t.dataset.ofilter] = t.value;
      renderOfferResults();
    } else if (t.name === 'role' && t.closest('form[data-form=register]')) {
      const biz = t.value === 'business';
      $('#kind-select').innerHTML = options(biz ? BUSINESS_KINDS : ORGANIZER_KINDS);
      $('#org-label').textContent = biz ? 'Business name' : 'Organization name';
    }
  };
  document.addEventListener('input', onFilter);
  document.addEventListener('change', onFilter);
  // window.TT = { db: () => db, save, render, go, toast, esc, field, options, uid, userById, eventById, offerById, currentUser, fmtDate, budgetRange, cities: Object.keys(CITIES) };
  window.addEventListener('hashchange', render);
  render();
})();
