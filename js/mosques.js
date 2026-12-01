/* المساجد القريبة: بحث مجاني في خريطة OpenStreetMap (Overpass) حول موقعك، مع المسافة والاتجاه وفتح الطريق في الخرائط.
 * لا حسابات ولا مفاتيح. يحتاج إنترنت وإذن الموقع. */
(window.NoorModules = window.NoorModules || []).push((N) => {
  'use strict';
  const { $, $$, store, toast, go, ar, esc, routes, settings } = N;
  const ENDPOINTS = ['https://overpass.openstreetmap.fr/api/interpreter', 'https://overpass-api.de/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
  const RADII = [1000, 2000, 5000];
  const rad = (d) => (d * Math.PI) / 180;
  function dist(a, b, c, d) {
    const R = 6371000, dLa = rad(c - a), dLo = rad(d - b);
    const x = Math.sin(dLa / 2) ** 2 + Math.cos(rad(a)) * Math.cos(rad(c)) * Math.sin(dLo / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(x));
  }
  function bearing(a, b, c, d) {
    const y = Math.sin(rad(d - b)) * Math.cos(rad(c));
    const x = Math.cos(rad(a)) * Math.sin(rad(c)) - Math.sin(rad(a)) * Math.cos(rad(c)) * Math.cos(rad(d - b));
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  }
  const DIRS = ['شمالاً', 'شمال شرق', 'شرقاً', 'جنوب شرق', 'جنوباً', 'جنوب غرب', 'غرباً', 'شمال غرب'];
  const dirName = (b) => DIRS[Math.round(b / 45) % 8];
  const fmtD = (m) => (m < 950 ? `${ar(Math.round(m / 10) * 10)} م` : `${ar((m / 1000).toFixed(1))} كم`);
  const walk = (m) => { const mi = Math.max(1, Math.round(m / 80)); return mi >= 60 ? `${ar(Math.floor(mi / 60))} س ${ar(mi % 60)} د مشياً` : `${ar(mi)} دقيقة مشياً`; };

  async function overpass(lat, lng, r) {
    const q = `[out:json][timeout:25];(node["amenity"="place_of_worship"]["religion"="muslim"](around:${r},${lat},${lng});way["amenity"="place_of_worship"]["religion"="muslim"](around:${r},${lat},${lng}););out center 80;`;
    // نجرّب الخوادم معاً ونأخذ أسرع ردّ ناجح
    const one = async (u) => {
      const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 20000);
      try {
        const res = await fetch(u, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, signal: ctl.signal });
        if (!res.ok) throw new Error(res.status);
        const j = await res.json();
        if (!j || !Array.isArray(j.elements)) throw new Error('bad');
        return j.elements;
      } finally { clearTimeout(to); }
    };
    return Promise.any(ENDPOINTS.map(one));
  }
  const getPos = () => new Promise((ok, no) => {
    if (!navigator.geolocation) return no(new Error('unsupported'));
    navigator.geolocation.getCurrentPosition((p) => ok({ lat: p.coords.latitude, lng: p.coords.longitude, live: true }), no, { enableHighAccuracy: true, timeout: 15000, maximumAge: 120000 });
  });

  function render() {
    let alive = true;
    let radius = store.get('mq:r', 2000);
    N.view.innerHTML = `
      <div class="card mq-head"><h3>🕌 المساجد القريبة</h3>
        <p class="muted" style="margin:0 0 10px;font-size:.88rem">المساجد حول موقعك من خريطة OpenStreetMap المفتوحة، مرتبة من الأقرب. اضغط «الطريق» لفتحه في الخرائط.</p>
        <div class="seg" id="mqR">${RADII.map((r) => `<button data-r="${r}" class="${r === radius ? 'active' : ''}">${ar(r / 1000)} كم</button>`).join('')}</div>
        <div id="mqLoc" class="muted" style="font-size:.8rem;margin-top:8px"></div>
      </div>
      <div id="mqBody"><div class="loader"></div></div>
      <p class="center muted" style="font-size:.78rem">البيانات: © مساهمو OpenStreetMap. قد لا تظهر بعض المساجد إن لم تكن مسجّلة في الخريطة. تحقق من المسجد قبل الذهاب.</p>`;
    $$('#mqR button').forEach((b) => { b.onclick = () => { radius = +b.dataset.r; store.set('mq:r', radius); $$('#mqR button').forEach((x) => x.classList.toggle('active', x === b)); load(); }; });
    let pos = null;
    async function load() {
      const body = $('#mqBody'); if (!body) return;
      body.innerHTML = '<div class="loader"></div>';
      try {
        if (!pos) {
          try { pos = await getPos(); }
          catch { pos = { lat: settings.location.lat, lng: settings.location.lng, live: false }; }
        }
        if (!alive) return;
        $('#mqLoc').textContent = pos.live ? '📍 حسب موقعك الحالي' : `📍 تعذّر تحديد موقعك الحالي، البحث حول: ${settings.location.name} (فعّل الموقع للدقة)`;
        const key = `mq:c:${pos.lat.toFixed(3)},${pos.lng.toFixed(3)},${radius}`;
        const c = store.get(key);
        let els;
        if (c && Date.now() - c.t < 20 * 60000) els = c.d;
        else { els = await overpass(pos.lat, pos.lng, radius); store.set(key, { t: Date.now(), d: els }); }
        if (!alive) return;
        const items = els.map((e) => {
          const la = e.lat ?? (e.center && e.center.lat), lo = e.lon ?? (e.center && e.center.lon);
          if (la == null) return null;
          const t = e.tags || {};
          const name = t['name:ar'] || t.name || t['name:en'] || '';
          return { name: name || 'مسجد', anon: !name, la, lo, d: dist(pos.lat, pos.lng, la, lo), b: bearing(pos.lat, pos.lng, la, lo), jumu: /yes/.test(t['jumuah'] || '') };
        }).filter(Boolean).sort((a, b) => a.d - b.d).slice(0, 40);
        if (!items.length) { body.innerHTML = '<div class="card center muted">لا توجد مساجد مسجّلة في هذا النطاق. جرّب نطاقاً أوسع.</div>'; return; }
        body.innerHTML = `<div class="mq-grid">${items.map((m, i) => `
          <div class="mq-card" style="--cv:url('${new URL('icons/ghaith/mosques.jpg', document.baseURI).href}')">
            <div class="mq-top"><span class="mq-dist">${fmtD(m.d)}</span><span class="mq-arrow" style="transform:rotate(${Math.round(m.b)}deg)" title="${dirName(m.b)}">↑</span></div>
            <div class="mq-info"><b>${esc(m.name)}</b><small>${dirName(m.b)}، ${walk(m.d)}</small>
              <a class="btn mq-go" href="https://www.google.com/maps/dir/?api=1&destination=${m.la},${m.lo}&travelmode=walking" target="_blank" rel="noopener">🧭 الطريق</a></div>
          </div>`).join('')}</div>`;
      } catch (e) {
        if (!alive) return;
        $('#mqBody').innerHTML = '<div class="card center"><p class="muted">تعذّر تحميل المساجد الآن. تأكد من الإنترنت وحاول مرة أخرى.</p><button class="btn" id="mqRetry">إعادة المحاولة</button></div>';
        const rb = $('#mqRetry'); if (rb) rb.onclick = load;
      }
    }
    load();
    return () => { alive = false; };
  }
  routes.mosques = { title: 'المساجد القريبة', render: render, back: 'home' };
});
