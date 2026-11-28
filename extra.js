/* Titik Temu — add-on (tidak mengubah logika asli app.js).
   Menambah: profile + verifikasi, admin panel, moderasi postingan, tahap seleksi aplikasi
   (shortlist / revisi / feedback / tarik), notifikasi, dan laporan postingan.
   Butuh 4 sambungan kecil di app.js (lihat README-addon.md). */
(() => {
  'use strict';
  const T = window.TT;
  if (!T) { console.warn('Titik Temu add-on: window.TT tidak ditemukan. Cek README-addon.md.'); return; }
  const { esc, field, options, toast, go, save, render } = T;
  const db = () => T.db();
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const LBL = { pending: 'Pending verification', verified: 'Verified', incomplete: 'Profile incomplete', revision: 'Revision requested', rejected: 'Rejected', submitted: 'Under review', published: 'Published', closed: 'Closed', review: 'Under review', shortlisted: 'Shortlisted', withdrawn: 'Withdrawn' };
  const chip = s => `<span class="chip ${esc(s)}">${LBL[s] || esc(s)}</span>`;
  const notice = (t, p, extra = '') => `<div class="notice"><b>${esc(t)}</b><p>${esc(p)}</p>${extra}</div>`;
  const val = (f, n) => (f.elements[n]?.value ?? '').trim();
  const emailOk = s => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
  const verified = u => !!u && u.vstatus === 'verified';
  const hidden = p => !!p.status && p.status !== 'published';
  const admins = () => db().users.filter(u => u.role === 'admin');
  const notify = (to, text) => db().notes.push({ id: T.uid('n'), to, text, t: Date.now() });
  const log = text => db().audit.push({ text, t: Date.now() });
  const orgOf = id => T.userById(id)?.org || 'Unknown';
  const showErr = (f, m) => { const b = $('.form-error', f); if (b) { b.textContent = m; b.hidden = false; b.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } };
  const act = (a, at, label, cls = 'btn-line') => `<button class="btn ${cls} btn-sm" type="button" data-tt="${a}" ${at}>${label}</button>`;

  /* ---------- data setup ---------- */
  (function init() {
    const d = db();
    d.notes ??= []; d.audit ??= []; d.reports ??= [];
    if (!d.tt) {
      d.users.forEach(u => { u.vstatus ??= 'verified'; });
      [...d.events, ...d.offers].forEach(p => { p.status ??= 'published'; });
      d.tt = { init: 1 };
    }
    if (!d.users.some(u => u.role === 'admin')) d.users.push({ id: 'a0', role: 'admin', name: 'Admin Titik Temu', org: 'Titik Temu Admin', kind: 'Admin', city: 'Surabaya', email: 'admin@demo.com', password: 'admin123', vstatus: 'verified' });
    save();
  })();

  function sync() {
    const d = db(); let posts = false, any = false;
    d.users.forEach(u => { if (!u.vstatus) { u.vstatus = 'incomplete'; any = true; } });
    [['event', d.events], ['offer', d.offers]].forEach(([k, l]) => l.forEach(p => {
      if (!p.status) { p.status = 'submitted'; p.note = ''; posts = any = true; admins().forEach(a => notify(a.id, `New ${k} to moderate: ${p.name || p.title}.`)); }
    }));
    if (any) save();
    return posts;
  }

  /* ---------- hooks used by app.js ---------- */
  window.TT_hidden = hidden;
  const gate = u => {
    if (verified(u)) return '';
    const m = { incomplete: ['Complete your profile first', 'Fill in your profile so the admin can verify it. Publishing and applying open after verification.'], pending: ['Verification in progress', 'The admin is checking your profile. You can publish and apply once it is verified.'], revision: ['Revision requested', u.vnote || 'Update your profile and send it again.'], rejected: ['Profile rejected', u.vnote || 'Contact the admin for details.'] }[u.vstatus] || ['Profile not verified', ''];
    return notice(m[0], m[1], ['pending', 'rejected'].includes(u.vstatus) ? '' : '<a class="btn btn-primary btn-sm" href="#/profile" style="margin-top:10px">Open profile</a>');
  };

  window.TT_after = (path, u) => {
    if (u && u.suspended) { try { localStorage.removeItem('titiktemu.session'); } catch (_) { } toast('This account is suspended.', 'error'); go('#/'); render(); return; }
    if (sync()) { render(); return; }
    const [a, b] = path.split('/').filter(Boolean), main = $('#main'), d = db();
    enhanceNav(path, u);
    if (u && u.role === 'admin' && a === 'dashboard') { go('#/admin'); return; }
    const post = (a === 'events' || a === 'offers') && b ? (a === 'events' ? T.eventById : T.offerById)(b) : null;
    if (post && hidden(post) && !(u && (u.id === post.ownerId || u.role === 'admin'))) {
      main.innerHTML = `<section class="section"><div class="wrap"><div class="empty"><h1 style="font-size:2.2rem;margin-bottom:10px">Page not found</h1><p>This page does not exist or is not published yet.</p><a class="btn btn-primary" href="#/events">Browse events</a></div></div></section>`; return;
    }
    const top = [];
    if (u && u.role !== 'admin' && ['dashboard', 'new-event', 'new-offer'].includes(a)) top.push(gate(u));
    if (post && hidden(post) && u && u.id === post.ownerId) top.push(notice(`This post is ${LBL[post.status].toLowerCase()}`, post.note || 'Only you and the admin can see it until it is approved.'));
    if (top.length) main.insertAdjacentHTML('afterbegin', `<div class="wrap" style="padding-top:20px">${top.join('')}</div>`);
    if (post && u && u.role !== 'admin' && u.id !== post.ownerId) {
      const panel = $('.aside .panel'); if (panel) panel.insertAdjacentHTML('beforeend', `<p style="margin:16px 0 0"><button class="link-btn" type="button" data-tt="report" data-kind="${a === 'events' ? 'event' : 'offer'}" data-id="${esc(post.id)}">Report this post</button></p>`);
    }
    if (a === 'dashboard' && u) enhanceDash(u, d);
  };

  function enhanceNav(path, u) {
    const nav = $('#nav'), chipEl = nav && $('.user-chip', nav); if (!u || !chipEl) return;
    const mk = (h, t) => { const el = document.createElement('a'); el.href = h; el.textContent = t; if ('#' + path === h) el.setAttribute('aria-current', 'page'); return el; };
    if (u.role === 'admin') { $$('a.btn-primary', nav).forEach(x => x.remove()); $('a[href="#/dashboard"]', nav)?.remove(); chipEl.before(mk('#/admin', 'Admin panel')); }
    else chipEl.before(mk('#/profile', 'Profile'));
  }

  /* ---------- dashboard enhancements ---------- */
  function enhanceDash(u, d) {
    $$('.manage > header h3 a').forEach(el => {
      const m = (el.getAttribute('href') || '').match(/#\/(events|offers)\/(.+)/); if (!m) return;
      const p = (m[1] === 'events' ? T.eventById : T.offerById)(m[2]); if (p?.status) el.insertAdjacentHTML('afterend', ` ${chip(p.status)}${p.note ? `<br><small>Admin: ${esc(p.note)}</small>` : ''}`);
    });
    const notes = d.notes.filter(n => n.to === u.id).sort((a, b) => b.t - a.t).slice(0, 6);
    const html = `<div class="block"><h2>Notifications</h2><section class="manage">${notes.length ? `<ul class="notes">${notes.map(n => `<li>${esc(n.text)}</li>`).join('')}</ul>` : `<p class="none">No notifications yet.</p>`}</section></div>`;
    const firstBlock = $('#main .block'); if (firstBlock) firstBlock.insertAdjacentHTML('beforebegin', html);
    // owner side: stage buttons on pending applications
    $$('[data-action="decide-booth"][data-decision="accepted"], [data-action="decide-sponsor"][data-decision="accepted"]').forEach(btn => {
      const list = btn.dataset.action === 'decide-booth' ? 'boothApps' : 'sponsorApps', a = d[list].find(x => x.id === btn.dataset.id); if (!a) return;
      const row = btn.closest('.app'), box = $('.act', row), at = `data-list="${list}" data-id="${esc(a.id)}"`;
      if (a.stage === 'withdrawn') { box.innerHTML = chip('withdrawn'); return; }
      box.insertAdjacentHTML('afterbegin', (a.stage !== 'shortlisted' ? act('stage', at + ' data-stage="shortlisted"', 'Shortlist') : '') + act('stage', at + ' data-stage="revision"', 'Revision'));
      const bits = [a.stage ? LBL[a.stage] : '', a.feedback ? 'Feedback: ' + esc(a.feedback) : ''].filter(Boolean).join(' · ');
      if (bits) $('.msg', row).insertAdjacentHTML('beforeend', `<br><small>${bits}</small>`);
    });
    // applicant side: rows keep the same order as the original lists
    const mine = u.role === 'business' ? ['My booth applications', d.boothApps.filter(a => a.businessId === u.id), 'boothApps'] : ['My sponsorship applications', d.sponsorApps.filter(a => a.organizerId === u.id), 'sponsorApps'];
    const blk = $$('#main .block').find(x => $('h2', x)?.textContent.trim() === mine[0]); if (!blk) return;
    const list = mine[1].slice().sort((a, b) => b.created - a.created);
    $$('.app.plain', blk).forEach((row, i) => {
      const a = list[i]; if (!a) return; const box = $('.act', row), at = `data-list="${mine[2]}" data-id="${esc(a.id)}"`;
      if (a.status === 'pending' && a.stage) $('.chip', box)?.replaceWith(Object.assign(document.createElement('span'), { className: `chip ${a.stage}`, textContent: LBL[a.stage] }));
      if (a.feedback) $('.msg', row).insertAdjacentHTML('beforeend', `<br><small>Feedback: ${esc(a.feedback)}</small>`);
      if (a.status === 'pending' && a.stage === 'revision') box.insertAdjacentHTML('beforeend', act('revise', at, 'Revise', 'btn-primary'));
      if (a.status === 'pending' && a.stage !== 'withdrawn') box.insertAdjacentHTML('beforeend', act('withdraw', at, 'Withdraw', 'btn-no'));
    });
  }

  /* ---------- routes: profile, admin ---------- */
  const CATS = ['Brand', 'UMKM', 'EO', 'Komunitas', 'Institusi', 'Lainnya'];
  function viewProfile(u) {
    const p = u.profile || {}, v = (k, dflt = '') => esc(p[k] ?? dflt), locked = u.vstatus === 'pending';
    return `<section class="section"><div class="narrow" style="width:min(760px,100% - 40px)"><div class="panel ink">
      <h1 style="font-size:2rem;margin-bottom:6px">Your profile ${chip(u.vstatus)}</h1>
      <p style="color:var(--ink-2)">The admin checks identity, contact, legality, and credibility before you can publish or apply.</p>
      ${u.vnote ? notice('Admin note', u.vnote) : ''}
      <form class="form" data-tt-form="profile" novalidate><fieldset style="border:0;padding:0;margin:0;display:grid;gap:18px"${locked ? ' disabled' : ''}>
        <div class="two">${field('Name of individual / business / organization', `<input name="org" value="${v('org', u.org)}">`)}${field('Category', `<select name="category">${options(CATS, p.category, 'Choose a category')}</select>`)}</div>
        <div class="two">${field('Person in charge (PIC)', `<input name="pic" value="${v('pic', u.name)}">`)}${field('Phone number', `<input name="phone" inputmode="tel" value="${v('phone')}">`)}</div>
        <div class="two">${field('Active email', `<input type="email" name="email" value="${v('email', u.email)}">`)}${field('City', `<select name="city">${options(T.cities, p.city || u.city, 'Choose a city')}</select>`)}</div>
        ${field('Address / location', `<input name="address" value="${v('address')}">`)}
        ${field('Description', `<textarea name="desc">${v('desc')}</textarea>`)}
        ${field('Website / social media link', `<input name="link" value="${v('link')}">`, 'Optional but helps verification.')}
        ${field('Legal document (optional)', `<input name="legal" value="${v('legal')}" placeholder="NIB, SK, or other registration number">`)}
        ${field('Portfolio / past activities (optional)', `<input name="portfolio" value="${v('portfolio')}" placeholder="Link to documentation">`)}
        <p class="form-error" role="alert" hidden></p>
        <button class="btn btn-primary" type="submit">${u.vstatus === 'verified' ? 'Save and request re-verification' : 'Submit for verification'}</button></fieldset></form>
    </div></div></section>`;
  }

  function viewAdmin() {
    const d = db(), users = d.users.filter(u => u.role !== 'admin'), pend = users.filter(u => u.vstatus === 'pending');
    const evs = d.events.filter(e => e.status === 'submitted'), ofs = d.offers.filter(o => o.status === 'submitted'), reps = d.reports.filter(r => r.status === 'open');
    const row = (who, sub, msg, a) => `<li class="app"><div class="who"><b>${who}</b><small>${sub}</small></div><p class="msg">${msg}</p><div class="act">${a}</div></li>`;
    const trio = (a, at, ok) => act(a, at + ` data-decision="${ok}"`, 'Approve', 'btn-ok') + act(a, at + ' data-decision="revision"', 'Revision') + act(a, at + ' data-decision="rejected"', 'Reject', 'btn-no');
    return `<div class="wrap"><div class="dash-head"><h1 style="font-size:clamp(1.8rem,3.5vw,2.6rem)">Admin panel</h1><p>Verify profiles, moderate posts, and keep the marketplace safe.</p></div>
      <div class="strip">${[[users.length, 'Users'], [pend.length, 'Profiles to verify'], [evs.length + ofs.length, 'Posts to moderate'], [reps.length, 'Open reports']].map(([n, l]) => `<div><b>${n}</b><span>${l}</span></div>`).join('')}</div>
      <div class="block"><h2>Profile verification</h2><section class="manage">${pend.length ? `<ul class="apps">${pend.map(u => { const p = u.profile || {}; return row(esc(p.org || u.org), esc(p.category || '') + ', ' + esc(p.city || ''), `PIC ${esc(p.pic)}, ${esc(p.phone)}, ${esc(p.email)}<br>${esc(p.desc)}<br>Link: ${esc(p.link || '-')} · Legal: ${esc(p.legal || '-')}`, trio('verify', `data-id="${esc(u.id)}"`, 'verified')); }).join('')}</ul>` : `<p class="none">No profiles waiting.</p>`}</section></div>
      <div class="block"><h2>Event and sponsorship moderation</h2><section class="manage">${evs.length + ofs.length ? `<ul class="apps">
        ${evs.map(e => row(`<a href="#/events/${esc(e.id)}">${esc(e.name)}</a>`, 'Event by ' + esc(orgOf(e.ownerId)), `${T.fmtDate(e.date)}, ${esc(e.venue)}, ${esc(e.city)}`, trio('moderate', `data-kind="event" data-id="${esc(e.id)}"`, 'published'))).join('')}
        ${ofs.map(o => row(`<a href="#/offers/${esc(o.id)}">${esc(o.title)}</a>`, 'Sponsorship by ' + esc(orgOf(o.ownerId)), `${esc(o.type)}, ${T.budgetRange(o.min, o.max)}. Check budget and benefits for fairness or fraud.`, trio('moderate', `data-kind="offer" data-id="${esc(o.id)}"`, 'published'))).join('')}</ul>` : `<p class="none">Nothing waiting.</p>`}</section></div>
      <div class="block"><h2>Reports and complaints</h2><section class="manage">${reps.length ? `<ul class="apps">${reps.map(r => { const p = (r.kind === 'event' ? T.eventById : T.offerById)(r.targetId); return row(esc(p?.name || p?.title || 'Deleted post'), 'Reported by ' + esc(orgOf(r.by)), esc(r.text), act('takedown', `data-id="${esc(r.id)}"`, 'Take down', 'btn-no') + act('dismiss', `data-id="${esc(r.id)}"`, 'Dismiss')); }).join('')}</ul>` : `<p class="none">No open reports.</p>`}</section></div>
      <div class="block"><h2>Users</h2><section class="manage"><ul class="apps">${users.map(u => `<li class="app plain"><div class="who"><b>${esc(u.org)}</b><small>${esc(u.email)} · ${esc(u.role)}</small></div><p class="msg">${chip(u.vstatus || 'incomplete')} ${u.suspended ? '<span class="chip rejected">Suspended</span>' : ''}</p><div class="act">${act('suspend', `data-id="${esc(u.id)}"`, u.suspended ? 'Reactivate' : 'Suspend')}</div></li>`).join('')}</ul></section></div>
      <div class="block" style="margin-bottom:64px"><h2>Audit log</h2><section class="manage">${d.audit.length ? `<ul class="notes">${d.audit.slice(-8).reverse().map(a => `<li>${new Date(a.t).toLocaleString('en-GB')}: ${esc(a.text)}</li>`).join('')}</ul>` : `<p class="none">No admin actions yet.</p>`}</section></div></div>`;
  }

  window.TT_routes = {
    profile(parts, q, u) { if (!u) { go('#/login?next=' + encodeURIComponent('/profile')); return false; } if (u.role === 'admin') { go('#/admin'); return false; } return viewProfile(u); },
    admin(parts, q, u) { if (!u) { go('#/login?next=' + encodeURIComponent('/admin')); return false; } if (u.role !== 'admin') { go('#/dashboard'); return false; } return viewAdmin(); }
  };

  /* ---------- form guards (run before the original handlers) ---------- */
  document.addEventListener('submit', ev => {
    const f = ev.target.closest('form[data-form]'); if (!f) return; const k = f.dataset.form, u = T.currentUser();
    if (k === 'login') {
      const email = val(f, 'email').toLowerCase(), pw = f.elements.password.value, x = db().users.find(y => y.email === email && y.password === pw);
      if (x && x.suspended) { ev.preventDefault(); ev.stopImmediatePropagation(); showErr(f, 'This account is suspended. Contact the admin.'); }
    } else if (['new-event', 'new-offer', 'apply-booth', 'apply-sponsor'].includes(k) && !verified(u)) {
      ev.preventDefault(); ev.stopImmediatePropagation(); showErr(f, 'Your profile must be verified by the admin first. Open Profile from the menu.');
    }
  }, true);

  document.addEventListener('submit', ev => {
    const f = ev.target.closest('form[data-tt-form]'); if (!f) return; ev.preventDefault();
    const u = T.currentUser(); if (!u || f.dataset.ttForm !== 'profile') return;
    const p = {}; ['org', 'pic', 'phone', 'email', 'category', 'city', 'address', 'desc', 'link', 'legal', 'portfolio'].forEach(k => p[k] = val(f, k));
    if (p.org.length < 2) return showErr(f, 'Enter the name of your individual, business, or organization.');
    if (!p.category) return showErr(f, 'Choose a category.');
    if (p.pic.length < 2) return showErr(f, 'Enter the person in charge.');
    if (!/^[0-9+\s-]{8,16}$/.test(p.phone)) return showErr(f, 'Enter a valid phone number.');
    if (!emailOk(p.email)) return showErr(f, 'Enter a valid active email.');
    if (!p.city || p.address.length < 5) return showErr(f, 'Enter your city and address.');
    if (p.desc.length < 20) return showErr(f, 'Describe yourself in at least 20 characters.');
    u.profile = p; u.org = p.org; u.city = p.city; u.vstatus = 'pending'; u.vnote = '';
    admins().forEach(a => notify(a.id, `${p.org} submitted a profile for verification.`));
    save(); toast('Profile submitted. Status: pending verification.'); go('#/dashboard'); render();
  });

  /* ---------- actions ---------- */
  const ownerOf = (list, a) => list === 'boothApps' ? T.eventById(a.eventId) : T.offerById(a.offerId);
  document.addEventListener('click', ev => {
    const el = ev.target.closest('[data-tt]'); if (!el) return; const k = el.dataset.tt, dd = el.dataset, u = T.currentUser(), d = db();
    const app = dd.list ? d[dd.list]?.find(x => x.id === dd.id) : null, src = app && ownerOf(dd.list, app);
    if (k === 'stage' && u && src && src.ownerId === u.id && app.status === 'pending') {
      let fb = app.feedback || ''; if (dd.stage === 'revision') { fb = prompt('Feedback for the applicant (what should be revised):'); if (fb === null) return; }
      app.stage = dd.stage; app.feedback = fb; notify(dd.list === 'boothApps' ? app.businessId : app.organizerId, `Your application to ${src.name || src.title} is now: ${LBL[dd.stage]}.${dd.stage === 'revision' && fb ? ' Feedback: ' + fb : ''}`);
      save(); render(); toast(`Application: ${LBL[dd.stage].toLowerCase()}.`);
    } else if (k === 'withdraw' && src && app.status === 'pending' && confirm('Withdraw this application?')) {
      app.stage = 'withdrawn'; notify(src.ownerId, `${u.org} withdrew their application to ${src.name || src.title}.`); save(); render();
    } else if (k === 'revise' && src && app.stage === 'revision') {
      const m = prompt('Update your message:', app.message); if (m === null) return; if (m.trim().length < 10) return toast('Write at least 10 characters.', 'error');
      app.message = m.trim(); app.stage = ''; app.feedback = ''; notify(src.ownerId, `${u.org} sent a revised application to ${src.name || src.title}.`); save(); render();
    } else if (k === 'report') {
      if (!u) return toast('Log in to report a post.', 'error'); const r = prompt('What is wrong with this post?');
      if (r && r.trim().length >= 5) { d.reports.push({ id: T.uid('r'), kind: dd.kind, targetId: dd.id, by: u.id, text: r.trim(), status: 'open', t: Date.now() }); admins().forEach(a => notify(a.id, 'A post was reported.')); save(); toast('Report sent to the admin.'); }
    } else if (u?.role === 'admin') {
      if (k === 'verify') {
        const t = T.userById(dd.id); if (!t) return; let note = ''; if (dd.decision !== 'verified') { note = prompt('Note for the user:'); if (note === null) return; }
        t.vstatus = dd.decision; t.vnote = note; notify(t.id, dd.decision === 'verified' ? 'Your profile is verified. You can now publish and apply.' : `Your profile was ${dd.decision === 'rejected' ? 'rejected' : 'sent back for revision'}. ${note}`);
        log(`${t.org} set to ${dd.decision}`); save(); render();
      } else if (k === 'moderate') {
        const p = (dd.kind === 'event' ? T.eventById : T.offerById)(dd.id); if (!p) return; let note = ''; if (dd.decision !== 'published') { note = prompt('Note for the owner:'); if (note === null) return; }
        p.status = dd.decision; p.note = note; notify(p.ownerId, dd.decision === 'published' ? `"${p.name || p.title}" is approved and published.` : `"${p.name || p.title}" was ${dd.decision === 'rejected' ? 'rejected' : 'sent back for revision'}. ${note}`);
        log(`${dd.kind} "${p.name || p.title}" set to ${dd.decision}`); save(); render();
      } else if (k === 'suspend') { const t = T.userById(dd.id); if (t) { t.suspended = !t.suspended; log(`${t.email} ${t.suspended ? 'suspended' : 'reactivated'}`); save(); render(); } }
      else if (k === 'takedown' || k === 'dismiss') {
        const r = d.reports.find(x => x.id === dd.id); if (!r) return;
        if (k === 'takedown') { const p = (r.kind === 'event' ? T.eventById : T.offerById)(r.targetId); if (p) { p.status = 'closed'; p.note = 'Taken down after a report.'; notify(p.ownerId, `"${p.name || p.title}" was taken down after a report.`); } }
        r.status = 'resolved'; log(`report ${k === 'takedown' ? 'resolved with a takedown' : 'dismissed'}`); save(); render();
      }
    }
  });

  render();
})();
