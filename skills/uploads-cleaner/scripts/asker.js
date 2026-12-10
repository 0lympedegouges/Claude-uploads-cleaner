/*
 * uploads-cleaner — ask the conversation or project that is open on screen which of
 * its files it still needs, wait for the answer, and parse it.
 *
 * THIS WRITES ONE MESSAGE in the open conversation and uses some of the user's
 * quota. Only call it after the user agreed to the estimate (SKILL.md, Analyse 2).
 *
 *   __asker.ask(questionText)  → starts in the background, returns at once
 *   __asker.status()           → { state: 'waiting' | 'done' | 'error', answer, parsed }
 *
 * parsed = { cannotTell: bool, none: bool (no files here), files: { 'name.pdf': { verdict, copies } } }
 * Lines that do not match the expected format are ignored; the skill treats
 * missing files as DOUBT.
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
  const A = (window.__asker = { job: null });

  const composer = () =>
    [...document.querySelectorAll('textarea, [contenteditable="true"][role="textbox"], div[contenteditable="true"]')]
      .filter((e) => e.offsetParent !== null)
      .pop();

  // Several "Send" buttons can exist (feedback, other panels): take the closest one to the composer.
  const SEND = /^(envoyer|send)( le message| message)?$/i;
  const sendButton = (box) => {
    for (let el = box; el && el !== document.body; el = el.parentElement) {
      const b = [...el.querySelectorAll('button[aria-label]')].find((x) => SEND.test(x.getAttribute('aria-label').trim()) && !x.disabled);
      if (b) return b;
    }
    return null;
  };

  // Assistant messages carry an action button labelled "… Claude a répondu : …" / "… Claude replied: …".
  const assistantMessages = () =>
    [...document.querySelectorAll('[aria-label]')]
      .filter((e) => /(claude a répondu|claude replied)\s*:/i.test(e.getAttribute('aria-label')))
      .map((e) => e.closest('[data-message-id], [role="article"], li, article') || e.parentElement)
      .filter(Boolean);

  function typeInto(el, text) {
    el.focus();
    if (el.tagName === 'TEXTAREA') {
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
      setter.call(el, text);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    } else {
      document.execCommand('selectAll', false, null);
      document.execCommand('insertText', false, text);
    }
  }

  A.parse = (answer) => {
    const out = { cannotTell: /\bCANNOT_TELL\b/.test(answer), none: /^\s*NONE\s*$/m.test(answer), files: {} };
    for (const line of answer.split('\n')) {
      const m = line.trim().match(/^(USELESS|USEFUL|DOUBT)\s*:\s*(.+?)(?:\s*[×x]\s*(\d+))?\s*$/);
      if (m) out.files[m[2].trim()] = { verdict: m[1], copies: m[3] ? Number(m[3]) : 1 };
    }
    return out;
  };

  A.ask = (question, timeoutMs = 180000) => {
    if (A.job && A.job.state === 'waiting') return { ok: false, error: 'ALREADY_WAITING' };
    const box = composer();
    if (!box) return { ok: false, error: 'NO_COMPOSER' };
    // The message list is virtualised (old messages leave the page), so compare the
    // LAST assistant message before and after sending instead of counting messages.
    const lastText = () => { const m = assistantMessages(); return m.length ? m[m.length - 1].innerText.trim() : ''; };
    const before = lastText();
    const job = (A.job = { state: 'waiting', startedAt: Date.now(), answer: null, parsed: null });
    (async () => {
      CCT.hold();
      try {
        await CCT.userIdle();
        typeInto(box, question);
        await sleep(600);
        const b = sendButton(box);
        if (!b) { job.state = 'error'; job.error = 'NO_SEND_BUTTON'; return; }
        b.click();
        // Wait for a new assistant message whose text stops changing.
        let last = '', stable = 0;
        while (Date.now() - job.startedAt < timeoutMs) {
          await sleep(2000);
          const txt = lastText();
          if (!txt || txt === before) continue;
          if (txt && txt === last) { if (++stable >= 3) break; } else { stable = 0; last = txt; }
        }
        job.answer = last;
        job.parsed = A.parse(last || '');
        job.state = last ? 'done' : 'error';
        if (!last) job.error = 'NO_ANSWER';
      } catch (e) { job.state = 'error'; job.error = e.message; }
      finally { CCT.free(); }
    })();
    return { ok: true };
  };

  A.status = () => A.job || { state: 'idle' };

  return { loaded: true };
})();
