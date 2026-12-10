/*
 * uploads-cleaner — helpers for the claude.ai "Uploaded files" page
 * (Settings → Privacy → Uploaded files).
 *
 * Paste the whole file into the browser's JavaScript tool once per page load.
 * It defines window.__cc and changes nothing on the page by itself.
 *
 * Design rules:
 *  - Language independent: it learns the delete verb from the buttons themselves
 *    (the label shared by every row). Only when a row has several buttons naming
 *    the file does it use a list of "delete" words (many languages), and failing
 *    that, the last button of the row, as long as every row agrees.
 *  - Safe by default: every destructive step re-checks the page structure and
 *    stops at the first surprise instead of guessing.
 *  - Short calls: nothing here runs longer than ~35 s per call, so browser tools
 *    do not time out. Deletion runs in the background; poll with status().
 */
(() => {
  const CC = (window.__cc = window.__cc || {});
  CC.version = '0.4.1';

  // ---- shared by every uploads-cleaner script (identical copy in each file) ----
  // 1. Pauses that keep their pace in a background tab: Chrome slows the page's own
  //    timers in a hidden tab (down to one per minute after 5 minutes), not a worker's.
  // 2. A pause while the person is using the tab (scroll, click, typing), then it resumes.
  // 3. A Web Lock while a job runs, so the browser does not freeze or discard the tab.
  const CCT = (window.__ccTime = window.__ccTime || (() => {
    const T = { lastUser: 0, worker: false };
    let post = null;
    try {
      const src = 'onmessage=function(e){setTimeout(function(){postMessage(e.data[0])},e.data[1])}';
      const w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
      const waiting = new Map();
      let n = 0;
      w.onmessage = (e) => { const f = waiting.get(e.data); if (f) { waiting.delete(e.data); T.worker = true; f(); } };
      w.onerror = () => { post = null; };
      post = (ms, f) => { const id = ++n; waiting.set(id, f); w.postMessage([id, ms]); };
    } catch (e) { post = null; } // blocked by the page's security rules: plain timers only
    // Both timers race: whichever fires first wins, so this is never slower than setTimeout.
    T.sleep = (ms) => new Promise((r) => {
      let done = false;
      const f = () => { if (!done) { done = true; r(); } };
      setTimeout(f, ms);
      if (post) post(ms, f);
    });
    const mark = (e) => {
      if (!e.isTrusted) return;
      const t = e.target;
      if (t && t.closest && t.closest('#uploads-cleaner-panel')) return;
      T.lastUser = Date.now();
    };
    for (const type of ['wheel', 'pointerdown', 'keydown', 'touchstart']) addEventListener(type, mark, { capture: true, passive: true });
    T.userActive = (quietMs = 3000) => Date.now() - T.lastUser < quietMs;
    T.userIdle = async (quietMs = 3000, maxMs = 300000) => {
      const start = Date.now();
      let paused = false;
      while (T.userActive(quietMs) && Date.now() - start < maxMs) { paused = true; await T.sleep(500); }
      return paused;
    };
    let jobs = 0, release = null;
    T.hold = () => {
      if (jobs++ === 0 && navigator.locks) navigator.locks.request('uploads-cleaner-busy', () => new Promise((r) => { release = r; })).catch(() => {});
    };
    T.free = () => { if (jobs > 0 && --jobs === 0 && release) { release(); release = null; } };
    return T;
  })());
  const sleep = CCT.sleep;
  // ---- end of shared part ----
  const text = (el) => (el && el.innerText ? el.innerText : '').trim();
  const norm = (s) => (s || '').normalize('NFC').replace(/\s+/g, ' ').trim();

  // ---------- learning claude.ai's own requests (so deleting goes on in a minimised window) ----------
  // A minimised window is frozen by the browser: claude.ai no longer shows its confirmation
  // windows, so clicking cannot work. Instead, the tool watches the requests claude.ai itself
  // sends: the uploads list (file ids, names, dates) and, the first time a file is deleted
  // the normal way (by clicking), the exact delete request. It then sends that same request
  // for the next files. Nothing is written in advance: if claude.ai changes its requests, the
  // tool learns nothing and simply keeps clicking, as before.
  const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;
  const NET = (window.__ccNet = window.__ccNet || { files: new Map(), recent: [], hooked: false, del: null, origFetch: null });
  const sameOrigin = (u) => { try { return new URL(u, location.href).origin === location.origin; } catch (e) { return false; } };
  const plainHeaders = (h) => { try { return h ? Object.fromEntries(new Headers(h)) : undefined; } catch (e) { return undefined; } };
  function harvest(json) {
    const seen = new Set();
    const walk = (v, depth) => {
      if (!v || typeof v !== 'object' || depth > 8 || seen.has(v)) return;
      seen.add(v);
      if (Array.isArray(v)) { for (const x of v) walk(x, depth + 1); return; }
      const id = ['file_uuid', 'uuid', 'id'].map((k) => v[k]).find((x) => typeof x === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x));
      const name = ['file_name', 'filename', 'name'].map((k) => v[k]).find((x) => typeof x === 'string' && x.length < 300 && /\.[A-Za-z0-9]{1,6}$/.test(x.trim()));
      const created = ['created_at', 'createdAt', 'uploaded_at', 'created'].map((k) => v[k]).find((x) => typeof x === 'string');
      if (id && name) NET.files.set(id.toLowerCase(), { id: id.toLowerCase(), name: norm(name), created: created || null });
      for (const k of Object.keys(v)) walk(v[k], depth + 1);
    };
    walk(json, 0);
  }
  if (!NET.hooked && typeof window.fetch === 'function') {
    NET.hooked = true;
    const orig = (NET.origFetch = window.fetch);
    window.fetch = function (input, init) {
      const p = orig.apply(this, arguments);
      try {
        const isReq = typeof Request !== 'undefined' && input instanceof Request;
        const url = typeof input === 'string' ? input : input instanceof URL ? input.href : isReq ? input.url : '';
        const method = String((init && init.method) || (isReq && input.method) || 'GET').toUpperCase();
        if (url && sameOrigin(url)) {
          const rec = { url: new URL(url, location.href).href, method, headers: plainHeaders((init && init.headers) || (isReq ? input.headers : undefined)), body: init && typeof init.body === 'string' ? init.body : undefined, at: Date.now(), status: 0 };
          if (method !== 'GET') { NET.recent.push(rec); if (NET.recent.length > 60) NET.recent.shift(); }
          p.then((res) => {
            rec.status = res.status;
            if (method === 'GET' && /json/i.test(res.headers.get('content-type') || '')) res.clone().json().then(harvest).catch(() => {});
          }).catch(() => {});
        }
      } catch (e) { /* watching must never break the page */ }
      return p;
    };
  }
  const localDay = (iso) => { const d = new Date(iso); if (isNaN(d)) return null; return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const groupOf = (row) => (row.name && row.dateISO ? row.name + '\u0000' + row.dateISO : null);
  const idsOfGroup = (g) => [...NET.files.values()].filter((f) => f.created && f.name + '\u0000' + localDay(f.created) === g).map((f) => f.id);
  // After a file was deleted by clicking: find the request that did it and keep it as a model.
  function learnDelete(name, since) {
    if (NET.del) return true;
    for (const r of NET.recent.filter((x) => x.at >= since && x.status >= 200 && x.status < 300).reverse()) {
      const ids = [...new Set([...(r.url.match(UUID) || []), ...((r.body || '').match(UUID) || [])].map((s) => s.toLowerCase()))];
      const mine = ids.filter((id) => NET.files.has(id) && NET.files.get(id).name === name);
      if (mine.length !== 1) continue;
      const id = mine[0];
      const swap = (s) => (s == null ? s : s.replace(new RegExp(id, 'gi'), '{id}'));
      NET.del = { method: r.method, url: swap(r.url), headers: r.headers, body: swap(r.body) };
      return true;
    }
    return false;
  }
  async function requestDelete(id) {
    const d = NET.del;
    const put = (s) => (s == null ? undefined : s.split('{id}').join(id));
    const res = await (NET.origFetch || fetch).call(window, put(d.url), { method: d.method, credentials: 'include', headers: d.headers, body: put(d.body) });
    return res.ok;
  }
  CC.netInfo = () => ({ filesKnown: NET.files.size, deleteLearnt: !!NET.del, deleteModel: NET.del ? `${NET.del.method} ${NET.del.url.replace(/^https?:\/\/[^/]+/, '')}` : null });

  // ---------- locating things ----------

  // The panel is the dialog that holds the uploaded-files table.
  function panel() {
    for (const d of document.querySelectorAll('[role=dialog]')) {
      const t = d.querySelector('table');
      if (t) return d;
    }
    return null;
  }

  function table(p) {
    return p ? p.querySelector('table') : null;
  }

  // A file row = a <tr> with cells and a button whose aria-label contains the file name.
  function fileRows(t) {
    if (!t) return [];
    return [...t.querySelectorAll('tr')].filter((tr) => tr.querySelector('td') && tr.querySelector('button[aria-label]'));
  }

  function parseRow(tr, i) {
    const tds = [...tr.querySelectorAll('td')];
    const first = text(tds[0]).split('\n').map((s) => s.trim()).filter(Boolean);
    // Some uploads have no name at all: the first cell then only holds the size.
    const looksLikeSize = (s) => /^\d[\d.,]*\s?(B|KB|MB|GB|o|Ko|Mo|Go)$/i.test(s || '');
    // (Seen in the wild: the size alone, or the size followed by other lines. A file name
    // never looks like "7.1 KB", so a first line that does means there is no name.)
    const unnamed = looksLikeSize(first[0]);
    const name = unnamed ? '' : norm(first[0] || '');
    const size = norm(unnamed ? first[0] : first[1] || '');
    const dateText = norm(text(tds[1]));
    const surface = norm(text(tds[2]).replace(/\n+/g, ' | '));
    const location = norm(text(tds[3]));
    // A row can hold several buttons naming the file (delete, download, …): keep every verb,
    // the check then picks the one shared by all rows that means "delete".
    const verbs = name ? [...new Set([...tr.querySelectorAll('button[aria-label]')]
      .map((b) => norm(b.getAttribute('aria-label')))
      .filter((l) => l.includes(name))
      .map((l) => verbOf(l, name)))] : [];
    const verb = verbs.length === 1 ? verbs[0] : (verbs.find((v) => DELETE_WORD.test(v)) || verbs[0] || '');
    const dateISO = parseDate(dateText);
    return {
      i,
      name,
      size,
      date: dateText,
      dateISO,
      surface,
      location: location === '—' || location === '-' ? '' : location,
      key: [name, size, dateISO || dateText, surface].join(' | '),
      // Unnamed uploads (never deleted) only need some labelled button, as before.
      hasButton: name ? verbs.length > 0 : !!tr.querySelector('button[aria-label]'),
      verb,
      verbs,
    };
  }

  // Words for "delete" in the languages claude.ai speaks; only used to choose between several buttons.
  const DELETE_WORD = /supprim|delete|remove|eliminar|borrar|quitar|löschen|entfern|elimina|rimuov|cancella|excluir|remover|apagar|verwijder|usuń|удал|видал|smaz|odstran|sil\b|hapus|xóa|xoá|ta bort|slet|poista|törl|şterge|sterge|διαγρα|מחק|हटा|मिटा|ลบ|削除|삭제|删除|移除|刪除|حذف|إزالة/i;
  const verbOf = (label, name) => norm(label.replace(name, '').replace(/[?:«»"“”'']/g, ''));
  // The delete button of a row: the labelled button whose verb is the one the check learnt.
  const deleteButton = (tr, name, verb) => [...tr.querySelectorAll('button[aria-label]')]
    .find((b) => { const l = norm(b.getAttribute('aria-label')); return l.includes(name) && verbOf(l, name) === verb; });
  // The verb every named row shares, preferring one that reads as "delete".
  function sharedVerb(rows) {
    const named = rows.filter((r) => r.name && r.verbs.length);
    if (!named.length) return { verb: null, seen: [] };
    const seen = [...new Set(named.flatMap((r) => r.verbs))];
    // Some rows have extra buttons naming the file ("Show conversations for X", "Download X"…):
    // only a verb found on every row can be the delete button.
    const common = seen.filter((v) => named.every((r) => r.verbs.includes(v)));
    if (common.length === 1) return { verb: common[0], seen };
    if (common.length > 1) {
      // Several on every row: the one that reads as "delete" in the page's language…
      const del = common.filter((v) => DELETE_WORD.test(v));
      if (del.length === 1) return { verb: del[0], seen };
      // …or, in a language the list above does not know, the last button of every row
      // (where claude.ai puts delete), as long as it is the same on every row.
      const last = [...new Set(named.map((r) => r.verbs[r.verbs.length - 1]))];
      if (last.length === 1 && common.includes(last[0])) return { verb: last[0], seen };
    }
    return { verb: null, seen };
  }

  // "Load more" = a button after the table, outside it, with visible text.
  function loadMoreButton(p) {
    const t = table(p);
    if (!t) return null;
    const after = [...p.querySelectorAll('button')].filter(
      (b) => !t.contains(b) && text(b) && t.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING
    );
    return after.length === 1 ? after[0] : after.length ? after[after.length - 1] : null;
  }

  // ---------- dates (FR, EN, ES, ZH, AR + ISO, unknown → null) ----------

  const MONTHS = {
    jan: 1, janv: 1, january: 1, janvier: 1,
    feb: 2, fev: 2, 'fév': 2, 'févr': 2, fevr: 2, february: 2, 'février': 2, fevrier: 2,
    mar: 3, mars: 3, march: 3,
    apr: 4, avr: 4, april: 4, avril: 4,
    may: 5, mai: 5,
    jun: 6, juin: 6, june: 6,
    jul: 7, juil: 7, july: 7, juillet: 7,
    aug: 8, 'août': 8, aout: 8, august: 8,
    sep: 9, sept: 9, september: 9, septembre: 9,
    oct: 10, october: 10, octobre: 10,
    nov: 11, november: 11, novembre: 11,
    dec: 12, 'déc': 12, december: 12, 'décembre': 12, decembre: 12,
    // Spanish
    ene: 1, enero: 1, febrero: 2, marzo: 3, abr: 4, abril: 4, mayo: 5, junio: 6, julio: 7,
    ago: 8, agosto: 8, septiembre: 9, setiembre: 9, octubre: 10, noviembre: 11, dic: 12, diciembre: 12,
    // Arabic (Gregorian month names, Egyptian and Levantine forms)
    'يناير': 1, 'فبراير': 2, 'مارس': 3, 'أبريل': 4, 'ابريل': 4, 'إبريل': 4, 'مايو': 5, 'يونيو': 6, 'يوليو': 7,
    'أغسطس': 8, 'اغسطس': 8, 'سبتمبر': 9, 'أكتوبر': 10, 'اكتوبر': 10, 'نوفمبر': 11, 'ديسمبر': 12,
    'كانون الثاني': 1, 'شباط': 2, 'آذار': 3, 'نيسان': 4, 'أيار': 5, 'حزيران': 6, 'تموز': 7, 'آب': 8,
    'أيلول': 9, 'تشرين الأول': 10, 'تشرين الثاني': 11, 'كانون الأول': 12,
  };

  function parseDate(s) {
    if (!s) return null;
    // Arabic-Indic and Persian digits → 0-9
    s = s.replace(/[٠-٩]/g, (c) => c.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, (c) => c.charCodeAt(0) - 0x6f0);
    const iso = s.match(/(\d{4})-(\d{2})-(\d{2})/);
    if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
    // Chinese / Japanese: 2026年1月5日
    const cjk = s.match(/(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日/);
    if (cjk) return `${cjk[1]}-${cjk[2].padStart(2, '0')}-${cjk[3].padStart(2, '0')}`;
    // Two-word Arabic month names (كانون الثاني…) before splitting into words
    for (const k of Object.keys(MONTHS)) if (k.includes(' ') && s.includes(k)) s = s.replace(k, ' ' + MONTHS[k] + 'm ');
    const words = s.toLowerCase().replace(/[.,]/g, ' ').split(/\s+/).filter(Boolean);
    let d = null, m = null, y = null;
    for (const w of words) {
      if (/^\d{4}$/.test(w)) y = +w;
      else if (/^\d{1,2}$/.test(w)) d = +w;
      else if (/^\d{1,2}m$/.test(w)) m = parseInt(w, 10);
      else if (MONTHS[w] || MONTHS[w.slice(0, 4)] || MONTHS[w.slice(0, 3)]) m = MONTHS[w] || MONTHS[w.slice(0, 4)] || MONTHS[w.slice(0, 3)];
    }
    if (!d || !m || !y) return null;
    return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }

  // ---------- public API ----------

  /** Structure check. Run it at the start of EVERY session and before cleaning. */
  CC.check = () => {
    const problems = [];
    const p = panel();
    if (!p) {
      problems.push('PANEL_NOT_FOUND: no dialog containing the uploaded-files table is open.');
      return { ok: false, problems, info: {} };
    }
    const t = table(p);
    const headerCells = t.querySelectorAll('tr:first-child th, thead th').length || [...(t.querySelector('tr') || { children: [] }).children].length;
    const rows = fileRows(t).map(parseRow);
    if (!rows.length) problems.push('EMPTY_OR_LOADING: the table has no rows yet. Wait a few seconds and check again; if it stays empty, the account may have no uploads.');
    const { verb: deleteVerb, seen: verbs } = sharedVerb(rows);
    if (headerCells && headerCells < 4) problems.push(`COLUMNS_CHANGED: expected at least 4 columns, found ${headerCells}.`);
    // Unnamed uploads exist (seen in the wild). They are reported, not treated as a page change,
    // and the decision rules always keep them because nobody can vouch for them.
    const unnamedRows = rows.filter((r) => !r.name).length;
    if (rows.length && unnamedRows > rows.length / 2) problems.push('NAMES_UNREADABLE: most rows have no readable file name in the first column.');
    const noButton = rows.filter((r) => !r.hasButton);
    if (noButton.length) problems.push(`BUTTON_MISSING: some rows have no delete button labelled with the file name (${JSON.stringify(noButton.slice(0, 3).map((r) => r.name || r.size))}).`);
    if (rows.length && !deleteVerb) problems.push(`VERB_UNCLEAR: delete buttons do not share one label prefix (${JSON.stringify(verbs)}).`);
    const undated = rows.filter((r) => !r.dateISO).length;
    if (rows.length && undated === rows.length) problems.push('DATES_UNREADABLE: no upload date could be read (second column).');
    return {
      ok: problems.length === 0,
      problems,
      info: {
        scriptVersion: CC.version,
        rowsVisible: rows.length,
        columns: headerCells,
        deleteVerb,
        buttonVerbs: verbs,
        hasLoadMore: !!loadMoreButton(p),
        undatedRows: undated,
        unnamedRows,
        sample: rows.slice(0, 3),
      },
    };
  };

  /** Clicks "load more" until everything is listed, for at most budgetMs. Call again while more === true. */
  CC.loadAll = async (budgetMs = 35000) => {
    const start = Date.now();
    let clicks = 0;
    for (;;) {
      const p = panel();
      if (!p) return { ok: false, error: 'PANEL_NOT_FOUND' };
      const b = loadMoreButton(p);
      const count = fileRows(table(p)).length;
      if (Date.now() - start > budgetMs) return { ok: true, more: true, count, clicks };
      if (!b) {
        // No button: the list may load the next files when scrolled to the bottom instead.
        if (await scrollForMore(p, count)) { clicks++; continue; }
        return { ok: true, more: false, count, clicks };
      }
      await CCT.userIdle();
      b.click();
      clicks++;
      for (let i = 0; i < 40; i++) {
        await sleep(250);
        if (fileRows(table(panel())).length > count || !loadMoreButton(panel())) break;
      }
    }
  };

  // Scrolls the panel's list to the bottom and waits up to ~4 s for more rows.
  async function scrollForMore(p, count) {
    const t = table(p);
    let box = t && t.parentElement;
    while (box && box !== p.parentElement && !(box.scrollHeight > box.clientHeight + 20 && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentElement;
    const rows = fileRows(t);
    if (rows.length) rows[rows.length - 1].scrollIntoView({ block: 'end' });
    if (box && box !== p.parentElement) box.scrollTop = box.scrollHeight;
    for (let i = 0; i < 16; i++) {
      await sleep(250);
      const q = panel();
      if (q && (fileRows(table(q)).length > count || loadMoreButton(q))) return true;
    }
    return false;
  }

  /** Every file row currently listed. Use summary() first on big accounts. */
  CC.list = (from = 0, to = Infinity) => {
    const p = panel();
    if (!p) return { ok: false, error: 'PANEL_NOT_FOUND' };
    const rows = fileRows(table(p)).map(parseRow);
    return { ok: true, total: rows.length, rows: rows.slice(from, to).map(({ hasButton, verb, verbs, ...r }) => r) };
  };

  /** Compact view for big accounts: counts plus one line per distinct name. */
  CC.summary = () => {
    const p = panel();
    if (!p) return { ok: false, error: 'PANEL_NOT_FOUND' };
    const rows = fileRows(table(p)).map(parseRow);
    const bySurface = {};
    const byName = {};
    for (const r of rows) {
      bySurface[r.surface] = (bySurface[r.surface] || 0) + 1;
      const k = r.name;
      (byName[k] = byName[k] || { name: k, copies: 0, oldest: r.dateISO, newest: r.dateISO, surfaces: new Set() }).copies++;
      if (r.dateISO && (!byName[k].oldest || r.dateISO < byName[k].oldest)) byName[k].oldest = r.dateISO;
      if (r.dateISO && (!byName[k].newest || r.dateISO > byName[k].newest)) byName[k].newest = r.dateISO;
      byName[k].surfaces.add(r.surface);
    }
    const names = Object.values(byName).map((n) => ({ ...n, surfaces: [...n.surfaces] }));
    return {
      ok: true,
      total: rows.length,
      distinctNames: names.length,
      bySurface,
      duplicates: names.filter((n) => n.copies > 1).sort((a, b) => b.copies - a.copies),
    };
  };

  /** Lines as CSV (semicolon separated, Excel friendly) — read in slices for big lists. */
  CC.csv = (from = 0, to = Infinity) => {
    const r = CC.list(from, to);
    if (!r.ok) return r;
    const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    return r.rows.map((x) => [x.name, x.size, x.dateISO || x.date, x.surface, x.location].map(q).join(';')).join('\n');
  };

  // ---------- deletion (background job) ----------

  function confirmDialogFor(name, verb, p) {
    const dialogs = [...document.querySelectorAll('[role=dialog],[role=alertdialog]')].filter((d) => d !== p && !d.contains(p) && !p.contains(d));
    for (const d of dialogs.reverse()) {
      if (!norm(text(d)).includes(name)) continue;
      const btn = [...d.querySelectorAll('button')].find((b) => norm(text(b)) === verb);
      if (btn) return { dialog: d, button: btn };
      return { dialog: d, button: null };
    }
    return null;
  }

  function countKey(key) {
    const p = panel();
    if (!p) return -1;
    return fileRows(table(p)).map(parseRow).filter((r) => r.key === key).length;
  }

  /**
   * Starts deleting in the background. `keys` is the exact list produced by the
   * analysis (repeat a key to delete several identical copies). Returns at once.
   * Poll CC.status(); stop with CC.stop().
   */
  CC.startDelete = (keys, opts = {}) => {
    if (CC.job && CC.job.running) return { ok: false, error: 'ALREADY_RUNNING' };
    const chk = CC.check();
    if (!chk.ok) return { ok: false, error: 'STRUCTURE_CHANGED', problems: chk.problems };
    const verb = chk.info.deleteVerb;
    const pauseMs = Math.max(400, opts.pauseMs || 900);
    const job = (CC.job = { running: true, total: keys.length, deleted: [], skipped: [], failed: [], stopReason: null, startedAt: new Date().toISOString() });

    // A hidden window (minimised, or fully covered) is put to sleep by the browser: claude.ai's
    // confirmation window then never shows up. That is not a page change: wait until the window
    // is visible again and try the same file again, instead of counting failures and stopping.
    let wasHidden = false;
    const onVis = () => { if (document.hidden) wasHidden = true; };
    const waitVisible = async () => {
      while (document.hidden && job.running) { job.pausedHidden = true; await sleep(500); }
      if (job.pausedHidden) { job.pausedHidden = false; await sleep(1500); }
    };
    const closeDialogs = (c) => {
      if (c && c.dialog) { const cancel = [...c.dialog.querySelectorAll('button')].find((b) => norm(text(b)) !== verb); if (cancel) cancel.click(); }
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    };

    // Fast way (works minimised): once claude.ai's own delete request is learnt, send it for the
    // next files. Only when the file's id is certain: the uploads list and the ids seen agree on
    // the count of files with this name and date, and either they are identical copies or all of
    // them are to be deleted (so picking one id or another cannot delete a file meant to stay).
    const rows0 = fileRows(table(panel())).map(parseRow);
    const keyRow = new Map();
    rows0.forEach((r) => { if (!keyRow.has(r.key)) keyRow.set(r.key, r); });
    const groupRows = new Map();
    rows0.forEach((r) => { const g = groupOf(r); if (g) { if (!groupRows.has(g)) groupRows.set(g, []); groupRows.get(g).push(r); } });
    const groupDel = new Map();
    keys.forEach((k) => { const r = keyRow.get(k); const g = r && groupOf(r); if (g) groupDel.set(g, (groupDel.get(g) || 0) + 1); });
    const usedIds = new Set();
    const fastIdFor = (row) => {
      if (!NET.del) return null;
      const g = groupOf(row);
      const rs = g && groupRows.get(g);
      if (!rs) return null;
      const ids = idsOfGroup(g);
      if (ids.length !== rs.length) return null;
      if (!rs.every((r) => r.key === rs[0].key) && groupDel.get(g) !== rs.length) return null;
      return ids.find((id) => !usedIds.has(id)) || null;
    };
    // Ids of files deleted by clicking since `since` (from the requests claude.ai sent).
    const markClicked = (since) => {
      for (const r of NET.recent) {
        if (r.at < since || r.status < 200 || r.status >= 300) continue;
        for (const id of [...(r.url.match(UUID) || []), ...((r.body || '').match(UUID) || [])]) if (NET.files.has(id.toLowerCase())) usedIds.add(id.toLowerCase());
      }
    };

    (async () => {
      CCT.hold();
      document.addEventListener('visibilitychange', onVis);
      let streak = 0;
      let hiddenRetries = 0;
      let pending = null; // { key, before } of a file retried after the window was hidden
      job.fast = 0;
      for (let k = 0; k < keys.length; k++) {
        const key = keys[k];
        if (!job.running) { job.stopReason = job.stopReason || 'STOPPED_BY_USER'; break; }
        let p = panel();
        if (!p) { job.stopReason = 'PANEL_CLOSED'; break; }

        // ---- fast way: no click, no window needed ----
        if (NET.del && !(pending && pending.key === key)) {
          const r0 = fileRows(table(p)).map(parseRow).find((r) => r.key === key);
          const fastId = r0 && r0.name ? fastIdFor(r0) : null;
          if (fastId) {
            usedIds.add(fastId);
            let ok = false;
            try { ok = await requestDelete(fastId); } catch (e) { ok = false; }
            if (ok) { job.deleted.push(key); job.fast++; streak = 0; }
            else { job.failed.push(key); if (++streak >= 3) { job.stopReason = 'THREE_FAILURES_IN_A_ROW'; break; } }
            await sleep(300);
            continue;
          }
        }

        // ---- the normal way: click, like a person ----
        // Never click while the person is using the page: wait until they stop for 3 s.
        if (CCT.userActive()) { job.pausedForUser = true; await CCT.userIdle(); job.pausedForUser = false; }
        await waitVisible();
        if (!job.running) { job.stopReason = job.stopReason || 'STOPPED_BY_USER'; break; }
        p = panel();
        if (!p) { job.stopReason = 'PANEL_CLOSED'; break; }
        // A retried file may have been deleted after all while the window was hidden.
        if (pending && pending.key === key) {
          const n = countKey(key);
          if (n >= 0 && n < pending.before) { job.deleted.push(key); markClicked(pending.at); learnDelete(pending.name, pending.at); pending = null; streak = 0; hiddenRetries = 0; continue; }
        }
        pending = null;
        wasHidden = document.hidden;
        const rows = fileRows(table(p)).map(parseRow);
        const row = rows.find((r) => r.key === key);
        if (!row) { job.skipped.push({ key, why: 'NOT_LISTED' }); continue; }
        if (!row.name) { job.skipped.push({ key, why: 'UNNAMED_NEVER_DELETED' }); continue; }
        const before = rows.filter((r) => r.key === key).length;
        const clickedAt = Date.now();
        const retryHidden = async (c) => {
          closeDialogs(c);
          hiddenRetries++;
          pending = { key, before, at: clickedAt, name: row.name };
          k--; // same file again
          await waitVisible();
        };
        const tr = fileRows(table(p))[row.i];
        const btn = deleteButton(tr, row.name, verb);
        if (!btn) {
          job.stopReason = 'BUTTON_CHANGED'; break;
        }
        btn.click();
        let c = null;
        // The confirmation can take several seconds when claude.ai is slow: wait up to 10 s.
        for (let i = 0; i < 50 && !(c && c.button); i++) { await sleep(200); c = confirmDialogFor(row.name, verb, p); }
        if (!c || !c.button) {
          if ((wasHidden || document.hidden) && hiddenRetries < 5) { await retryHidden(c); continue; }
          // Close whatever opened, count it as a failure, and stop only after 3 in a row.
          closeDialogs(c);
          job.failed.push(key);
          if (++streak >= 3) { job.stopReason = 'CONFIRM_NOT_FOUND'; break; }
          await sleep(3000);
          continue;
        }
        c.button.click();
        let gone = false;
        for (let i = 0; i < 30; i++) { await sleep(250); const n = countKey(key); if (n >= 0 && n < before) { gone = true; break; } }
        if (gone) {
          job.deleted.push(key); streak = 0; hiddenRetries = 0;
          await sleep(300); // let the request's answer arrive before reading it
          markClicked(clickedAt);
          learnDelete(row.name, clickedAt);
        }
        else if ((wasHidden || document.hidden) && hiddenRetries < 5) { await retryHidden(null); continue; }
        else { job.failed.push(key); streak++; if (streak >= 3) { job.stopReason = 'THREE_FAILURES_IN_A_ROW'; break; } }
        await sleep(pauseMs);
      }
      job.running = false;
      job.finishedAt = new Date().toISOString();
      if (!job.stopReason) job.stopReason = 'DONE';
      document.removeEventListener('visibilitychange', onVis);
      for (const id of usedIds) NET.files.delete(id);
      // Files deleted the fast way still show in the open list: close it, so the next
      // analysis opens it again and reads it fresh.
      if (job.fast) { try { closeDialogs(null); location.hash = ''; } catch (e) { /* ignore */ } }
      CCT.free();
    })().catch((e) => { job.running = false; job.stopReason = job.stopReason || 'ERROR: ' + e.message; document.removeEventListener('visibilitychange', onVis); CCT.free(); });

    return { ok: true, started: keys.length, verb, pauseMs };
  };

  CC.stop = () => {
    if (CC.job) { CC.job.running = false; CC.job.stopReason = 'STOPPED_BY_USER'; }
    return CC.status();
  };

  /** Progress. `since` lets the caller fetch only new deleted keys for its journal. */
  CC.status = (since = 0) => {
    const j = CC.job;
    if (!j) return { running: false, job: null };
    return {
      running: j.running,
      total: j.total,
      deletedCount: j.deleted.length,
      failedCount: j.failed.length,
      skippedCount: j.skipped.length,
      stopReason: j.running ? null : j.stopReason,
      pausedForUser: !!j.pausedForUser,
      pausedHidden: !!j.pausedHidden,
      fastCount: j.fast || 0,
      fastReady: !!NET.del,
      hiddenTab: document.hidden,
      newDeleted: j.deleted.slice(since),
      failed: j.failed,
      skipped: j.skipped,
    };
  };

  return { loaded: true, version: CC.version };
})();
