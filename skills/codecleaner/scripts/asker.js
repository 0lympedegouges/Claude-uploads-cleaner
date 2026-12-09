/*
 * codecleaner — ask the conversation or project that is open on screen which of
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
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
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
      try {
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
    })();
    return { ok: true };
  };

  A.status = () => A.job || { state: 'idle' };

  return { loaded: true };
})();
