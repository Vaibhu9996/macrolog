// MacroLog owner stats page. Fetches /api/admin/stats (owner-only on the server) and draws it.
(() => {
  'use strict';
  const root = document.getElementById('root');
  const tip = document.getElementById('tip');
  const NF = new Intl.NumberFormat('en-IN');
  const n = (v) => NF.format(v || 0);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const dayLabel = (d) => { const [, m, dd] = d.split('-'); return `${+dd} ${MONTHS[+m - 1]}`; };
  const dateLabel = (iso) => { if (!iso) return ''; const d = new Date(iso); return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
  const ago = (iso) => {
    if (!iso) return '';
    const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
    if (s < 90) return 'just now';
    if (s < 3600) return `${Math.round(s / 60)} min ago`;
    if (s < 86400) return `${Math.round(s / 3600)} h ago`;
    const d = Math.round(s / 86400);
    return d === 1 ? 'yesterday' : d < 45 ? `${d} days ago` : dateLabel(iso);
  };
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();

  let data = null;
  let sort = { key: 'joined', dir: -1 };
  let query = '';
  const SHOW = 200;

  function state(title, text, action) {
    root.innerHTML = `<div class="state"><h1>${esc(title)}</h1><p>${esc(text)}</p>${action || ''}</div>`;
  }

  async function load() {
    let r;
    try { r = await fetch('/api/admin/stats', { credentials: 'same-origin', cache: 'no-store' }); }
    catch { return state('Could not reach MacroLog', 'Check your connection and try again.', '<button class="btn" data-act="reload">Try again</button>'); }
    if (r.status === 401) return state('Sign in to see stats', 'Use the Google account set as the app owner, then open Profile, Stats in the app.', '<a class="btn" href="/api/auth/login">Continue with Google</a>');
    if (r.status === 404) return state('Page not found', 'There is nothing here.', '<a class="btn ghost" href="/">Open MacroLog</a>');
    if (!r.ok) {
      let msg = 'Try again in a moment.';
      try { const j = await r.json(); if (j.message) msg = j.message; } catch { /* keep default */ }
      return state('Stats could not load', msg, '<button class="btn" data-act="reload">Try again</button>');
    }
    data = await r.json();
    render();
  }

  // ── bar chart (one or two stacked series), with a hover/tap tooltip per day ──
  function barChart(id, days, series, opts = {}) {
    const W = opts.width || 520, H = 170, L = 28, B = 22, T = 8;
    const totals = days.map((_, i) => series.reduce((s, se) => s + (se.values[i] || 0), 0));
    const max = Math.max(1, ...totals);
    const step = max <= 4 ? 1 : max <= 10 ? 2 : Math.ceil(max / 4 / Math.pow(10, Math.floor(Math.log10(max / 4)))) * Math.pow(10, Math.floor(Math.log10(max / 4)));
    const top = Math.ceil(max / step) * step;
    const ph = H - B - T, pw = W - L;
    const y = (v) => T + ph - (v / top) * ph;
    const slot = pw / days.length, bw = Math.max(3, Math.min(14, slot - 4));
    let g = '';
    for (let v = 0; v <= top; v += step) {
      g += `<line class="${v === 0 ? 'base' : 'gridl'}" x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}"/>`;
      g += `<text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${n(v)}</text>`;
    }
    let cols = '';
    days.forEach((d, i) => {
      const x = L + i * slot + (slot - bw) / 2;
      let acc = 0, bars = '';
      const nonzero = series.map((se) => se.values[i] || 0);
      const lastIdx = nonzero.reduce((li, v, k) => (v > 0 ? k : li), -1);
      series.forEach((se, k) => {
        const v = nonzero[k];
        if (!v) return;
        const y0 = y(acc), y1 = y(acc + v);
        const h = Math.max(1, y0 - y1 - (k < lastIdx ? 2 : 0)); // 2px gap between stacked parts
        const r = k === lastIdx ? Math.min(4, bw / 2, h) : 0;
        const top1 = y0 - h;
        bars += `<path class="bar" fill="${se.color}" d="M${x},${y0} V${top1 + r} Q${x},${top1} ${x + r},${top1} H${x + bw - r} Q${x + bw},${top1} ${x + bw},${top1 + r} V${y0} Z"/>`;
        acc += v;
      });
      const showLabel = (days.length - 1 - i) % 7 === 0; // weekly ticks ending today
      cols += `<g class="col" data-i="${i}">${bars}<rect class="hit" x="${L + i * slot}" y="${T}" width="${slot}" height="${ph + B}"/>${showLabel ? `<text x="${x + bw / 2}" y="${H - 6}" text-anchor="middle">${dayLabel(d)}</text>` : ''}</g>`;
    });
    const total = totals.reduce((a, b) => a + b, 0);
    const peak = Math.max(...totals);
    const label = `${opts.title}: ${n(total)} in the last ${days.length} days, highest ${n(peak)} in a day.`;
    return `<section class="card">
      <div class="ch-head"><h3>${esc(opts.title)}</h3><span class="tot num">${n(total)} in ${days.length} days</span></div>
      ${series.length > 1 ? `<div class="legend">${series.map((se) => `<span><i style="background:${se.color}"></i>${esc(se.name)}</span>`).join('')}</div>` : ''}
      <svg class="chart" id="${id}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">${g}${cols}</svg>
    </section>`;
  }

  function wireCharts(defs) {
    defs.forEach(({ id, days, series, unit }) => {
      const svg = document.getElementById(id);
      if (!svg) return;
      const show = (col, ev) => {
        svg.querySelectorAll('.col.on').forEach((c) => c.classList.remove('on'));
        col.classList.add('on');
        const i = +col.dataset.i;
        const rows = series.map((se) => `<div><span class="sw" style="background:${se.color}"></span>${esc(se.name)} <b class="num">${n(se.values[i])}</b></div>`).join('');
        tip.innerHTML = `<div><b>${dayLabel(days[i])}</b>${series.length === 1 ? ` · <b class="num">${n(series[0].values[i])}</b> ${esc(unit)}` : ''}</div>${series.length > 1 ? rows : ''}`;
        tip.hidden = false;
        const pt = ev.touches ? ev.touches[0] : ev;
        const tw = tip.offsetWidth;
        tip.style.left = Math.min(window.innerWidth - tw - 8, Math.max(8, pt.clientX - tw / 2)) + 'px';
        tip.style.top = Math.max(8, pt.clientY - tip.offsetHeight - 14) + 'px';
      };
      const hide = () => { tip.hidden = true; svg.querySelectorAll('.col.on').forEach((c) => c.classList.remove('on')); };
      svg.addEventListener('pointermove', (ev) => { const col = ev.target.closest('.col'); if (col) show(col, ev); else hide(); });
      svg.addEventListener('pointerdown', (ev) => { const col = ev.target.closest('.col'); if (col) show(col, ev); });
      svg.addEventListener('pointerleave', hide);
    });
  }

  // ── users table ──
  const COLS = [
    { key: 'name', label: 'Person' },
    { key: 'joined', label: 'Joined' },
    { key: 'lastActive', label: 'Last active' },
    { key: 'foods', label: 'Foods logged', r: true },
    { key: 'daysLogged', label: 'Days logged', r: true },
    { key: 'ai30', label: 'AI estimates (30 days)', r: true },
    { key: 'barcode30', label: 'Barcodes (30 days)', r: true },
  ];
  function filteredUsers() {
    const q = query.trim().toLowerCase();
    const list = data.users.filter((u) => !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q));
    const k = sort.key;
    const val = (u) => (k === 'joined' || k === 'lastActive') ? new Date(u[k] || 0).getTime() : k === 'name' ? (u.name || u.email || '~').toLowerCase() : u[k];
    return list.sort((a, b) => (val(a) > val(b) ? 1 : val(a) < val(b) ? -1 : 0) * sort.dir);
  }
  function tableBody() {
    const list = filteredUsers();
    const rows = list.slice(0, SHOW).map((u) => `<tr>
      <td><div class="nm">${u.name ? esc(u.name) : '<span class="dim">Name not known yet</span>'}</div><div class="em">${u.email ? esc(u.email) : 'Email shows when they next open the app'}</div></td>
      <td class="num">${dateLabel(u.joined)}</td>
      <td>${ago(u.lastActive)}</td>
      <td class="r num">${n(u.foods)}</td>
      <td class="r num">${n(u.daysLogged)}</td>
      <td class="r num">${u.ai30 ? n(u.ai30) + (u.photo30 ? `<span class="pill">${n(u.photo30)} photo</span>` : '') : '<span class="dim">0</span>'}</td>
      <td class="r num">${u.barcode30 ? n(u.barcode30) : '<span class="dim">0</span>'}</td>
    </tr>`).join('');
    const more = list.length > SHOW ? `<div class="more">Showing ${SHOW} of ${n(list.length)}. Search to narrow it down, or download the full list.</div>` : '';
    const none = !list.length ? `<div class="more">${data.users.length ? 'No one matches that search.' : 'No sign-ups yet.'}</div>` : '';
    return { rows, extra: more + none };
  }
  function renderTable() {
    const { rows, extra } = tableBody();
    document.getElementById('tbody').innerHTML = rows;
    document.getElementById('tbl-extra').innerHTML = extra;
    document.querySelectorAll('th button').forEach((b) => b.setAttribute('aria-sort', b.dataset.k === sort.key ? (sort.dir > 0 ? 'ascending' : 'descending') : 'none'));
  }
  function downloadCsv() {
    const q = (s) => `"${String(s == null ? '' : s).replace(/"/g, '""')}"`;
    const lines = [['Name', 'Email', 'Joined', 'Last active', 'Sign-ins', 'Foods logged', 'Days logged', 'AI estimates 30d', 'Photo scans 30d', 'Barcodes 30d'].join(',')];
    filteredUsers().forEach((u) => lines.push([u.name, u.email, u.joined, u.lastActive, u.logins, u.foods, u.daysLogged, u.ai30, u.photo30, u.barcode30].map(q).join(',')));
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `macrolog-users-${data.today}.csv`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function tile(v, k, h) { return `<div class="tile"><div class="v num">${v}</div><div class="k">${esc(k)}</div>${h ? `<div class="h">${esc(h)}</div>` : ''}</div>`; }

  function render() {
    const t = data.totals, u = data.usage, d = data.daily;
    const c1 = css('--s1'), c2 = css('--s2');
    const charts = [
      { id: 'c-signups', title: 'Sign-ups per day', unit: 'sign-ups', series: [{ name: 'Sign-ups', color: c1, values: d.signups }] },
      { id: 'c-active', title: 'Active people per day', unit: 'people', series: [{ name: 'Active', color: c1, values: d.active }] },
      { id: 'c-ai', title: 'AI estimates per day', unit: 'estimates', series: [{ name: 'Photo', color: c1, values: d.photo }, { name: 'Typed or spoken', color: c2, values: d.typed }] },
      { id: 'c-foods', title: 'Foods logged per day', unit: 'foods', series: [{ name: 'Foods', color: c1, values: d.foods }] },
    ].map((c) => ({ ...c, days: d.days }));
    // Draw charts at their real width so axis text stays readable on phones.
    const inner = root.clientWidth - 32;
    const width = Math.max(280, Math.round((inner >= 788 ? (inner - 12) / 2 : inner) - 32));
    charts.forEach((c) => { c.width = width; });
    const updated = new Date(data.generatedAt);
    const since = data.trackingSince ? dayLabel(data.trackingSince) : null;

    root.innerHTML = `
      <header class="top">
        <a class="brand" href="/"><img src="/icons/icon-192.png" alt=""><div><b>MacroLog stats</b><span>Only you can see this page</span></div></a>
        <div class="top-r"><a class="btn ghost" href="/">Back to app</a><span class="upd">Updated ${updated.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span><button class="btn ghost" data-act="reload">Refresh</button></div>
      </header>

      <div class="grid hero-row">
        <div class="plate">
          <div class="lbl">People signed up</div>
          <div class="big num">${n(t.users)}</div>
          <div class="sub"><span><b class="num">+${n(t.newToday)}</b> today</span><span><b class="num">+${n(t.new7)}</b> this week</span><span><b class="num">+${n(t.new30)}</b> in 30 days</span></div>
        </div>
        <div class="grid tiles">
          ${tile(n(t.dau), 'Active today', 'Opened the app or logged food')}
          ${tile(n(t.wau), 'Active in the last 7 days')}
          ${tile(n(t.mau), 'Active in the last 30 days')}
          ${tile(n(t.foodsLogged), 'Foods logged, all time')}
        </div>
      </div>

      <div class="sec">Last 30 days</div>
      <div class="grid charts">${charts.map((c) => barChart(c.id, c.days, c.series, c)).join('')}</div>

      <div class="sec">AI and barcode use</div>
      <div class="grid usage">
        ${tile(n(u.aiToday), 'AI estimates today', `${n(u.ai7)} in 7 days`)}
        ${tile(n(u.ai30), 'AI estimates, 30 days', `${n(u.photo30)} photos · ${n(u.typed30)} typed or spoken`)}
        ${tile(n(u.aiAll), 'AI estimates, all time', since ? `Counted since ${since}` : 'Counting starts with the next scan')}
        ${tile(n(u.barcode30), 'Barcode lookups, 30 days', `${n(u.barcodeAll)} all time`)}
      </div>

      <div class="sec">People</div>
      <div class="tbl-bar">
        <input class="search" id="q" type="search" placeholder="Search by name or email" value="${esc(query)}" aria-label="Search people">
        <button class="btn ghost" data-act="csv">Download CSV</button>
      </div>
      <div class="tbl-wrap">
        <table>
          <thead><tr>${COLS.map((c) => `<th class="${c.r ? 'r' : ''}" scope="col"><button data-k="${c.key}">${esc(c.label)}</button></th>`).join('')}</tr></thead>
          <tbody id="tbody"></tbody>
        </table>
        <div id="tbl-extra"></div>
      </div>

      <div class="notes">
        ${since ? `<p>App opens and AI estimates are counted from ${since}. For earlier days, “active” means the person logged food that day.</p>` : '<p>App opens and AI estimates are counted from now on. Until then, “active” means the person logged food that day.</p>'}
        ${t.withoutEmail ? `<p>${n(t.withoutEmail)} ${t.withoutEmail === 1 ? 'person signed' : 'people signed'} up before emails were recorded. Their name and email appear the next time they open MacroLog.</p>` : ''}
        <p>Days follow India time. Each AI estimate is one call to Claude, which is what your Anthropic bill counts.</p>
      </div>`;

    lastW = root.clientWidth;
    renderTable();
    wireCharts(charts);
    document.getElementById('q').addEventListener('input', (e) => { query = e.target.value; renderTable(); });
  }

  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-act], th button');
    if (!a) return;
    if (a.dataset.act === 'reload') { root.innerHTML = '<p class="state">Loading…</p>'; load(); }
    else if (a.dataset.act === 'csv') downloadCsv();
    else if (a.dataset.k) {
      const k = a.dataset.k;
      sort = sort.key === k ? { key: k, dir: -sort.dir } : { key: k, dir: k === 'name' ? 1 : -1 };
      renderTable();
    }
  });
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (data) render(); });
  let lastW = 0, rt = 0;
  window.addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => { if (data && Math.abs(root.clientWidth - lastW) > 40) { lastW = root.clientWidth; render(); } }, 150);
  });
  load();
})();
