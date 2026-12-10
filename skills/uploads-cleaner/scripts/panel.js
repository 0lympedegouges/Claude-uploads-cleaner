/*
 * uploads-cleaner — the bookmarklet panel: the whole cleanup without Claude at the controls.
 *
 * Works for everyone with a browser signed in to claude.ai, free plan included.
 * The bookmarklet (built by tools/build-bookmarklet.mjs) bundles uploads-page.js,
 * project-reader.js, asker.js, decide.js, this file and the report template, then
 * calls __ccPanel.open(). Same rules, same safety as the skill:
 *   - Analyse deletes nothing;
 *   - asking the chats is optional, announced (one message each, uses quota) and needs a click;
 *   - deleting needs a second, explicit click on "Yes, delete N files permanently".
 * Settings, answers, the reading and the plan stay in this browser (localStorage).
 * No network call of its own, no internal API: it uses the page like a person.
 */
(() => {
  // Bump when the panel changes: a panel left on the page by an older version is replaced, not reused.
  const BUILD = '2026-12-10.5';
  const old = document.getElementById('uploads-cleaner-panel');
  if (window.__ccPanel && old) {
    if (window.__ccPanel.build === BUILD) { window.__ccPanel.show(); return { loaded: true }; }
    // Hide it rather than remove it: the old panel's own watcher would put a removed panel back.
    old.id = 'uploads-cleaner-panel-old';
    old.style.cssText = 'display:none !important';
  }
  const PANEL_ID = 'uploads-cleaner-panel';
  const sleep = (window.__ccTime && window.__ccTime.sleep) || ((ms) => new Promise((r) => setTimeout(r, ms)));
  const store = {
    get: (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } },
    set: (k, v) => localStorage.setItem(k, JSON.stringify(v)),
  };
  const norm = (s) => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const LANGS = ['fr', 'en', 'es', 'zh', 'ar'];
  const pick = (s) => { const l = (s || '').slice(0, 2).toLowerCase(); return LANGS.includes(l) ? l : null; };
  const lang = pick(document.documentElement.lang) || pick(navigator.language) || 'en';
  // The page reading recognises claude.ai's buttons in French and English (other languages:
  // the panel says so, and anything it cannot read stays "in doubt", so nothing is lost).
  const pageLangOk = !document.documentElement.lang || /^(fr|en)/i.test(document.documentElement.lang);
  const ISSUES = 'https://github.com/0lympedegouges/Claude-uploads-cleaner/issues';

  const T = {
    fr: {
      title: 'Claude Uploads Cleaner',
      intro: 'Nettoie vos fichiers importés sur claude.ai. Au moindre doute, on garde.',
      notAffiliated: 'Projet indépendant et non officiel. Ni affilié à Anthropic, ni approuvé par Anthropic.',
      pageLang: 'Votre claude.ai est dans une langue que la lecture ne connaît pas encore. Pour une analyse complète, passez l\'interface de claude.ai en anglais ou en français le temps du nettoyage. Sinon, les fichiers non reconnus resteront « en doute » et seront gardés.',
      settings: 'Réglages', save: 'Enregistrer', saved: 'Enregistré.',
      minAge: 'Ignorer les fichiers de moins de (jours)',
      projects: 'Projets ou conversations à ne jamais toucher (un par ligne)',
      keywords: 'Mots qui protègent un fichier s\'ils sont dans son nom (un par ligne)',
      orphans: 'Fichiers retrouvés nulle part (conversation supprimée)',
      orphanDelete: 'à supprimer (conseillé)', orphanDoubt: 'en doute', orphanKeep: 'à garder',
      step1: '1. Lire vos projets et conversations',
      step1help: 'Gratuit, rien n\'est envoyé. Cet onglet va passer d\'une page à l\'autre : laissez-le ouvert et visible (une petite fenêtre suffit). Si vous faites défiler ou cliquez, la lecture se met en pause puis reprend.',
      read: 'Lire', resume: 'Reprendre la lecture', reread: 'Tout relire', stop: 'Arrêter',
      reading: (d, t) => `Lecture : ${d}${t ? ' / ' + t : ''} endroits lus`,
      readDone: (n, inc) => `Lecture terminée : ${n} endroits lus${inc ? `, dont ${inc} incomplets` : ''}.`,
      paused: 'En pause pendant que vous utilisez l\'onglet…',
      hidden: 'Onglet caché : remettez-le au premier plan, sinon la page peut cesser de charger.',
      fastOn: 'Mode rapide : la suite continue même fenêtre réduite.', fastWait: 'Le premier fichier se supprime normalement : gardez la fenêtre visible quelques secondes, ensuite vous pourrez la réduire.',
      step2: '2. Demander à vos chats ce qui leur sert encore (facultatif)',
      step2help: (n) => `${n} endroit(s) contiennent des fichiers sans réponse enregistrée. Chaque question ajoute un message et consomme un peu de votre quota (environ 1 min par endroit). Sans réponse, leurs fichiers restent « en doute » et sont gardés.`,
      ask: (n) => `Interroger ces ${n} endroits`, askNone: 'Rien à demander.',
      asking: (d, t) => `Questions : ${d} / ${t}`,
      askDone: (n) => `${n} réponse(s) enregistrée(s).`,
      step3: '3. Analyser (ne supprime rien)',
      step3help: 'Ouvrez Paramètres → Confidentialité → Fichiers importés, puis cliquez Analyser.',
      openList: 'Ouvrir la liste des fichiers', analyse: 'Analyser',
      noList: 'La liste des fichiers importés n\'est pas ouverte. Ouvrez Paramètres → Confidentialité → Fichiers importés.',
      readFirst: 'Faites d\'abord l\'étape 1.',
      loading: (n) => `Chargement de la liste : ${n} fichiers…`,
      changed: 'La page de claude.ai ne ressemble pas à ce qui est attendu. Par sécurité, rien n\'est touché. Vous pouvez le signaler ici :',
      result: (d, q, k) => `À supprimer : ${d} · En doute : ${q} · Gardés : ${k}`,
      notesTitle: 'À savoir :',
      report: 'Télécharger le rapport', reportSaved: 'Rapport téléchargé : ouvrez-le depuis la barre ou le dossier des téléchargements.', choices: 'Coller mes choix du rapport', apply: 'Appliquer',
      applied: (n) => `${n} fichier(s) déplacé(s).`,
      step4: '4. Nettoyer',
      clean: (n) => `Supprimer ${n} fichiers…`,
      confirm: (n) => `Supprimer définitivement ces ${n} fichiers de votre compte claude.ai ? C'est irréversible. Le texte que Claude a déjà lu dans vos conversations n'est pas effacé pour autant.`,
      yes: (n) => `Oui, supprimer ${n} fichiers`, cancel: 'Annuler',
      deleting: (d, t) => `Suppression : ${d} / ${t}`,
      cleanDone: (d, f) => `Terminé : ${d} supprimé(s), ${f} échec(s).`,
      skipped: (n, why) => `${n} fichier(s) ignoré(s) : ${why}.`, notListed: 'introuvables dans la liste (déjà supprimés, ou la liste a changé depuis l\'analyse : relancez « Analyser »)', unnamedSkip: 'sans nom, jamais supprimés',
      stopReason: {
        DONE: '', STOPPED_BY_USER: 'Arrêté à votre demande.',
        PANEL_CLOSED: 'La liste a été fermée. Rouvrez-la puis relancez : ce qui est déjà supprimé n\'est pas refait.',
        THREE_FAILURES_IN_A_ROW: 'Trois échecs de suite : claude.ai est peut-être lent. Rechargez la page, attendez une minute, puis relancez.',
        CONFIRM_NOT_FOUND: 'La fenêtre de confirmation n\'est plus la même. Par sécurité, tout s\'arrête.',
        BUTTON_CHANGED: 'Les boutons de suppression ont changé. Par sécurité, tout s\'arrête.',
        STRUCTURE_CHANGED: 'La page a changé. Par sécurité, tout s\'arrête.',
      },
      nothing: 'Aucun fichier à supprimer.',
      close: 'Fermer', minimize: 'Réduire',
      wipe: 'Effacer les données de ce navigateur',
      wipeConfirm: 'Effacer vos réglages, la lecture, les réponses et le journal de nettoyage gardés dans ce navigateur ? Vos fichiers sur claude.ai ne sont pas touchés. C\'est définitif.',
      wipeYes: 'Oui, effacer', wiped: 'Données effacées.',
    },
    en: {
      title: 'Claude Uploads Cleaner',
      intro: 'Cleans the files you uploaded to claude.ai. When in doubt, keep.',
      notAffiliated: 'Independent, unofficial project. Not affiliated with or endorsed by Anthropic.',
      pageLang: 'Your claude.ai is in a language the reader does not know yet. For a complete analysis, switch claude.ai to English or French while cleaning. Otherwise, files it cannot recognise stay "in doubt" and are kept.',
      settings: 'Settings', save: 'Save', saved: 'Saved.',
      minAge: 'Ignore files younger than (days)',
      projects: 'Projects or conversations never to touch (one per line)',
      keywords: 'Words that protect a file if its name contains them (one per line)',
      orphans: 'Files found nowhere (their conversation was deleted)',
      orphanDelete: 'delete (recommended)', orphanDoubt: 'in doubt', orphanKeep: 'keep',
      step1: '1. Read your projects and conversations',
      step1help: 'Free, nothing is sent. This tab will move from page to page: keep it open and visible (a small window is fine). If you scroll or click, reading pauses, then resumes.',
      read: 'Read', resume: 'Resume reading', reread: 'Read everything again', stop: 'Stop',
      reading: (d, t) => `Reading: ${d}${t ? ' / ' + t : ''} places read`,
      readDone: (n, inc) => `Reading finished: ${n} places read${inc ? `, ${inc} incomplete` : ''}.`,
      paused: 'Paused while you use the tab…',
      hidden: 'Hidden tab: bring it back to the front, or the page may stop loading.',
      fastOn: 'Fast mode: the rest goes on even with the window minimised.', fastWait: 'The first file is deleted the normal way: keep the window visible for a few seconds, then you can minimise it.',
      step2: '2. Ask your chats what they still need (optional)',
      step2help: (n) => `${n} place(s) hold files and have no saved answer. Each question adds one message and uses some of your quota (about 1 min per place). Without an answer, their files stay "in doubt" and are kept.`,
      ask: (n) => `Ask these ${n} places`, askNone: 'Nothing to ask.',
      asking: (d, t) => `Questions: ${d} / ${t}`,
      askDone: (n) => `${n} answer(s) saved.`,
      step3: '3. Analyse (deletes nothing)',
      step3help: 'Open Settings → Privacy → Uploaded files, then click Analyse.',
      openList: 'Open the file list', analyse: 'Analyse',
      noList: 'The uploaded files list is not open. Open Settings → Privacy → Uploaded files.',
      readFirst: 'Do step 1 first.',
      loading: (n) => `Loading the list: ${n} files…`,
      changed: 'The claude.ai page does not look as expected. For safety, nothing is touched. You can report it here:',
      result: (d, q, k) => `To delete: ${d} · In doubt: ${q} · Kept: ${k}`,
      notesTitle: 'Good to know:',
      report: 'Download the report', reportSaved: 'Report downloaded: open it from the downloads bar or folder.', choices: 'Paste my choices from the report', apply: 'Apply',
      applied: (n) => `${n} file(s) moved.`,
      step4: '4. Clean',
      clean: (n) => `Delete ${n} files…`,
      confirm: (n) => `Permanently delete these ${n} files from your claude.ai account? This cannot be undone. Text Claude already read in your conversations is not erased by this.`,
      yes: (n) => `Yes, delete ${n} files`, cancel: 'Cancel',
      deleting: (d, t) => `Deleting: ${d} / ${t}`,
      cleanDone: (d, f) => `Finished: ${d} deleted, ${f} failed.`,
      skipped: (n, why) => `${n} file(s) skipped: ${why}.`, notListed: 'not found in the list (already deleted, or the list changed since the analysis: run "Analyse" again)', unnamedSkip: 'no name, never deleted',
      stopReason: {
        DONE: '', STOPPED_BY_USER: 'Stopped as you asked.',
        PANEL_CLOSED: 'The list was closed. Reopen it and start again: what is already deleted is not redone.',
        THREE_FAILURES_IN_A_ROW: 'Three failures in a row: claude.ai may be slow. Reload the page, wait a minute, then start again.',
        CONFIRM_NOT_FOUND: 'The confirmation window changed. For safety, everything stops.',
        BUTTON_CHANGED: 'The delete buttons changed. For safety, everything stops.',
        STRUCTURE_CHANGED: 'The page changed. For safety, everything stops.',
      },
      nothing: 'No file to delete.',
      close: 'Close', minimize: 'Minimise',
      wipe: 'Erase the data kept in this browser',
      wipeConfirm: 'Erase your settings, the reading, the answers and the cleaning journal kept in this browser? Your files on claude.ai are not touched. This cannot be undone.',
      wipeYes: 'Yes, erase', wiped: 'Data erased.',
    },
    es: {
      title: 'Claude Uploads Cleaner',
      intro: 'Limpia los archivos que subiste a claude.ai. Ante la duda, se conservan.',
      notAffiliated: 'Proyecto independiente y no oficial. No está afiliado a Anthropic ni respaldado por Anthropic.',
      pageLang: 'Tu claude.ai está en un idioma que la lectura aún no reconoce. Para un análisis completo, cambia la interfaz de claude.ai a inglés o francés mientras limpias. Si no, los archivos que no reconozca quedarán «en duda» y se conservarán.',
      settings: 'Ajustes', save: 'Guardar', saved: 'Guardado.',
      minAge: 'Ignorar archivos de menos de (días)',
      projects: 'Proyectos o conversaciones que nunca se tocan (uno por línea)',
      keywords: 'Palabras que protegen un archivo si aparecen en su nombre (una por línea)',
      orphans: 'Archivos que no aparecen en ningún sitio (conversación eliminada)',
      orphanDelete: 'eliminar (recomendado)', orphanDoubt: 'en duda', orphanKeep: 'conservar',
      step1: '1. Leer tus proyectos y conversaciones',
      step1help: 'Gratis, no se envía nada. Esta pestaña irá de una página a otra: déjala abierta y visible (basta una ventana pequeña). Si te desplazas o haces clic, la lectura se pausa y luego continúa.',
      read: 'Leer', resume: 'Continuar la lectura', reread: 'Volver a leer todo', stop: 'Detener',
      reading: (d, t) => `Lectura: ${d}${t ? ' / ' + t : ''} lugares leídos`,
      readDone: (n, inc) => `Lectura terminada: ${n} lugares leídos${inc ? `, ${inc} incompletos` : ''}.`,
      paused: 'En pausa mientras usas la pestaña…',
      hidden: 'Pestaña oculta: vuelve a ponerla delante, o la página puede dejar de cargar.',
      fastOn: 'Modo rápido: el resto continúa aunque minimices la ventana.', fastWait: 'El primer archivo se elimina de la forma normal: deja la ventana visible unos segundos y luego podrás minimizarla.',
      step2: '2. Preguntar a tus chats qué les sigue sirviendo (opcional)',
      step2help: (n) => `${n} lugar(es) tienen archivos y ninguna respuesta guardada. Cada pregunta añade un mensaje y consume algo de tu cuota (alrededor de 1 min por lugar). Sin respuesta, sus archivos quedan «en duda» y se conservan.`,
      ask: (n) => `Preguntar a estos ${n} lugares`, askNone: 'No hay nada que preguntar.',
      asking: (d, t) => `Preguntas: ${d} / ${t}`,
      askDone: (n) => `${n} respuesta(s) guardada(s).`,
      step3: '3. Analizar (no elimina nada)',
      step3help: 'Abre Ajustes → Privacidad → Archivos subidos y haz clic en Analizar.',
      openList: 'Abrir la lista de archivos', analyse: 'Analizar',
      noList: 'La lista de archivos subidos no está abierta. Abre Ajustes → Privacidad → Archivos subidos.',
      readFirst: 'Haz primero el paso 1.',
      loading: (n) => `Cargando la lista: ${n} archivos…`,
      changed: 'La página de claude.ai no tiene el aspecto esperado. Por seguridad, no se toca nada. Puedes avisarlo aquí:',
      result: (d, q, k) => `Para eliminar: ${d} · En duda: ${q} · Conservados: ${k}`,
      notesTitle: 'Para tener en cuenta:',
      report: 'Descargar el informe', reportSaved: 'Informe descargado: ábrelo desde la barra o la carpeta de descargas.', choices: 'Pegar mis elecciones del informe', apply: 'Aplicar',
      applied: (n) => `${n} archivo(s) movido(s).`,
      step4: '4. Limpiar',
      clean: (n) => `Eliminar ${n} archivos…`,
      confirm: (n) => `¿Eliminar definitivamente estos ${n} archivos de tu cuenta de claude.ai? No se puede deshacer. El texto que Claude ya leyó en tus conversaciones no se borra con esto.`,
      yes: (n) => `Sí, eliminar ${n} archivos`, cancel: 'Cancelar',
      deleting: (d, t) => `Eliminando: ${d} / ${t}`,
      cleanDone: (d, f) => `Terminado: ${d} eliminado(s), ${f} fallo(s).`,
      skipped: (n, why) => `${n} archivo(s) omitido(s): ${why}.`, notListed: 'no están en la lista (ya eliminados, o la lista cambió desde el análisis: vuelve a pulsar «Analizar»)', unnamedSkip: 'sin nombre, nunca se eliminan',
      stopReason: {
        DONE: '', STOPPED_BY_USER: 'Detenido a petición tuya.',
        PANEL_CLOSED: 'La lista se cerró. Vuelve a abrirla y empieza de nuevo: lo ya eliminado no se repite.',
        THREE_FAILURES_IN_A_ROW: 'Tres fallos seguidos: puede que claude.ai vaya lento. Recarga la página, espera un minuto y vuelve a empezar.',
        CONFIRM_NOT_FOUND: 'La ventana de confirmación ha cambiado. Por seguridad, todo se detiene.',
        BUTTON_CHANGED: 'Los botones de eliminar han cambiado. Por seguridad, todo se detiene.',
        STRUCTURE_CHANGED: 'La página ha cambiado. Por seguridad, todo se detiene.',
      },
      nothing: 'Ningún archivo para eliminar.',
      close: 'Cerrar', minimize: 'Minimizar',
      wipe: 'Borrar los datos guardados en este navegador',
      wipeConfirm: '¿Borrar tus ajustes, la lectura, las respuestas y el registro de limpieza guardados en este navegador? Tus archivos en claude.ai no se tocan. No se puede deshacer.',
      wipeYes: 'Sí, borrar', wiped: 'Datos borrados.',
    },
    zh: {
      title: 'Claude Uploads Cleaner',
      intro: '清理你上传到 claude.ai 的文件。只要有疑问，就保留。',
      notAffiliated: '独立的非官方项目，与 Anthropic 无关联，也未获 Anthropic 认可。',
      pageLang: '你的 claude.ai 使用的语言暂时无法被识别。为了完整分析，请在清理期间把 claude.ai 界面切换为英语或法语。否则，无法识别的文件会被标为“存疑”并保留。',
      settings: '设置', save: '保存', saved: '已保存。',
      minAge: '忽略少于以下天数的文件',
      projects: '永远不要动的项目或对话（每行一个）',
      keywords: '文件名中包含这些词时保护该文件（每行一个）',
      orphans: '在任何地方都找不到的文件（对话已删除）',
      orphanDelete: '删除（推荐）', orphanDoubt: '存疑', orphanKeep: '保留',
      step1: '1. 读取你的项目和对话',
      step1help: '免费，不发送任何内容。此标签页会在各页面之间跳转：请保持打开且可见（小窗口即可）。如果你滚动或点击，读取会暂停，然后继续。',
      read: '读取', resume: '继续读取', reread: '全部重新读取', stop: '停止',
      reading: (d, t) => `读取中：已读 ${d}${t ? ' / ' + t : ''} 处`,
      readDone: (n, inc) => `读取完成：共 ${n} 处${inc ? `，其中 ${inc} 处不完整` : ''}。`,
      paused: '你正在使用此标签页，已暂停…',
      hidden: '标签页处于隐藏状态：请切回前台，否则页面可能停止加载。',
      fastOn: '快速模式：其余文件即使窗口最小化也会继续删除。', fastWait: '第一个文件按常规方式删除：请让窗口保持可见几秒钟，之后就可以将其最小化。',
      step2: '2. 询问你的对话哪些文件仍然有用（可选）',
      step2help: (n) => `有 ${n} 处包含文件但没有已保存的回答。每次提问会新增一条消息并消耗少量额度（每处约 1 分钟）。没有回答时，其文件会被标为“存疑”并保留。`,
      ask: (n) => `询问这 ${n} 处`, askNone: '没有需要询问的。',
      asking: (d, t) => `提问：${d} / ${t}`,
      askDone: (n) => `已保存 ${n} 个回答。`,
      step3: '3. 分析（不删除任何内容）',
      step3help: '打开 设置 → 隐私 → 上传的文件，然后点击“分析”。',
      openList: '打开文件列表', analyse: '分析',
      noList: '上传文件列表未打开。请打开 设置 → 隐私 → 上传的文件。',
      readFirst: '请先完成第 1 步。',
      loading: (n) => `正在加载列表：${n} 个文件…`,
      changed: 'claude.ai 页面与预期不符。为安全起见，不做任何改动。你可以在这里反馈：',
      result: (d, q, k) => `待删除：${d} · 存疑：${q} · 保留：${k}`,
      notesTitle: '注意：',
      report: '下载报告', reportSaved: '报告已下载：请从下载栏或下载文件夹中打开。', choices: '粘贴我在报告中的选择', apply: '应用',
      applied: (n) => `已移动 ${n} 个文件。`,
      step4: '4. 清理',
      clean: (n) => `删除 ${n} 个文件…`,
      confirm: (n) => `要从你的 claude.ai 账户中永久删除这 ${n} 个文件吗？此操作无法撤销。Claude 已在对话中读取过的文字不会因此被删除。`,
      yes: (n) => `是的，删除 ${n} 个文件`, cancel: '取消',
      deleting: (d, t) => `删除中：${d} / ${t}`,
      cleanDone: (d, f) => `完成：已删除 ${d} 个，失败 ${f} 个。`,
      skipped: (n, why) => `已跳过 ${n} 个文件：${why}。`, notListed: '在列表中找不到（已被删除，或分析后列表有变化：请重新点击“分析”）', unnamedSkip: '没有名称，永不删除',
      stopReason: {
        DONE: '', STOPPED_BY_USER: '已按你的要求停止。',
        PANEL_CLOSED: '列表已关闭。请重新打开后再开始：已删除的不会重复处理。',
        THREE_FAILURES_IN_A_ROW: '连续三次失败：claude.ai 可能较慢。请刷新页面，等一分钟后再开始。',
        CONFIRM_NOT_FOUND: '确认窗口已变化。为安全起见，全部停止。',
        BUTTON_CHANGED: '删除按钮已变化。为安全起见，全部停止。',
        STRUCTURE_CHANGED: '页面已变化。为安全起见，全部停止。',
      },
      nothing: '没有要删除的文件。',
      close: '关闭', minimize: '最小化',
      wipe: '清除此浏览器中保存的数据',
      wipeConfirm: '要清除此浏览器中保存的设置、读取结果、回答和清理记录吗？你在 claude.ai 上的文件不会受影响。此操作无法撤销。',
      wipeYes: '是的，清除', wiped: '数据已清除。',
    },
    ar: {
      title: 'Claude Uploads Cleaner',
      intro: 'ينظّف الملفات التي رفعتها إلى claude.ai. عند الشك، نحتفظ بالملف.',
      notAffiliated: 'مشروع مستقل وغير رسمي، غير تابع لشركة Anthropic ولا معتمد منها.',
      pageLang: 'واجهة claude.ai لديك بلغة لا تتعرف عليها القراءة بعد. للحصول على تحليل كامل، غيّر لغة واجهة claude.ai إلى الإنجليزية أو الفرنسية أثناء التنظيف. وإلا فستبقى الملفات غير المعروفة «موضع شك» وسيُحتفظ بها.',
      settings: 'الإعدادات', save: 'حفظ', saved: 'تم الحفظ.',
      minAge: 'تجاهل الملفات الأحدث من (أيام)',
      projects: 'مشاريع أو محادثات لا تُمسّ أبدًا (واحد في كل سطر)',
      keywords: 'كلمات تحمي الملف إذا وردت في اسمه (واحدة في كل سطر)',
      orphans: 'ملفات غير موجودة في أي مكان (حُذفت محادثتها)',
      orphanDelete: 'حذف (موصى به)', orphanDoubt: 'موضع شك', orphanKeep: 'احتفاظ',
      step1: '1. قراءة مشاريعك ومحادثاتك',
      step1help: 'مجاني، لا يُرسل أي شيء. سينتقل هذا التبويب من صفحة إلى أخرى: اتركه مفتوحًا وظاهرًا (تكفي نافذة صغيرة). إذا قمت بالتمرير أو النقر، تتوقف القراءة مؤقتًا ثم تستأنف.',
      read: 'قراءة', resume: 'استئناف القراءة', reread: 'إعادة قراءة الكل', stop: 'إيقاف',
      reading: (d, t) => `القراءة: ${d}${t ? ' / ' + t : ''} موضع مقروء`,
      readDone: (n, inc) => `اكتملت القراءة: ${n} موضع${inc ? `، منها ${inc} غير مكتملة` : ''}.`,
      paused: 'متوقف مؤقتًا أثناء استخدامك للتبويب…',
      hidden: 'التبويب مخفي: أعده إلى الواجهة، وإلا فقد تتوقف الصفحة عن التحميل.',
      fastOn: 'الوضع السريع: يستمر الباقي حتى مع تصغير النافذة.', fastWait: 'يُحذف الملف الأول بالطريقة العادية: أبقِ النافذة ظاهرة بضع ثوانٍ، ثم يمكنك تصغيرها.',
      step2: '2. سؤال محادثاتك عمّا لا تزال تحتاجه (اختياري)',
      step2help: (n) => `${n} موضع تحتوي على ملفات دون إجابة محفوظة. كل سؤال يضيف رسالة ويستهلك جزءًا من حصتك (نحو دقيقة لكل موضع). دون إجابة، تبقى ملفاتها «موضع شك» ويُحتفظ بها.`,
      ask: (n) => `سؤال هذه المواضع (${n})`, askNone: 'لا شيء للسؤال عنه.',
      asking: (d, t) => `الأسئلة: ${d} / ${t}`,
      askDone: (n) => `تم حفظ ${n} إجابة.`,
      step3: '3. التحليل (لا يحذف شيئًا)',
      step3help: 'افتح الإعدادات ← الخصوصية ← الملفات المرفوعة، ثم انقر على «تحليل».',
      openList: 'فتح قائمة الملفات', analyse: 'تحليل',
      noList: 'قائمة الملفات المرفوعة غير مفتوحة. افتح الإعدادات ← الخصوصية ← الملفات المرفوعة.',
      readFirst: 'أكمل الخطوة 1 أولًا.',
      loading: (n) => `جارٍ تحميل القائمة: ${n} ملف…`,
      changed: 'صفحة claude.ai لا تبدو كما هو متوقع. حفاظًا على السلامة، لن يُمسّ أي شيء. يمكنك الإبلاغ هنا:',
      result: (d, q, k) => `للحذف: ${d} · موضع شك: ${q} · محفوظة: ${k}`,
      notesTitle: 'للعلم:',
      report: 'تنزيل التقرير', reportSaved: 'تم تنزيل التقرير: افتحه من شريط التنزيلات أو من مجلد التنزيلات.', choices: 'لصق اختياراتي من التقرير', apply: 'تطبيق',
      applied: (n) => `تم نقل ${n} ملف.`,
      step4: '4. التنظيف',
      clean: (n) => `حذف ${n} ملف…`,
      confirm: (n) => `حذف هذه الملفات (${n}) نهائيًا من حسابك على claude.ai؟ لا يمكن التراجع عن ذلك. النص الذي قرأه Claude بالفعل في محادثاتك لا يُمحى بهذا.`,
      yes: (n) => `نعم، احذف ${n} ملف`, cancel: 'إلغاء',
      deleting: (d, t) => `جارٍ الحذف: ${d} / ${t}`,
      cleanDone: (d, f) => `انتهى: حُذف ${d}، وفشل ${f}.`,
      skipped: (n, why) => `تم تخطي ${n} ملف: ${why}.`, notListed: 'غير موجودة في القائمة (حُذفت سابقًا، أو تغيّرت القائمة منذ التحليل: أعد تشغيل «تحليل»)', unnamedSkip: 'بلا اسم، لا تُحذف أبدًا',
      stopReason: {
        DONE: '', STOPPED_BY_USER: 'أُوقف بناءً على طلبك.',
        PANEL_CLOSED: 'أُغلقت القائمة. أعد فتحها وابدأ من جديد: ما حُذف لن يُعاد.',
        THREE_FAILURES_IN_A_ROW: 'ثلاث محاولات فاشلة متتالية: قد يكون claude.ai بطيئًا. أعد تحميل الصفحة وانتظر دقيقة ثم ابدأ من جديد.',
        CONFIRM_NOT_FOUND: 'تغيّرت نافذة التأكيد. حفاظًا على السلامة، توقف كل شيء.',
        BUTTON_CHANGED: 'تغيّرت أزرار الحذف. حفاظًا على السلامة، توقف كل شيء.',
        STRUCTURE_CHANGED: 'تغيّرت الصفحة. حفاظًا على السلامة، توقف كل شيء.',
      },
      nothing: 'لا توجد ملفات للحذف.',
      close: 'إغلاق', minimize: 'تصغير',
      wipe: 'مسح البيانات المحفوظة في هذا المتصفح',
      wipeConfirm: 'مسح إعداداتك ونتائج القراءة والإجابات وسجل التنظيف المحفوظة في هذا المتصفح؟ ملفاتك على claude.ai لن تُمسّ. لا يمكن التراجع عن ذلك.',
      wipeYes: 'نعم، امسح', wiped: 'تم مسح البيانات.',
    },
  }[lang];

  // The answer tokens (USELESS / USEFUL / DOUBT / CANNOT_TELL / NONE) stay in English in every
  // language: they are what the parser reads.
  const FORMAT = '\nUSELESS: <…> ×<n>\nUSEFUL: <…> ×<n>\nDOUBT: <…> ×<n>\n';
  const QUESTION = {
    en: "[uploads-cleaner] I'm cleaning up the files I uploaded to Claude. For each file I sent you in this conversation/project, tell me if you still need it. Answer ONLY with lines in this format (exact file name, number of copies), nothing else:" + FORMAT + 'If you only see technical identifiers instead of the real file names, answer only: CANNOT_TELL',
    fr: "[uploads-cleaner] Je fais le ménage dans les fichiers que j'ai importés sur Claude. Pour chaque fichier que je t'ai envoyé dans cette conversation/ce projet, dis-moi s'il te sert encore. Réponds UNIQUEMENT avec des lignes dans ce format (nom exact du fichier, nombre de copies), rien d'autre :" + FORMAT + 'Si tu ne vois que des identifiants techniques au lieu des vrais noms de fichiers, réponds seulement : CANNOT_TELL',
    es: '[uploads-cleaner] Estoy limpiando los archivos que subí a Claude. Para cada archivo que te envié en esta conversación o proyecto, dime si todavía lo necesitas. Responde SOLO con líneas en este formato (nombre exacto del archivo, número de copias), nada más:' + FORMAT + 'Si solo ves identificadores técnicos en lugar de los nombres reales de los archivos, responde solo: CANNOT_TELL',
    zh: '[uploads-cleaner] 我正在清理上传到 Claude 的文件。对于我在这个对话或项目中发给你的每个文件，请告诉我你是否仍然需要它。只用以下格式的行回答（准确的文件名、副本数量），不要写其他内容：' + FORMAT + '如果你只看到技术标识符而不是真实文件名，只回答：CANNOT_TELL',
    ar: '[uploads-cleaner] أقوم بتنظيف الملفات التي رفعتها إلى Claude. لكل ملف أرسلته إليك في هذه المحادثة أو هذا المشروع، أخبرني هل ما زلت تحتاجه. أجب فقط بأسطر بهذا التنسيق (اسم الملف الدقيق، عدد النسخ)، دون أي شيء آخر:' + FORMAT + 'إذا كنت لا ترى سوى معرّفات تقنية بدل أسماء الملفات الحقيقية، أجب فقط: CANNOT_TELL',
  }[lang];

  // ---------- tiny DOM helper (no innerHTML: works under strict page security rules) ----------

  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === 'style') e.style.cssText = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
    }
    for (const k of kids.flat()) if (k != null && k !== false) e.append(k.nodeType ? k : String(k));
    return e;
  }

  // The logo (same drawing as docs/logo.svg), built node by node for the same reason.
  function logo(size) {
    const NS = 'http://www.w3.org/2000/svg';
    const s = (tag, attrs, ...kids) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); e.append(...kids); return e; };
    const id = 'ucbg' + Math.random().toString(36).slice(2, 8);
    return s('svg', { viewBox: '0 0 128 128', width: size, height: size, 'aria-hidden': 'true', style: 'flex:none;display:block' },
      s('defs', {}, s('linearGradient', { id, x1: '0', y1: '0', x2: '1', y2: '1' }, s('stop', { offset: '0', 'stop-color': '#EC8A5E' }), s('stop', { offset: '1', 'stop-color': '#C2522B' }))),
      s('rect', { width: '128', height: '128', rx: '30', fill: `url(#${id})` }),
      s('path', { d: 'M38 22h38l20 20v54a8 8 0 0 1-8 8H38a8 8 0 0 1-8-8V30a8 8 0 0 1 8-8z', fill: '#fff' }),
      s('path', { d: 'M76 22v14a6 6 0 0 0 6 6h14z', fill: '#F7CDB8' }),
      s('rect', { x: '42', y: '54', width: '34', height: '7', rx: '3.5', fill: '#F3BFA5' }),
      s('rect', { x: '42', y: '68', width: '24', height: '7', rx: '3.5', fill: '#F3BFA5' }),
      s('circle', { cx: '92', cy: '92', r: '25', fill: '#fff' }),
      s('circle', { cx: '92', cy: '92', r: '20', fill: '#1FA56B' }),
      s('path', { d: 'M82 92.5l7 7 13.5-14', fill: 'none', stroke: '#fff', 'stroke-width': '6.5', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  }

  const config = () => Object.assign({ minAgeDays: 30, protectedProjects: [], protectedKeywords: [], orphanPolicy: 'delete' }, store.get('uploads-cleaner-config', {}));
  const answers = () => store.get('uploads-cleaner-answers', {});
  const crawl = () => store.get('uploads-cleaner-crawl', null);
  const listPanel = () => [...document.querySelectorAll('[role=dialog]')].find((d) => d.querySelector('table') && !d.closest('#' + PANEL_ID));

  // ---------- panel shell ----------

  const root = h('div', { id: PANEL_ID, role: 'region', 'aria-label': T.title, dir: lang === 'ar' ? 'rtl' : 'ltr', lang });
  root.style.cssText = 'position:fixed;right:20px;bottom:20px;z-index:2147483647;width:392px;max-height:82vh;overflow:auto;' +
    'background:#fff;color:#1c1b1a;border:1px solid rgba(20,20,19,.08);border-radius:18px;' +
    'box-shadow:0 1px 2px rgba(0,0,0,.06),0 12px 40px -8px rgba(40,20,10,.28);' +
    'font:14px/1.5 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans","Noto Sans Arabic","Noto Sans SC",sans-serif;pointer-events:auto;padding:0;';
  // claude.ai's own windows close when you click outside them: keep our clicks to ourselves.
  for (const type of ['pointerdown', 'mousedown', 'touchstart', 'focusin', 'keydown', 'wheel', 'touchmove']) root.addEventListener(type, (e) => e.stopPropagation());

  const css = h('style', {}, `
#${PANEL_ID} *{box-sizing:border-box;font:inherit;color:inherit}
#${PANEL_ID}::before{content:"";display:block;height:4px;background:linear-gradient(90deg,#d97757,#e8a33d 55%,#1fa56b);border-radius:18px 18px 0 0;position:sticky;top:0;z-index:2}
#${PANEL_ID} header{display:flex;align-items:center;gap:10px;padding:12px 14px 10px;position:sticky;top:4px;z-index:1;background:rgba(255,255,255,.92);backdrop-filter:blur(8px);border-bottom:1px solid #f0ece6}
#${PANEL_ID} header b{flex:1;font-weight:650;font-size:15px;letter-spacing:-.01em}
#${PANEL_ID} section{margin:8px 10px;padding:12px 14px;border:1px solid #f0ece6;border-radius:14px;background:#fcfbf9}
#${PANEL_ID} section.intro{background:none;border:none;padding:4px 6px;margin:6px 10px 0}
#${PANEL_ID} section.foot{background:none;border:none;padding:2px 6px 10px}
#${PANEL_ID} section.ok{border-color:#bfe6d2;background:#f1faf5}
#${PANEL_ID} h3{margin:0 0 4px;font-weight:650;font-size:14px;display:flex;align-items:center;gap:6px}
#${PANEL_ID} section.ok h3::after{content:"✓";display:inline-grid;place-items:center;width:18px;height:18px;border-radius:50%;background:#1fa56b;color:#fff;font-size:11px;font-weight:700}
#${PANEL_ID} p{margin:4px 0}
#${PANEL_ID} a{color:#c2522b;text-decoration:none;font-weight:500}
#${PANEL_ID} a:hover{text-decoration:underline}
#${PANEL_ID} .muted{color:#6f6b64;font-size:12.5px}
#${PANEL_ID} .status{margin-top:6px;font-size:13px}
#${PANEL_ID} .warn{color:#9a3412;background:#fff4ec;border-radius:8px;padding:6px 9px}
#${PANEL_ID} p.ok{color:#137a4e;font-weight:500}
#${PANEL_ID} button{cursor:pointer;border:1px solid #e4dfd7;background:#fff;border-radius:10px;padding:6px 12px;margin:6px 6px 0 0;font-weight:500;transition:background .15s,border-color .15s,transform .05s,box-shadow .15s}
#${PANEL_ID} button:hover{background:#f7f4ef;border-color:#d6cfc4}
#${PANEL_ID} button:active{transform:translateY(1px)}
#${PANEL_ID} button:focus-visible{outline:2px solid #d97757;outline-offset:2px}
#${PANEL_ID} button.main{background:linear-gradient(180deg,#dd7f5c,#c96442);border-color:#c25a38;color:#fff;box-shadow:0 1px 2px rgba(194,82,43,.35)}
#${PANEL_ID} button.main:hover{background:linear-gradient(180deg,#d6744f,#bb5634)}
#${PANEL_ID} button.danger{background:#c0362c;border-color:#a92d24;color:#fff}
#${PANEL_ID} button.danger:hover{background:#a92d24}
#${PANEL_ID} button:disabled{opacity:.5;cursor:default}
#${PANEL_ID} label{display:block;margin-top:8px;font-size:12.5px;color:#4a4742}
#${PANEL_ID} input,#${PANEL_ID} textarea,#${PANEL_ID} select{width:100%;border:1px solid #e4dfd7;border-radius:8px;padding:6px 8px;background:#fff;margin-top:3px;outline:none}
#${PANEL_ID} input:focus,#${PANEL_ID} textarea:focus,#${PANEL_ID} select:focus{border-color:#d97757;box-shadow:0 0 0 3px rgba(217,119,87,.18)}
#${PANEL_ID} textarea{min-height:48px}
#${PANEL_ID} details summary{cursor:pointer;font-weight:650}
#${PANEL_ID} .x{border:none;background:none;box-shadow:none;width:28px;height:28px;padding:0;margin:0;border-radius:8px;font-size:17px;color:#6f6b64}
#${PANEL_ID} .x:hover{background:#f3efe9}
#${PANEL_ID}.min section{display:none}
#${PANEL_ID}.min header{border-bottom:none}
`);

  const status = {};
  const sec = (key, title, help) => {
    status[key] = h('div', { class: 'status', 'aria-live': 'polite' });
    const actions = h('div');
    const s = h('section', {}, h('h3', {}, title), help ? h('p', { class: 'muted' }, help) : null, actions, status[key]);
    return { s, actions, status: status[key] };
  };
  const say = (key, ...parts) => { status[key].replaceChildren(...parts.flat().filter((x) => x != null).map((x) => (x.nodeType ? x : h('p', {}, String(x))))); };

  // Settings
  const c0 = config();
  const fMin = h('input', { type: 'number', min: '0', step: '1', value: String(c0.minAgeDays) });
  const fProj = h('textarea', {}, c0.protectedProjects.join('\n'));
  const fKey = h('textarea', {}, c0.protectedKeywords.join('\n'));
  const fOrph = h('select', {},
    h('option', { value: 'delete', selected: c0.orphanPolicy === 'delete' }, T.orphanDelete),
    h('option', { value: 'doubt', selected: c0.orphanPolicy === 'doubt' }, T.orphanDoubt),
    h('option', { value: 'keep', selected: c0.orphanPolicy === 'keep' }, T.orphanKeep));
  const savedMsg = h('span', { class: 'muted' });
  const lines = (t) => t.value.split('\n').map((s) => s.trim()).filter(Boolean);
  const saveSettings = () => {
    store.set('uploads-cleaner-config', { minAgeDays: Math.max(0, parseInt(fMin.value, 10) || 0), protectedProjects: lines(fProj), protectedKeywords: lines(fKey), orphanPolicy: fOrph.value });
    savedMsg.textContent = ' ' + T.saved;
    setTimeout(() => { savedMsg.textContent = ''; }, 2500);
  };
  const wipeBox = h('div', { style: 'margin-top:10px' });
  const wipeAsk = () => wipeBox.replaceChildren(
    h('p', { class: 'muted' }, T.wipeConfirm),
    h('button', { class: 'danger', onclick: wipeNow }, T.wipeYes),
    h('button', { onclick: wipeReset }, T.cancel));
  const wipeReset = () => wipeBox.replaceChildren(h('button', { onclick: wipeAsk }, T.wipe));
  const wipeNow = () => {
    for (const k of Object.keys(localStorage)) if (k.startsWith('uploads-cleaner-')) localStorage.removeItem(k);
    if (window.__decide) window.__decide._plan = null;
    wipeBox.replaceChildren(h('p', { class: 'muted' }, T.wiped));
    renderRead(); renderClean();
  };
  wipeReset();
  const settings = h('section', {}, h('details', { open: !localStorage.getItem('uploads-cleaner-config') },
    h('summary', {}, T.settings),
    h('label', {}, T.minAge, fMin), h('label', {}, T.projects, fProj), h('label', {}, T.keywords, fKey), h('label', {}, T.orphans, fOrph),
    h('button', { class: 'main', onclick: saveSettings }, T.save), savedMsg,
    wipeBox));

  const s1 = sec('read', T.step1, T.step1help);
  const s2 = sec('ask', T.step2, null);
  const s3 = sec('analyse', T.step3, T.step3help);
  const s4 = sec('clean', T.step4, null);

  const header = h('header', {}, logo(26), h('b', {}, T.title),
    h('button', { class: 'x', title: T.minimize, 'aria-label': T.minimize, onclick: () => root.classList.toggle('min') }, '–'),
    h('button', { class: 'x', title: T.close, 'aria-label': T.close, onclick: () => root.remove() }, '×'));

  root.append(css, header,
    h('section', { class: 'intro' }, h('p', { class: 'muted' }, T.intro), pageLangOk ? null : h('p', { class: 'warn' }, T.pageLang)),
    settings, s1.s, s2.s, s3.s, s4.s,
    h('section', { class: 'foot' }, h('p', { class: 'muted' }, T.notAffiliated, ' ', h('a', { href: 'https://github.com/0lympedegouges/Claude-uploads-cleaner', target: '_blank', rel: 'noopener' }, 'GitHub'))));

  // ---------- step 1: read ----------

  let readTimer = null;
  function renderRead() {
    const st = window.__reader && window.__reader.status();
    const cr = crawl();
    s1.actions.replaceChildren();
    s1.s.classList.remove('ok');
    if (st && st.running) {
      s1.actions.append(h('button', { onclick: () => { window.__reader.stop(); renderRead(); } }, T.stop));
      say('read', T.reading(st.done, st.total), st.pausedForUser ? h('p', { class: 'muted' }, T.paused) : null, st.hiddenTab ? h('p', { class: 'warn' }, T.hidden) : null);
      clearTimeout(readTimer);
      readTimer = setTimeout(renderRead, 2000);
      return;
    }
    const places = cr && cr.places ? Object.values(cr.places) : [];
    const inc = places.filter((p) => !p.complete).length;
    if (cr && cr.done) {
      s1.actions.append(h('button', { onclick: () => startRead(false) }, T.reread));
      say('read', T.readDone(places.length, inc));
      s1.s.classList.toggle('ok', inc === 0);
    } else if (places.length) {
      s1.actions.append(h('button', { class: 'main', onclick: () => startRead(true) }, T.resume), h('button', { onclick: () => startRead(false) }, T.reread));
      say('read', T.reading(places.length, 0));
    } else {
      s1.actions.append(h('button', { class: 'main', onclick: () => startRead(false) }, T.read));
      say('read');
    }
    renderAsk();
  }
  function startRead(resume) {
    const cr = crawl();
    const opts = { readOnly: config().protectedProjects };
    if (resume && cr && cr.places) opts.skip = Object.entries(cr.places).filter(([, p]) => p.complete).map(([k]) => k);
    // Unfinished places are read again from scratch: drop them so they are not kept half-read.
    if (resume && cr && cr.places) {
      for (const [k, p] of Object.entries(cr.places)) if (!p.complete) delete cr.places[k];
      store.set('uploads-cleaner-crawl', cr);
    }
    const r = window.__reader.start(opts);
    if (!r.ok) say('read', r.error);
    renderRead();
  }
  // Reading that was cut short (window closed, page reloaded) picks up where it was, without
  // reading again what is already done. Not after a Stop click, and not for a reading over a day old.
  // Only reading resumes on its own: deleting always waits for a new yes.
  function autoResume() {
    const st = window.__reader && window.__reader.status();
    const cr = crawl();
    if ((st && st.running) || !cr || cr.done || cr.stopped || !cr.places || !Object.keys(cr.places).length) return;
    if (!cr.updatedAt || Date.now() - Date.parse(cr.updatedAt) > 864e5) return;
    startRead(true);
  }

  // ---------- step 2: ask (optional) ----------

  const isProtected = (p) => p.protected || config().protectedProjects.map(norm).includes(norm(p.name));
  function toAsk() {
    const cr = crawl();
    if (!cr || !cr.places) return [];
    const a = answers();
    return Object.entries(cr.places).filter(([path, p]) => Object.keys(p.files || {}).length && !isProtected(p) && !a[path]);
  }
  let askJob = null;
  function renderAsk() {
    s2.actions.replaceChildren();
    const cr = crawl();
    if (askJob && askJob.running) {
      s2.actions.append(h('button', { onclick: () => { askJob.running = false; } }, T.stop));
      say('ask', T.asking(askJob.done, askJob.total));
      return;
    }
    if (!cr || !cr.done) { say('ask', h('p', { class: 'muted' }, T.readFirst)); return; }
    const list = toAsk();
    if (!list.length) { say('ask', T.askNone, Object.keys(answers()).length ? T.askDone(Object.keys(answers()).length) : null); return; }
    s2.actions.append(h('button', { onclick: () => askAll(list) }, T.ask(list.length)));
    say('ask', h('p', { class: 'muted' }, T.step2help(list.length)));
  }
  async function askAll(list) {
    askJob = { running: true, done: 0, total: list.length };
    window.__ccTime && window.__ccTime.hold();
    try {
      for (const [path, p] of list) {
        if (!askJob.running) break;
        renderAsk();
        if (!(await window.__reader._go(path))) { askJob.done++; continue; }
        if (p.kind === 'project') await window.__reader._closeThread();
        await window.__reader._settle();
        const r = window.__asker.ask(QUESTION);
        if (!r.ok) { askJob.done++; continue; }
        let st;
        do { await sleep(2000); st = window.__asker.status(); } while (st.state === 'waiting');
        const a = answers();
        if (st.state === 'done' && st.parsed) {
          const files = {};
          for (const [n, v] of Object.entries(st.parsed.files)) files[n] = v.verdict;
          a[path] = { title: p.name, kind: p.kind, checkedAt: new Date().toISOString(), none: !!st.parsed.none, cannotTell: !!st.parsed.cannotTell, files };
        } else {
          a[path] = { title: p.name, kind: p.kind, checkedAt: new Date().toISOString(), noAnswer: true, files: {} };
        }
        store.set('uploads-cleaner-answers', a);
        askJob.done++;
      }
    } finally {
      askJob.running = false;
      window.__ccTime && window.__ccTime.free();
      renderAsk();
    }
  }

  // ---------- step 3: analyse ----------

  async function openList() {
    if (listPanel()) return true;
    location.hash = 'settings/data-privacy-controls/uploaded-files';
    for (let i = 0; i < 20 && !listPanel(); i++) await sleep(500);
    if (!listPanel()) say('analyse', h('p', { class: 'warn' }, T.noList));
    return !!listPanel();
  }

  function decideNow() {
    const c = config();
    const a = answers();
    const ans = {};
    const none = [];
    for (const [path, x] of Object.entries(a)) {
      if (x.none) none.push(path);
      else ans[path] = x.files || {};
    }
    return window.__decide.run({
      today: new Date().toISOString().slice(0, 10),
      minAgeDays: c.minAgeDays, protectedKeywords: c.protectedKeywords, keepNames: [],
      answers: ans, answeredNone: none, orphanPolicy: c.orphanPolicy,
      alreadyDeleted: store.get('uploads-cleaner-run', { deleted: [] }).deleted,
    });
  }

  async function analyse() {
    const cr = crawl();
    if (!cr || !cr.done) { say('analyse', h('p', { class: 'warn' }, T.readFirst)); return; }
    if (!(await openList())) return;
    // Projects marked protected after reading: flag them now so decide.js keeps their files.
    const prot = config().protectedProjects.map(norm);
    let touched = false;
    for (const p of Object.values(cr.places)) if (!p.protected && prot.includes(norm(p.name))) { p.protected = true; touched = true; }
    if (touched) store.set('uploads-cleaner-crawl', cr);
    const chk = window.__cc.check();
    if (!chk.ok && !(chk.problems || []).every((x) => x.startsWith('EMPTY_OR_LOADING'))) return changed(chk.problems);
    let r;
    do { r = await window.__cc.loadAll(8000); say('analyse', T.loading(r.count || 0)); } while (r.ok && r.more);
    const chk2 = window.__cc.check();
    if (!chk2.ok) return changed(chk2.problems);
    const d = decideNow();
    if (!d.ok) { say('analyse', d.error); return; }
    showAnalysis(d);
  }

  function changed(problems) {
    say('analyse', h('p', { class: 'warn' }, T.changed), h('p', {}, h('a', { href: ISSUES, target: '_blank', rel: 'noopener' }, ISSUES)), h('p', { class: 'muted', style: 'word-break:break-word' }, (problems || []).join(' · ')));
  }

  function counts() {
    const plan = window.__decide.plan();
    return { d: plan.filter((p) => p.status === 'delete').length, q: plan.filter((p) => p.status === 'doubt').length, k: plan.filter((p) => p.status === 'keep').length };
  }

  function showAnalysis(d) {
    const c = counts();
    const box = h('textarea', { placeholder: 'uploads-cleaner choices…' });
    const msg = h('span', { class: 'muted' });
    const choices = h('details', {}, h('summary', {}, T.choices), box, h('button', { onclick: () => { msg.textContent = ' ' + T.applied(applyChoices(box.value)); showAnalysisCounts(); renderClean(); } }, T.apply), msg);
    const notes = (d && d.notes) || [];
    s3.s.classList.add('ok');
    say('analyse',
      h('p', {}, h('b', {}, T.result(c.d, c.q, c.k))),
      notes.length ? h('p', { class: 'muted' }, T.notesTitle + ' ' + notes.slice(0, 5).join(' · ')) : null,
      h('div', {}, h('button', { onclick: (e) => openReport('analysis', e.currentTarget) }, T.report)),
      choices);
    renderClean();
  }
  function showAnalysisCounts() {
    const c = counts();
    const b = status.analyse.querySelector('b');
    if (b) b.textContent = T.result(c.d, c.q, c.k);
  }

  function applyChoices(text) {
    const del = [], keep = [];
    for (const line of String(text).split('\n')) {
      const m = line.trim().match(/^(DELETE|KEEP)\s*:\s*(.+)$/);
      if (m) (m[1] === 'DELETE' ? del : keep).push(m[2].trim());
    }
    return window.__decide.move(del, 'delete').moved + window.__decide.move(keep, 'keep').moved;
  }

  function openReport(kind, btn) {
    const tpl = window.__ccReportTemplate;
    if (!tpl) return;
    let data;
    if (kind === 'analysis') {
      data = window.__decide.reportData(lang, 'analysis', { keepDetail: false });
    } else {
      const run = store.get('uploads-cleaner-run', { deleted: [], failed: [] });
      const left = {};
      run.deleted.forEach((k) => { left[k] = (left[k] || 0) + 1; });
      const failed = new Set(run.failed);
      const files = window.__decide.plan().map((p) => {
        if (left[p.key]) { left[p.key]--; return Object.assign({}, p, { status: 'deleted' }); }
        if (p.status === 'delete' && failed.has(p.key)) return Object.assign({}, p, { status: 'failed' });
        return Object.assign({}, p, { status: 'keep' });
      });
      data = { lang, kind: 'result', generatedAt: new Date().toISOString(), files };
    }
    const html = tpl.replace('const DATA = null; // UPLOADS_CLEANER_DATA', () => 'const DATA = ' + JSON.stringify(data).replace(/</g, '\\u003c') + ';');
    // Saved as a file, not opened in a new tab: a tab made by claude.ai keeps claude.ai's
    // security rules, which block the report's own script (the report then shows up empty).
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    const a = h('a', { href: url, download: `uploads-cleaner-${kind}-${new Date().toISOString().slice(0, 10)}.html` });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    if (btn && btn.parentNode) {
      const note = btn.parentNode.querySelector('.report-saved') || h('p', { class: 'ok report-saved' });
      note.textContent = T.reportSaved;
      btn.after(note);
    }
  }

  // ---------- step 4: clean ----------

  function remainingKeys() {
    // Keys still to delete = plan minus what an earlier (interrupted) run already deleted,
    // copy by copy, so a second identical copy is never deleted by mistake.
    const run = store.get('uploads-cleaner-run', { deleted: [] });
    const done = {};
    run.deleted.forEach((k) => { done[k] = (done[k] || 0) + 1; });
    return window.__decide.keys('delete').filter((k) => { if (done[k]) { done[k]--; return false; } return true; });
  }

  let cleanTimer = null;
  function renderClean() {
    s4.actions.replaceChildren();
    s4.s.classList.remove('ok');
    const job = window.__cc && window.__cc.status();
    if (job && job.running) {
      s4.actions.append(h('button', { onclick: () => { window.__cc.stop(); renderClean(); } }, T.stop));
      say('clean', T.deleting(job.deletedCount, job.total), job.fastReady ? h('p', { class: 'ok' }, T.fastOn) : h('p', { class: 'muted' }, T.fastWait), job.pausedForUser ? h('p', { class: 'muted' }, T.paused) : null, job.hiddenTab && !job.fastReady ? h('p', { class: 'warn' }, T.hidden) : null);
      clearTimeout(cleanTimer);
      cleanTimer = setTimeout(pollClean, 2000);
      return;
    }
    if (!window.__decide || !window.__decide.plan().length) { say('clean'); return; }
    const keys = remainingKeys();
    if (!keys.length) { s4.s.classList.add('ok'); say('clean', h('p', { class: 'ok' }, T.nothing)); return; }
    s4.actions.append(h('button', { class: 'main', onclick: () => askConfirm(keys) }, T.clean(keys.length)));
    say('clean');
  }
  function askConfirm(keys) {
    s4.actions.replaceChildren(
      h('p', {}, h('b', {}, T.confirm(keys.length))),
      h('button', { class: 'danger', onclick: () => startClean(keys) }, T.yes(keys.length)),
      h('button', { onclick: renderClean }, T.cancel));
  }
  async function startClean(keys) {
    // The fast way needs to have seen claude.ai load the list. If the list was already open
    // before the tool arrived, close it so it opens (and loads) again under the tool's eyes.
    if (listPanel() && window.__cc.netInfo && !window.__cc.netInfo().filesKnown) {
      location.hash = '';
      for (let i = 0; i < 10 && listPanel(); i++) await sleep(300);
    }
    if (!(await openList())) return;
    // The list only shows its first page when it opens: load all of it, or the files further
    // down would be "not listed" and skipped.
    let lr;
    do { lr = await window.__cc.loadAll(8000); say('clean', T.loading(lr.count || 0)); } while (lr.ok && lr.more);
    const chk = window.__cc.check();
    if (!chk.ok) { say('clean', h('p', { class: 'warn' }, T.stopReason.STRUCTURE_CHANGED)); return; }
    const r = window.__cc.startDelete(keys, { pauseMs: 900 });
    if (!r.ok) { say('clean', h('p', { class: 'warn' }, T.stopReason[r.error] || r.error)); return; }
    cleanSince = 0;
    renderClean();
  }
  let cleanSince = 0;
  function pollClean() {
    const st = window.__cc.status(cleanSince);
    const run = store.get('uploads-cleaner-run', { deleted: [], failed: [] });
    run.deleted.push(...st.newDeleted);
    cleanSince += st.newDeleted.length;
    run.failed = [...new Set([...(run.failed || []), ...st.failed])];
    store.set('uploads-cleaner-run', run);
    if (st.running) { renderClean(); return; }
    s4.actions.replaceChildren(h('button', { onclick: (e) => openReport('result', e.currentTarget) }, T.report));
    const why = T.stopReason[st.stopReason] != null ? T.stopReason[st.stopReason] : st.stopReason;
    const clean = st.stopReason === 'DONE' && !st.failedCount && !st.skipped.some((s) => s.why === 'NOT_LISTED');
    const byWhy = {};
    st.skipped.forEach((s) => { byWhy[s.why] = (byWhy[s.why] || 0) + 1; });
    const skippedLines = Object.entries(byWhy).map(([w, n]) => h('p', { class: w === 'NOT_LISTED' ? 'warn' : 'muted' }, T.skipped(n, w === 'NOT_LISTED' ? T.notListed : w === 'UNNAMED_NEVER_DELETED' ? T.unnamedSkip : w)));
    s4.s.classList.toggle('ok', clean);
    say('clean', clean ? h('p', { class: 'ok' }, T.cleanDone(st.deletedCount, st.failedCount)) : T.cleanDone(st.deletedCount, st.failedCount), skippedLines, why ? h('p', { class: st.stopReason === 'STOPPED_BY_USER' ? 'muted' : 'warn' }, why) : null);
  }

  s3.actions.append(h('button', { onclick: openList }, T.openList), h('button', { class: 'main', onclick: analyse }, T.analyse));

  // ---------- public ----------

  window.__ccPanel = {
    build: BUILD,
    show() { if (!root.isConnected) document.body.append(root); root.classList.remove('min'); renderRead(); renderClean(); autoResume(); },
    // A new analysis starts a new cleaning journal.
  };
  // The panel survives moves between claude.ai pages; put it back if the app removed it.
  new MutationObserver(() => { if (!root.isConnected && window.__ccPanel._keep) document.body.append(root); }).observe(document.body, { childList: true });
  window.__ccPanel._keep = true;
  header.querySelector('[aria-label="' + T.close + '"]').addEventListener('click', () => { window.__ccPanel._keep = false; });
  window.__ccPanel.show();
  if (window.__decide && window.__decide.plan().length && listPanel()) showAnalysis(null);
  return { loaded: true };
})();
