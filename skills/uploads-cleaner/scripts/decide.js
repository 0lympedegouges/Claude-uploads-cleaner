/*
 * uploads-cleaner — decision step, run on the "Uploaded files" page AFTER
 * uploads-page.js is loaded and the reader (project-reader.js) has finished.
 *
 * It applies the SKILL.md decision rules to every uploaded file, in the page,
 * so the (possibly huge) lists never have to go through the conversation.
 *
 *   __decide.run({
 *     today: '2026-12-09',
 *     minAgeDays: 30,
 *     protectedKeywords: ['acme'],
 *     keepNames: ['contract.pdf'],          // names the user or the projects said to keep
 *     answers: { '<place path>': { 'file.pdf': 'USELESS' | 'USEFUL' | 'DOUBT' } },  // optional
 *     answeredNone: ['<place path>'],         // places whose answer was "I need none of my files"
 *     orphanPolicy: 'delete' (default) | 'doubt' | 'keep',
 *     alreadyDeleted: ['<key>'],              // keys deleted by earlier cleanings: their copies were
 *                                             // "used up", so the same answers never vouch for another copy
 *   })  → counts per status/reason, and whether orphans could be deleted (and why not)
 *
 *   __decide.plan()               → the full plan (also in localStorage 'uploads-cleaner-plan')
 *   __decide.keys('delete')       → exact keys to pass to __cc.startDelete
 *   __decide.reportData(lang)     → compact JSON for templates/report.html
 *   __decide.move(keys, status)   → apply a user redirection ("keep these", "delete those")
 */
(() => {
  const N = (s) => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’']/g, '').replace(/\s+/g, ' ').trim();
  const D = (window.__decide = {});
  const IMAGE = /\.(png|jpe?g|gif|webp|heic|bmp|tiff?)$/i;
  const CHAT_SURFACE = /^(conversations?|chats?|discussions?)$/i; // uploads made in a normal chat

  D.run = (o = {}) => {
    if (!window.__cc || !__cc.list) return { ok: false, error: 'LOAD uploads-page.js FIRST' };
    const crawl = JSON.parse(localStorage.getItem('uploads-cleaner-crawl') || 'null');
    if (!crawl || !crawl.places) return { ok: false, error: 'RUN THE READER FIRST' };
    const today = new Date(o.today || new Date().toISOString().slice(0, 10));
    const minAge = Number.isFinite(o.minAgeDays) ? o.minAgeDays : 30;
    const keywords = (o.protectedKeywords || []).map(N).filter(Boolean);
    const keepNames = new Set((o.keepNames || []).map(N));
    const answers = o.answers || {};
    const none = new Set(o.answeredNone || []);
    const policy = o.orphanPolicy || 'delete';
    const consumed = {};
    for (const k of o.alreadyDeleted || []) { const n = N(String(k).split(' | ')[0]); consumed[n] = (consumed[n] || 0) + 1; }

    // Who mentions which name, and how many copies.
    const protectedNames = {};
    const claims = {}; // name -> [{ place, copies, verdict }]
    const notes = [];
    // allRead: every place was read to the end. Unnamed attachments are image thumbnails, so they
    // only cast doubt on IMAGE orphans uploaded on the same surface (chat vs project/code).
    let allRead = crawl.chatsComplete !== false;
    const unnamedIn = { chat: 0, project: 0 };
    if (crawl.chatsComplete === false) notes.push('conversations: the list (or the archived list) could not be fully read');
    for (const [path, p] of Object.entries(crawl.places)) {
      if (!p.complete) { allRead = false; notes.push(`${p.name}: not fully read`); }
      if (p.unnamed > 0) { unnamedIn[p.kind === 'chat' ? 'chat' : 'project'] += p.unnamed; notes.push(`${p.name}: ${p.unnamed} images without a visible name (image orphans of that kind stay in doubt)`); }
      for (const [name, copies] of Object.entries(p.files)) {
        const n = N(name);
        if (p.protected) { protectedNames[n] = Math.max(protectedNames[n] || 0, copies); continue; }
        let verdict = 'DOUBT';
        const a = answers[path];
        if (a && a[name]) verdict = a[name];
        else if (none.has(path)) verdict = 'USELESS';
        else if (a) verdict = 'DOUBT';
        (claims[n] = claims[n] || []).push({ place: p.name, copies, verdict });
      }
    }

    const rows = __cc.list().rows;
    const copies = {};
    rows.forEach((r) => { const n = N(r.name); copies[n] = (copies[n] || 0) + 1; });
    // Rank of each copy among those with the same name, oldest first: when only some copies
    // can be deleted, the oldest go and the newest stays.
    const rank = new Map();
    const byName = {};
    rows.forEach((r) => { (byName[N(r.name)] = byName[N(r.name)] || []).push(r); });
    for (const g of Object.values(byName)) g.slice().sort((a, b) => String(a.dateISO || '').localeCompare(String(b.dateISO || ''))).forEach((r, i) => rank.set(r, i));
    const plan = rows.map((r) => {
      const n = N(r.name);
      const out = { key: r.key, name: r.name, size: r.size, date: r.dateISO || r.date, surface: r.surface, duplicateOf: copies[n], owners: (claims[n] || []).map((c) => c.place) };
      const set = (status, reason) => Object.assign(out, { status, reason });
      if (!r.name) return set('keep', 'unnamed');
      if (keywords.some((k) => n.includes(k))) return set('keep', 'protected_keyword');
      if (!r.dateISO) return set('keep', 'unknown_age');
      if ((today - new Date(r.dateISO)) / 864e5 < minAge) return set('keep', 'too_recent');
      if (keepNames.has(n)) return set('keep', 'useful');
      if (protectedNames[n]) return set('keep', 'protected_project');
      const c = claims[n];
      if (!c) {
        if (policy === 'keep') return set('keep', 'nobody_vouched');
        if (policy !== 'delete' || !allRead) return set('doubt', 'orphan');
        const image = IMAGE.test(r.name);
        const side = CHAT_SURFACE.test(r.surface) ? 'chat' : 'project';
        if (image && unnamedIn[side] > 0) return set('doubt', 'orphan_image');
        return set('delete', 'orphan');
      }
      if (c.some((x) => x.verdict === 'USEFUL')) return set('keep', 'useful');
      if (c.some((x) => x.verdict !== 'USELESS')) return set('doubt', 'doubt_answer');
      // Several copies received by different chats or projects: the user decides.
      if (copies[n] > 1 && new Set(c.map((x) => x.place)).size > 1) return set('doubt', 'several_owners');
      const claimed = c.reduce((s, x) => s + x.copies, 0) - (consumed[n] || 0);
      return rank.get(r) < claimed ? set('delete', 'useless') : set('doubt', 'count_mismatch');
    });

    // Duplicates: the newest copy of a group that is not wholly deletable is always kept.
    const groups = {};
    plan.forEach((p) => { if (p.name) (groups[N(p.name) + '|' + p.size] = groups[N(p.name) + '|' + p.size] || []).push(p); });
    for (const g of Object.values(groups)) {
      if (g.length < 2 || g.every((p) => p.status === 'delete')) continue;
      g.sort((a, b) => String(b.date).localeCompare(String(a.date)));
      g.slice(1).forEach((p) => { if (p.status === 'keep' && p.reason === 'nobody_vouched') Object.assign(p, { status: 'doubt', reason: 'extra_copy' }); });
    }

    D._plan = plan;
    localStorage.setItem('uploads-cleaner-plan', JSON.stringify(plan));
    const counts = {};
    plan.forEach((p) => { const k = p.status + ':' + p.reason; counts[k] = (counts[k] || 0) + 1; });
    return {
      ok: true,
      total: plan.length,
      delete: plan.filter((p) => p.status === 'delete').length,
      doubt: plan.filter((p) => p.status === 'doubt').length,
      keep: plan.filter((p) => p.status === 'keep').length,
      counts,
      orphansDeletable: policy === 'delete' && allRead,
      notes: notes.slice(0, 10),
    };
  };

  D.plan = () => D._plan || JSON.parse(localStorage.getItem('uploads-cleaner-plan') || '[]');
  D.keys = (status = 'delete') => D.plan().filter((p) => p.status === status).map((p) => p.key);

  D.move = (keys, status) => {
    const set = new Set(keys);
    const plan = D.plan();
    let n = 0;
    plan.forEach((p) => { if (set.has(p.key) && p.name) { p.status = status; p.reason = 'user_choice'; n++; } });
    D._plan = plan;
    localStorage.setItem('uploads-cleaner-plan', JSON.stringify(plan));
    return { moved: n };
  };

  /** Data for templates/report.html. `keepDetail: false` summarises kept files to keep it small. */
  D.reportData = (lang = 'en', kind = 'analysis', opts = {}) => {
    const plan = D.plan();
    const files = opts.keepDetail === false ? plan.filter((p) => p.status !== 'keep') : plan;
    return { lang, kind, generatedAt: new Date().toISOString(), files, keptSummary: opts.keepDetail === false ? plan.filter((p) => p.status === 'keep').reduce((a, p) => ((a[p.reason] = (a[p.reason] || 0) + 1), a), {}) : undefined };
  };

  return { loaded: true };
})();
