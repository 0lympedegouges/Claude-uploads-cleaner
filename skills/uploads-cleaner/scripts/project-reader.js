/*
 * uploads-cleaner — automatic reader for projects AND conversations.
 *
 * Reads, never writes: it opens every project (every thread inside it, resolved
 * ones included) and every conversation (active and archived), loads the whole
 * history, and notes the names of the files that appear. Nothing is sent, so it
 * costs no message quota. It runs in the page's background; poll __reader.status().
 *
 * Usage (browser JavaScript tool, on any claude.ai page):
 *   1. paste this file once
 *   2. __reader.start({ readOnly: ['Work project'] })     // protected = read, never asked, never cleaned
 *      options: only: [paths], skip: [paths] (resume), chats: false (projects only)
 *   3. every ~40 s: __reader.status()  (pausedForUser: the person is using the tab;
 *      reading waits until they stop for 3 s, then goes back to the page it was reading)
 *   4. when done: __reader.summary() (cheap), results in localStorage 'uploads-cleaner-crawl'
 *      (shared by every claude.ai tab) and __reader.result()
 *
 * Each place gets:
 *   files      { "name.ext": copies }   names seen (attachments, downloads, images with a name)
 *   unnamed    number of attachments shown WITHOUT a name (image thumbnails…). They cannot be
 *              matched to the uploads page, so the skill must treat this place as not fully known.
 *   complete   false if anything could not be read (history not fully loaded, threads missed…)
 *
 * Navigation uses the app's own router (history.pushState + popstate) when no link
 * is on screen, so the script survives moving between pages. Verified on claude.ai
 * in December 2026.
 */
(() => {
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
  const norm = (s) => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

  // Matched by meaning in several languages; extend when needed.
  const LOAD_EARLIER = /^(charger les messages précédents|load (earlier|previous|older) messages|show (earlier|previous|older) messages)$/i;
  const RESOLVED = /^(résolu|resolved|done|terminé)\s*·/i;
  const DOWNLOAD = /^(télécharger|download)\s+(.+\.[A-Za-z0-9]{1,6})$/i;
  const FILE_NAME = /^[^\n\/\\]{1,150}\.(png|jpe?g|gif|webp|heic|pdf|docx?|xlsx?|csv|pptx?|txt|md|json|zip|mp4|mov|mp3|wav|m4a|html?|css|js|py|ps1|bat|xml|svg|odt|ods|rtf|epub)$/i;
  const FILE_SRC = /\/files\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\//i;
  const FILTER_BUTTON = /^(filtrer|filter|actives?|active)$/i;
  const ARCHIVED = /^(archivées?|archived)$/i;
  const LOAD_MORE_LIST = /^(charger plus|afficher plus|load more|show more)$/i;

  const moreButton = () => [...document.querySelectorAll('button')].find((b) => LOAD_EARLIER.test(b.innerText.trim()));
  const mainEl = () => document.querySelector('main') || document.body;

  // ---------- collecting ----------

  const clean = (n) => (n || '').replace(/^[—–-]\s+/, '').replace(/^(claude a répondu|claude replied)\s*:\s*/i, '').trim();

  function collect(P) {
    const scope = mainEl();
    const counts = {};
    const bump = (n) => { n = clean(n); if (n.length < 200 && FILE_NAME.test(n)) counts[n] = (counts[n] || 0) + 1; };
    scope.querySelectorAll('button[aria-label],a[aria-label]').forEach((b) => {
      const label = b.getAttribute('aria-label');
      const m = label.match(DOWNLOAD);
      if (m) { bump(m[2]); return; }
      // Any language: "<verb> <file.ext>". Seeing a name too many is safe: the file is then
      // treated as mentioned somewhere, so it is kept or put in doubt, never deleted as an orphan.
      const any = label.match(/^\S+(?:\s\S+)?\s+([^\n\/\\]{1,150}\.[A-Za-z0-9]{1,6})$/);
      if (any) bump(any[1]);
    });
    scope.querySelectorAll('img[alt]').forEach((i) => bump(i.getAttribute('alt')));
    scope.querySelectorAll('*').forEach((e) => { if (e.children.length === 0) bump(e.textContent.trim()); });
    for (const k in counts) P.files[k] = Math.max(P.files[k] || 0, counts[k]);
    // Attachments without a visible name: image previews served from /files/<id>/.
    scope.querySelectorAll('img[src]').forEach((i) => {
      const m = (i.getAttribute('src') || '').match(FILE_SRC);
      if (m && !FILE_NAME.test(clean(i.getAttribute('alt')))) P._unnamed[m[1]] = 1;
    });
  }

  // ---------- navigation ----------

  async function settle() {
    for (let i = 0; i < 20; i++) { await sleep(500); const m = document.querySelector('main'); if (m && m.innerText.length > 200) break; }
    await sleep(1500);
  }

  function arrived(href) {
    const [path, query] = href.split('?');
    if (location.pathname !== path) return false;
    if (!query) return true;
    return location.search.includes(query.replace(/^thread=/, ''));
  }

  async function go(href) {
    if (arrived(href)) { await settle(); return true; }
    const a = [...document.querySelectorAll('a')].find((x) => x.getAttribute('href') === href);
    if (a) a.click();
    else { history.pushState({}, '', href); dispatchEvent(new PopStateEvent('popstate', { state: {} })); }
    for (let i = 0; i < 30; i++) { await sleep(300); if (arrived(href)) break; }
    await settle();
    return arrived(href);
  }

  // Opening a project often re-opens its last thread, hiding the thread list. Escape closes it.
  async function closeThread() {
    for (let i = 0; i < 5 && location.search.includes('thread='); i++) {
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      for (const t of [document.body, document, window]) t.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true }));
      await sleep(800);
    }
    await sleep(800);
    return !location.search.includes('thread=');
  }

  // "Resolved · n" is a toggle: click only if it reveals more threads, else undo.
  async function expandResolved() {
    for (const b of [...document.querySelectorAll('button,[role=button]')].filter((x) => RESOLVED.test(x.innerText.trim()))) {
      if (b.getAttribute('aria-expanded') === 'true') continue;
      const before = document.querySelectorAll('a[href*="thread="]').length;
      b.click();
      await sleep(1200);
      if (document.querySelectorAll('a[href*="thread="]').length < before) { b.click(); await sleep(1200); }
    }
  }

  // Thread group headers read "Waiting for you · 1", "Resolved · 2" (often split over lines).
  function announcedThreads() {
    const seen = new Set();
    let n = 0;
    for (const e of document.querySelectorAll('body *')) {
      const t = (e.innerText || '').trim();
      if (!t || t.length > 60) continue;
      const m = t.replace(/\s+/g, ' ').match(/^([^·]{2,40}?) · (\d+)$/);
      if (!m) continue;
      if ([...e.children].some((c) => /·\s*\d+\s*$/.test((c.innerText || '').trim()))) continue; // innermost only
      if (seen.has(m[1])) continue;
      seen.add(m[1]);
      n += Number(m[2]);
    }
    return n;
  }

  const threadLinks = (href) =>
    [...new Set([...document.querySelectorAll('a[href*="thread="]')].map((a) => a.getAttribute('href')).filter((h) => h.startsWith(href)))];

  // ---------- loading a whole history ----------

  function scroller() {
    return [...mainEl().querySelectorAll('*')]
      .filter((e) => e.scrollHeight > e.clientHeight + 100 && /auto|scroll/.test(getComputedStyle(e).overflowY))
      .sort((a, b) => b.scrollHeight - a.scrollHeight)[0];
  }

  // If the person used the tab (scrolled, clicked, typed), wait until they stop, then make
  // sure we are still on the page being read; if they went elsewhere, come back to it.
  async function backTo(href) {
    const C = window.__crawl;
    if (CCT.userActive()) {
      if (C) C.pausedForUser = true;
      await CCT.userIdle();
      if (C) C.pausedForUser = false;
    }
    if (href && !arrived(href)) return go(href);
    return true;
  }

  // Lists are virtualised: collect after EVERY step, never only at the end.
  // Projects page history with a "load earlier" button; chats load as you scroll up.
  // Reading is cumulative (a name seen once stays seen), so if the person scrolls the
  // page meanwhile, nothing is lost: reading simply carries on from where the page is.
  // The top is reached only when the history stops growing for ~3 s.
  async function loadWholeHistory(P, href, maxSteps = 800) {
    collect(P);
    let still = 0, lastHeight = -1;
    for (let i = 0; i < maxSteps; i++) {
      if (!(await backTo(href))) return false;
      if (window.__crawl && !window.__crawl.running) return false;
      const b = moreButton();
      if (b) { b.scrollIntoView(); b.click(); await sleep(1200); collect(P); still = 0; continue; }
      const s = scroller();
      if (!s || s.scrollTop <= 0) {
        const h = s ? s.scrollHeight : 0;
        if (h === lastHeight) { if (++still >= 3) break; } else { still = 0; lastHeight = h; }
        await sleep(1000);
        collect(P);
        continue;
      }
      still = 0;
      s.scrollTop = Math.max(0, s.scrollTop - s.clientHeight * 0.9);
      await sleep(700);
      collect(P);
    }
    return !moreButton();
  }

  // ---------- places ----------

  const newPlace = (kind, name) => ({ kind, name, files: {}, _unnamed: {}, threads: 0, threadsAnnounced: 0, complete: true, protected: false });

  function finish(P, readOnly) {
    P.unnamed = Object.keys(P._unnamed || {}).length;
    P.protected = readOnly.includes(norm(P.name));
    delete P._unnamed;
  }

  function projectLinks() {
    const map = new Map();
    document.querySelectorAll('a[href^="/code/project/"], a[href^="/project/"]').forEach((a) => {
      const href = a.getAttribute('href').split('?')[0];
      if (!map.has(href)) map.set(href, a.innerText.trim() || '');
    });
    return [...map.entries()];
  }

  async function readProject(C, href, label) {
    const P = (C.places[href] = newPlace('project', label));
    if (!(await go(href))) { P.complete = false; C.errors.push('cannot open ' + href); return P; }
    P.name = document.title.split(' - ')[0].trim() || label;
    if (!(await closeThread())) { P.complete = false; C.errors.push('cannot close thread in ' + P.name); }
    await settle();
    if (!(await loadWholeHistory(P, href))) P.complete = false;
    await backTo(href);
    if (!(await closeThread())) { P.complete = false; C.errors.push('cannot close thread in ' + P.name); }
    await expandResolved();
    const threads = threadLinks(href);
    P.threads = threads.length;
    P.threadsAnnounced = announcedThreads();
    if (P.threadsAnnounced > threads.length) { P.complete = false; C.errors.push(`${P.name}: ${P.threadsAnnounced} threads announced, ${threads.length} found`); }
    for (const t of threads) {
      if (!C.running) { P.complete = false; break; }
      if (!(await go(t))) { P.complete = false; C.errors.push('cannot open thread ' + t); continue; }
      if (!(await loadWholeHistory(P, t))) P.complete = false;
      await closeThread();
      await backTo(href);
      await closeThread();
      await expandResolved();
    }
    return P;
  }

  async function chatLinksFromList(C) {
    let listHref = '/chats';
    const links = new Map();
    const grab = () => mainEl().querySelectorAll('a[href^="/chat/"]').forEach((a) => {
      const h = a.getAttribute('href').split('?')[0];
      if (!links.has(h)) links.set(h, a.innerText.trim().split('\n')[0]);
    });
    const scrollAll = async () => {
      let same = 0, last = -1;
      for (let i = 0; i < 400 && same < 3; i++) {
        if (!C.running) return;
        await backTo(listHref);
        grab();
        const s = scroller();
        if (s) s.scrollTop = s.scrollHeight; else window.scrollTo(0, document.body.scrollHeight);
        const more = [...mainEl().querySelectorAll('button')].find((b) => LOAD_MORE_LIST.test(b.innerText.trim()));
        if (more) more.click();
        await sleep(900);
        same = links.size === last ? same + 1 : 0;
        last = links.size;
      }
    };
    if (!(await go('/chats'))) { C.errors.push('cannot open conversation list'); C.chatsComplete = false; return links; }
    await scrollAll();
    // Archived conversations have their own list (verified December 2026: /chats?surface=archived).
    listHref = '/chats?surface=archived';
    if (await go(listHref)) { await scrollAll(); return links; }
    listHref = '/chats';
    // Fallback: the list filter menu ("Filter ▾" → "Archived").
    const filter = [...mainEl().querySelectorAll('button')].find((b) => FILTER_BUTTON.test(b.innerText.trim()));
    if (filter) {
      filter.click();
      await sleep(800);
      const item = [...document.querySelectorAll('[role=menuitemradio],[role=menuitem],[role=option]')].find((x) => ARCHIVED.test(x.innerText.trim()));
      if (item) { item.click(); await sleep(2000); await scrollAll(); }
      else { C.errors.push('archived filter not found'); C.chatsComplete = false; }
    } else { C.errors.push('conversation filter not found'); C.chatsComplete = false; }
    return links;
  }

  // ---------- public API ----------

  const R = (window.__reader = {});

  R.start = (opts = {}) => {
    if (window.__crawl && window.__crawl.running) return { ok: false, error: 'ALREADY_RUNNING' };
    const readOnly = (opts.readOnly || []).map(norm);
    const skip = new Set(opts.skip || []);
    const saved = JSON.parse(localStorage.getItem('uploads-cleaner-crawl') || '{}');
    const C = (window.__crawl = {
      running: true, startedAt: new Date().toISOString(), log: [], errors: [], chatsComplete: true,
      places: opts.skip ? saved.places || {} : {},
    });
    const save = () => localStorage.setItem('uploads-cleaner-crawl', JSON.stringify({ places: C.places, chatsComplete: C.chatsComplete, errors: C.errors, done: !!C.done, stopped: !!C.stopped, updatedAt: new Date().toISOString() }));

    (async () => {
      CCT.hold();
      try {
        const projects = projectLinks().filter(([h]) => !skip.has(h) && (!opts.only || opts.only.includes(h)));
        C.total = projects.length;
        for (const [href, label] of projects) {
          if (!C.running) break;
          try {
            const P = await readProject(C, href, label);
            finish(P, readOnly);
            C.log.push(`${P.name}: ${Object.keys(P.files).length} names, ${P.unnamed} unnamed, ${P.threads} threads`);
          } catch (e) {
            C.errors.push(href + ': ' + e.message);
            if (C.places[href]) { C.places[href].complete = false; finish(C.places[href], readOnly); }
          }
          save();
        }
        if (opts.chats !== false && C.running && !opts.only) {
          const chats = [...(await chatLinksFromList(C)).entries()].filter(([h]) => !skip.has(h));
          C.total += chats.length;
          for (const [href, title] of chats) {
            if (!C.running) break;
            const P = (C.places[href] = newPlace('chat', title));
            try {
              if (!(await go(href))) { P.complete = false; C.errors.push('cannot open ' + href); }
              else if (!(await loadWholeHistory(P, href))) P.complete = false;
            } catch (e) { P.complete = false; C.errors.push(href + ': ' + e.message); }
            finish(P, readOnly);
            save();
          }
          C.log.push(`${chats.length} conversations read`);
        }
      } catch (e) {
        C.errors.push('reader: ' + e.message);
      } finally {
        C.stopped = !C.running; // stop() was called before the end
        C.running = false; C.done = !C.stopped; C.finishedAt = new Date().toISOString();
        save();
        CCT.free();
      }
    })();
    return { ok: true };
  };

  R.stop = () => { if (window.__crawl) window.__crawl.running = false; return R.status(); };

  R.status = () => {
    const C = window.__crawl;
    if (!C) return { running: false };
    return {
      running: C.running, done: Object.keys(C.places).length, total: C.total, last: C.log.slice(-2), errors: C.errors.length,
      finished: !!C.done,
      pausedForUser: !!C.pausedForUser,   // the person is using the tab: reading waits, then resumes
      hiddenTab: document.hidden,          // a hidden tab may stop the page from loading history: keep its window visible
    };
  };

  /** One line per place, no file lists — cheap to read. */
  R.summary = () => {
    const places = (window.__crawl && window.__crawl.places) || (JSON.parse(localStorage.getItem('uploads-cleaner-crawl') || '{}').places || {});
    return Object.values(places).map((p) => `${p.kind} ${p.name}: ${Object.keys(p.files).length} names, ${p.unnamed} unnamed, threads ${p.threads}/${p.threadsAnnounced}${p.complete ? '' : ' INCOMPLETE'}${p.protected ? ' PROTECTED' : ''}`);
  };

  // Used by the bookmarklet panel to move between pages the same way the reader does.
  R._go = go;
  R._closeThread = closeThread;
  R._settle = settle;

  R.result = () => JSON.parse(localStorage.getItem('uploads-cleaner-crawl') || 'null');

  return { loaded: true };
})();
