// Builds the uploads-cleaner bookmarklet and its install page.
//
//   node tools/build-bookmarklet.mjs
//
// Output: docs/install.html (the page people open to install the bookmarklet)
// and extension/ (the browser extension: manifest + the same code, loaded on click).
// Uses esbuild to shrink the code when it is installed (npm i --no-save esbuild);
// without it the bookmarklet still works, it is only bigger.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const skill = join(root, 'skills', 'uploads-cleaner');
const read = (p) => readFileSync(join(skill, p), 'utf8');
const version = JSON.parse(readFileSync(join(root, '.claude-plugin', 'plugin.json'), 'utf8')).version;

const parts = [
  read('scripts/uploads-page.js'),
  read('scripts/project-reader.js'),
  read('scripts/asker.js'),
  read('scripts/decide.js'),
  `window.__ccReportTemplate = ${JSON.stringify(read('templates/report.html'))};`,
  read('scripts/panel.js'),
];
let code = `(() => {\nif (!/(^|\\.)claude\\.ai$/.test(location.hostname)) { location.href = 'https://claude.ai/'; return; }\n${parts.join('\n;\n')}\n})();`;

try {
  const esbuild = await import('esbuild');
  code = (await esbuild.transform(code, { minify: true, target: 'es2020', charset: 'utf8', legalComments: 'none' })).code.trim();
} catch (e) {
  console.warn('esbuild not found: building without minification (' + e.message.split('\n')[0] + ')');
}

const href = 'javascript:' + encodeURIComponent(code + 'void 0');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

const NAME = 'Claude Uploads Cleaner';
const ZIP = 'uploads-cleaner-extension.zip';
const L = {
  en: {
    label: 'English',
    whyTitle: "Why a separate window?",
    why: "Claude Uploads Cleaner has no server and never asks for your password: it works inside claude.ai, in your own browser. Browsers put hidden tabs and minimised windows to sleep, which matters in two ways. <b>Reading</b> (step 1) opens your projects and conversations one by one, as you would, and a sleeping page stops loading them: keep the window on screen while it reads (small, in a corner or partly covered is fine, minimised is not). That is why the extension opens its own window: you keep browsing in your main window meanwhile. <b>Cleaning</b> (step 4) deletes the first file by clicking, as you would, so keep the window visible for a few seconds. When the panel says <i>Fast mode</i>, it sends the same request claude.ai sends when you delete a file, so you can minimise the window: the rest goes on, and faster. If you close the window, everything stops; the next click picks up where it was. Doing everything with the window closed would need a server holding your claude.ai login, or relying on claude.ai's internal requests for the reading as well, which Anthropic does not publish and can change at any time: we chose not to. With the bookmarklet, the panel opens in the claude.ai tab you are on: keep that tab in front while it reads.",
    dragTip: "Don't click it here: drag it to your bookmarks bar, then click it while you are on claude.ai.",
    intro: 'Cleans the files you uploaded to claude.ai, the careful way: analyse first, delete only after your yes. When in doubt, it keeps. Free plan included.',
    notAff: 'Independent, unofficial project. Not affiliated with, endorsed by or supported by Anthropic. "Claude" is a trademark of Anthropic.',
    extTitle: 'Option 1: the extension (Chrome, Edge, Brave)',
    ext: [
      `Download <a href="${ZIP}">${ZIP}</a> and unzip it. Keep the <code>uploads-cleaner-extension</code> folder somewhere it will stay.`,
      'Open <code>chrome://extensions</code> (or <code>edge://extensions</code>, <code>brave://extensions</code>) and turn on <b>Developer mode</b>.',
      'Click <b>Load unpacked</b> and pick the <code>uploads-cleaner-extension</code> folder.',
      'Pin the icon (puzzle piece 🧩, then the pin), go to claude.ai and click <img class="ico" src="logo.svg" alt="">.',
    ],
    extNote: 'It only works on claude.ai, and only when you click its icon. It then opens claude.ai in a separate window that does the work: push that window to a corner and keep using your browser, just don\'t minimise it.',
    bmTitle: 'Option 2: the bookmarklet (any browser, Firefox included)',
    bm: 'Show your bookmarks bar (Ctrl+Shift+B, or ⌘+Shift+B on a Mac), drag the orange button above onto it, then click it on claude.ai.',
    use: 'A small panel opens at the bottom right: Settings, 1. Read (free, nothing is sent), 2. Ask (optional, uses some quota), 3. Analyse (deletes nothing), 4. Clean (only after you confirm). Keep the tab visible while it reads; scrolling or clicking only pauses it.',
    privacy: 'Your settings, lists and reports stay in your browser. Nothing is sent anywhere. Deleting an uploaded file does not erase text Claude already read from it in a conversation.',
    drag: 'Drag this button to your bookmarks bar',
    manual: 'Can\'t drag? Create a bookmark by hand, name it Claude Uploads Cleaner and paste this text as its address:',
  },
  fr: {
    label: 'Français',
    whyTitle: "Pourquoi une fenêtre à part ?",
    why: "Claude Uploads Cleaner n'a pas de serveur et ne demande jamais votre mot de passe : il travaille dans claude.ai, dans votre propre navigateur. Or les navigateurs mettent en veille les onglets cachés et les fenêtres réduites, ce qui compte à deux moments. <b>La lecture</b> (étape 1) ouvre vos projets et conversations un par un, comme vous le feriez, et une page en veille arrête de les charger : laissez la fenêtre à l'écran pendant la lecture (petite, dans un coin ou en partie recouverte, ça va ; réduite, non). C'est pour ça que l'extension ouvre sa propre fenêtre : vous continuez à naviguer dans votre fenêtre principale pendant ce temps. <b>Le nettoyage</b> (étape 4) supprime le premier fichier en cliquant, comme vous le feriez : gardez la fenêtre visible quelques secondes. Quand le panneau affiche <i>Mode rapide</i>, il envoie la même demande que claude.ai quand vous supprimez un fichier, et vous pouvez réduire la fenêtre : la suite continue, et plus vite. Si vous fermez la fenêtre, tout s'arrête ; le clic suivant reprend là où c'en était. Tout faire fenêtre fermée demanderait un serveur qui garde vos identifiants claude.ai, ou de passer aussi la lecture par les demandes internes de claude.ai, qu'Anthropic ne publie pas et peut changer à tout moment : nous avons choisi de ne pas le faire. Avec le marque-page, le panneau s'ouvre dans l'onglet claude.ai où vous êtes : gardez cet onglet au premier plan pendant la lecture.",
    dragTip: 'Ne cliquez pas ici : glissez-le dans votre barre de favoris, puis cliquez dessus quand vous êtes sur claude.ai.',
    intro: 'Nettoie avec précaution les fichiers que vous avez importés sur claude.ai : on analyse d\'abord, on ne supprime qu\'après votre « oui ». Au moindre doute, on garde. Plan gratuit compris.',
    notAff: 'Projet indépendant et non officiel. Ni affilié à Anthropic, ni approuvé, ni soutenu par Anthropic. « Claude » est une marque d\'Anthropic.',
    extTitle: 'Option 1 : l\'extension (Chrome, Edge, Brave)',
    ext: [
      `Téléchargez <a href="${ZIP}">${ZIP}</a> et décompressez-le. Rangez le dossier <code>uploads-cleaner-extension</code> dans un endroit où il restera.`,
      'Ouvrez <code>chrome://extensions</code> (ou <code>edge://extensions</code>, <code>brave://extensions</code>) et activez le <b>mode développeur</b>.',
      'Cliquez <b>Charger l\'extension non empaquetée</b> et choisissez le dossier <code>uploads-cleaner-extension</code>.',
      'Épinglez l\'icône (pièce de puzzle 🧩, puis l\'épingle), allez sur claude.ai et cliquez sur <img class="ico" src="logo.svg" alt="">.',
    ],
    extNote: 'Elle ne fonctionne que sur claude.ai, et seulement quand vous cliquez sur son icône. Elle ouvre alors claude.ai dans une fenêtre à part qui fait le travail : poussez-la dans un coin et continuez à utiliser votre navigateur, évitez juste de la réduire.',
    bmTitle: 'Option 2 : le marque-page (tous les navigateurs, Firefox compris)',
    bm: 'Affichez la barre de favoris (Ctrl+Maj+B, ou ⌘+Maj+B sur Mac), glissez-y le bouton orange ci-dessus, puis cliquez dessus sur claude.ai.',
    use: 'Un petit panneau s\'ouvre en bas à droite : Réglages, 1. Lire (gratuit, rien n\'est envoyé), 2. Demander (facultatif, consomme un peu de quota), 3. Analyser (ne supprime rien), 4. Nettoyer (seulement après votre confirmation). Gardez l\'onglet visible pendant la lecture ; faire défiler ou cliquer le met seulement en pause.',
    privacy: 'Vos réglages, listes et rapports restent dans votre navigateur. Rien n\'est envoyé ailleurs. Supprimer un fichier importé n\'efface pas le texte que Claude en a déjà lu dans une conversation.',
    drag: 'Glissez ce bouton dans votre barre de favoris',
    manual: 'Impossible de glisser ? Créez un favori à la main, nommez-le Claude Uploads Cleaner et collez ce texte comme adresse :',
  },
  es: {
    label: 'Español',
    whyTitle: "¿Por qué una ventana aparte?",
    why: "Claude Uploads Cleaner no tiene servidor y nunca te pide la contraseña: trabaja dentro de claude.ai, en tu propio navegador. Los navegadores duermen las pestañas ocultas y las ventanas minimizadas, y eso importa en dos momentos. <b>La lectura</b> (paso 1) abre tus proyectos y conversaciones uno a uno, como lo harías tú, y una página dormida deja de cargarlos: deja la ventana en pantalla mientras lee (pequeña, en una esquina o en parte tapada está bien; minimizada, no). Por eso la extensión abre su propia ventana: sigues navegando en tu ventana principal mientras tanto. <b>La limpieza</b> (paso 4) elimina el primer archivo haciendo clic, como lo harías tú: deja la ventana visible unos segundos. Cuando el panel muestra <i>Modo rápido</i>, envía la misma petición que claude.ai cuando eliminas un archivo, y puedes minimizar la ventana: el resto continúa, y más rápido. Si cierras la ventana, todo se detiene; el siguiente clic retoma donde estaba. Hacerlo todo con la ventana cerrada exigiría un servidor con tus credenciales de claude.ai, o pasar también la lectura por las peticiones internas de claude.ai, que Anthropic no publica y puede cambiar en cualquier momento: decidimos no hacerlo. Con el marcador, el panel se abre en la pestaña de claude.ai en la que estás: mantenla delante mientras lee.",
    dragTip: 'No hagas clic aquí: arrástralo a tu barra de marcadores y haz clic en él cuando estés en claude.ai.',
    intro: 'Limpia con cuidado los archivos que subiste a claude.ai: primero analiza y solo elimina después de tu «sí». Ante la duda, conserva. Plan gratuito incluido.',
    notAff: 'Proyecto independiente y no oficial. No está afiliado a Anthropic, ni aprobado ni respaldado por Anthropic. «Claude» es una marca de Anthropic.',
    extTitle: 'Opción 1: la extensión (Chrome, Edge, Brave)',
    ext: [
      `Descarga <a href="${ZIP}">${ZIP}</a> y descomprímelo. Guarda la carpeta <code>uploads-cleaner-extension</code> en un sitio donde vaya a quedarse.`,
      'Abre <code>chrome://extensions</code> (o <code>edge://extensions</code>, <code>brave://extensions</code>) y activa el <b>Modo de desarrollador</b>.',
      'Haz clic en <b>Cargar descomprimida</b> y elige la carpeta <code>uploads-cleaner-extension</code>.',
      'Fija el icono (pieza de puzle 🧩 y luego la chincheta), ve a claude.ai y haz clic en <img class="ico" src="logo.svg" alt="">.',
    ],
    extNote: 'Solo funciona en claude.ai, y solo cuando haces clic en su icono. Entonces abre claude.ai en una ventana aparte que hace el trabajo: llévala a una esquina y sigue usando el navegador, solo no la minimices.',
    bmTitle: 'Opción 2: el marcador (cualquier navegador, Firefox incluido)',
    bm: 'Muestra la barra de marcadores (Ctrl+Mayús+B, o ⌘+Mayús+B en Mac), arrastra a ella el botón naranja de arriba y haz clic en él dentro de claude.ai.',
    use: 'Se abre un panel pequeño abajo a la derecha: Ajustes, 1. Leer (gratis, no se envía nada), 2. Preguntar (opcional, consume algo de cuota), 3. Analizar (no elimina nada), 4. Limpiar (solo tras tu confirmación). Mantén visible la pestaña durante la lectura; desplazarte o hacer clic solo la pausa.',
    privacy: 'Tus ajustes, listas e informes se quedan en tu navegador. No se envía nada a ningún sitio. Eliminar un archivo subido no borra el texto que Claude ya leyó de él en una conversación.',
    drag: 'Arrastra este botón a tu barra de marcadores',
    manual: '¿No puedes arrastrar? Crea un marcador a mano, llámalo Claude Uploads Cleaner y pega este texto como dirección:',
  },
  zh: {
    label: '中文',
    whyTitle: "为什么要单独的窗口？",
    why: "Claude Uploads Cleaner 没有服务器，也从不索要你的密码：它在你自己的浏览器里、在 claude.ai 内部工作。浏览器会让隐藏的标签页和最小化的窗口休眠，这在两个阶段有影响。<b>读取</b>（第 1 步）会像你一样逐个打开项目和对话，而休眠的页面会停止加载它们：读取期间请让窗口留在屏幕上（小一点、放在角落或被部分遮挡都可以，最小化不行）。所以扩展会打开单独的窗口：这期间你可以继续在主窗口里浏览。<b>清理</b>（第 4 步）会像你一样通过点击删除第一个文件，请让窗口保持可见几秒钟。当面板显示 <i>快速模式</i> 后，它会发送与你删除文件时 claude.ai 发送的相同请求，这时你可以最小化窗口：其余文件会继续删除，而且更快。如果你关闭窗口，一切都会停止；下次点击会从中断处继续。要在关闭窗口的情况下完成一切，需要一个保存你 claude.ai 登录信息的服务器，或者让读取也依赖 claude.ai 的内部请求，而 Anthropic 并未公开这些请求、随时可能更改：我们选择不这样做。使用书签工具时，面板会在你当前的 claude.ai 标签页中打开：读取期间请让这个标签页保持在前台。",
    dragTip: '不要在这里点击：把它拖到书签栏，然后在 claude.ai 页面上点击它。',
    intro: '谨慎地清理你上传到 claude.ai 的文件：先分析，只有在你确认后才删除。只要有疑问，就保留。免费版也可以使用。',
    notAff: '独立的非官方项目，与 Anthropic 无关联，也未获得 Anthropic 的认可或支持。“Claude”是 Anthropic 的商标。',
    extTitle: '方式一：浏览器扩展（Chrome、Edge、Brave）',
    ext: [
      `下载 <a href="${ZIP}">${ZIP}</a> 并解压。把 <code>uploads-cleaner-extension</code> 文件夹放在不会被删除的位置。`,
      '打开 <code>chrome://extensions</code>（或 <code>edge://extensions</code>、<code>brave://extensions</code>），并打开<b>开发者模式</b>。',
      '点击<b>加载已解压的扩展程序</b>，选择 <code>uploads-cleaner-extension</code> 文件夹。',
      '固定图标（点击拼图 🧩，再点击图钉），打开 claude.ai，然后点击 <img class="ico" src="logo.svg" alt="">。',
    ],
    extNote: '它只在 claude.ai 上运行，而且只在你点击图标时运行。它会在一个单独的窗口中打开 claude.ai 来完成工作：把这个窗口移到角落，继续使用浏览器即可，只是不要最小化它。',
    bmTitle: '方式二：书签工具（任意浏览器，包括 Firefox）',
    bm: '显示书签栏（Ctrl+Shift+B，Mac 上为 ⌘+Shift+B），把上方的橙色按钮拖到书签栏上，然后在 claude.ai 页面点击它。',
    use: '右下角会打开一个小面板：设置、1. 读取（免费，不发送任何内容）、2. 询问（可选，会消耗少量额度）、3. 分析（不删除任何内容）、4. 清理（仅在你确认之后）。读取期间请保持标签页可见；滚动或点击只会让它暂停。',
    privacy: '你的设置、列表和报告都保存在你的浏览器中，不会发送到任何地方。删除上传的文件不会清除 Claude 已在对话中读取过的文字。',
    drag: '把这个按钮拖到书签栏',
    manual: '无法拖动？手动新建一个书签，命名为 Claude Uploads Cleaner，并把下面的文字粘贴为网址：',
  },
  ar: {
    label: 'العربية',
    whyTitle: "لماذا نافذة منفصلة؟",
    why: "لا يملك Claude Uploads Cleaner خادمًا ولا يطلب كلمة مرورك أبدًا: إنه يعمل داخل claude.ai في متصفحك أنت. والمتصفحات تُنيم التبويبات المخفية والنوافذ المصغّرة، وهذا مهم في مرحلتين. <b>القراءة</b> (الخطوة 1) تفتح مشاريعك ومحادثاتك واحدًا تلو الآخر كما كنت ستفعل، والصفحة النائمة تتوقف عن تحميلها: أبقِ النافذة على الشاشة أثناء القراءة (صغيرة أو في زاوية أو مغطاة جزئيًا لا بأس، أما مصغّرة فلا). لهذا تفتح الإضافة نافذة خاصة بها: تتابع التصفح في نافذتك الرئيسية في الأثناء. <b>التنظيف</b> (الخطوة 4) يحذف الملف الأول بالنقر كما كنت ستفعل: أبقِ النافذة ظاهرة بضع ثوانٍ. وعندما تعرض اللوحة <i>الوضع السريع</i>، يرسل الطلب نفسه الذي يرسله claude.ai عند حذفك ملفًا، ويمكنك تصغير النافذة: يستمر الباقي وبسرعة أكبر. إذا أغلقت النافذة يتوقف كل شيء، وتستأنف النقرة التالية من حيث توقف. أما إنجاز كل شيء والنافذة مغلقة فيتطلب خادمًا يحتفظ ببيانات دخولك إلى claude.ai، أو الاعتماد في القراءة أيضًا على طلبات claude.ai الداخلية التي لا تنشرها Anthropic وقد تغيّرها في أي وقت: اخترنا ألا نفعل ذلك. ومع الإشارة المرجعية تُفتح اللوحة في تبويب claude.ai الذي أنت فيه: أبقِ هذا التبويب في الواجهة أثناء القراءة.",
    dragTip: 'لا تنقر هنا: اسحبه إلى شريط الإشارات المرجعية، ثم انقر عليه وأنت على claude.ai.',
    intro: 'ينظّف بحذر الملفات التي رفعتها إلى claude.ai: يحلّل أولًا، ولا يحذف إلا بعد موافقتك. عند الشك، يحتفظ بالملف. يعمل أيضًا مع الخطة المجانية.',
    notAff: 'مشروع مستقل وغير رسمي. ليس تابعًا لشركة Anthropic، ولا معتمدًا أو مدعومًا منها. «Claude» علامة تجارية لشركة Anthropic.',
    extTitle: 'الخيار 1: الإضافة (Chrome وEdge وBrave)',
    ext: [
      `نزّل <a href="${ZIP}">${ZIP}</a> وفكّ ضغطه. ضع المجلد <code>uploads-cleaner-extension</code> في مكان سيبقى فيه.`,
      'افتح <code>chrome://extensions</code> (أو <code>edge://extensions</code>، <code>brave://extensions</code>) وفعّل <b>وضع المطوّر</b>.',
      'انقر على <b>تحميل إضافة غير مضغوطة</b> واختر المجلد <code>uploads-cleaner-extension</code>.',
      'ثبّت الأيقونة (قطعة الأحجية 🧩 ثم الدبوس)، واذهب إلى claude.ai وانقر على <img class="ico" src="logo.svg" alt="">.',
    ],
    extNote: 'لا تعمل إلا على claude.ai، وفقط عند النقر على أيقونتها. تفتح عندها claude.ai في نافذة منفصلة تتولى العمل: ضعها في زاوية وتابع استخدام متصفحك، فقط لا تصغّرها.',
    bmTitle: 'الخيار 2: الإشارة المرجعية (أي متصفح، بما فيه Firefox)',
    bm: 'أظهر شريط الإشارات المرجعية (Ctrl+Shift+B، أو ⌘+Shift+B في Mac)، واسحب إليه الزر البرتقالي أعلاه، ثم انقر عليه وأنت على claude.ai.',
    use: 'تُفتح لوحة صغيرة في أسفل الشاشة: الإعدادات، 1. القراءة (مجانية، لا يُرسل شيء)، 2. السؤال (اختياري، يستهلك قليلًا من الحصة)، 3. التحليل (لا يحذف شيئًا)، 4. التنظيف (فقط بعد تأكيدك). أبقِ التبويب ظاهرًا أثناء القراءة؛ التمرير أو النقر يوقفها مؤقتًا فقط.',
    privacy: 'تبقى إعداداتك وقوائمك وتقاريرك في متصفحك. لا يُرسل أي شيء إلى أي مكان. حذف ملف مرفوع لا يمحو النص الذي قرأه Claude منه بالفعل في محادثة.',
    drag: 'اسحب هذا الزر إلى شريط الإشارات المرجعية',
    manual: 'لا تستطيع السحب؟ أنشئ إشارة مرجعية يدويًا، وسمّها Claude Uploads Cleaner، والصق هذا النص كعنوان لها:',
  },
};
const order = ['en', 'fr', 'es', 'zh', 'ar'];
const section = (k) => { const t = L[k]; return `
<section class="lang" id="${k}" lang="${k}" dir="${k === 'ar' ? 'rtl' : 'ltr'}">
<h2>${t.label}</h2>
<p class="lead">${t.intro}</p>
<div class="card">
<h3><span class="tag">1</span>${t.extTitle}</h3>
<ol class="steps">${t.ext.map((x) => `<li>${x}</li>`).join('')}</ol>
<p class="muted">${t.extNote}</p>
<details><summary>${t.whyTitle}</summary><p class="muted">${t.why}</p></details>
</div>
<div class="card">
<h3><span class="tag">2</span>${t.bmTitle}</h3>
<p>${t.bm}</p>
</div>
<p>${t.use}</p>
<p class="safe">${t.privacy}</p>
<p class="muted small">${t.notAff}</p>
</section>`; };

const page = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${NAME}: install / installer / instalar / 安装 / تثبيت</title>
<link rel="icon" href="logo.svg" type="image/svg+xml">
<style>
  :root {
    --bg: #faf8f5; --card: #ffffff; --ink: #1c1b1a; --muted: #6f6b64; --line: #ece7df;
    --accent: #d97757; --accent-2: #c2522b; --green: #1fa56b; --green-ink: #137a4e; --green-bg: #eef9f3;
    --warn-bg: #fff4ec; --warn-line: #fbd5bf;
  }
  @media (prefers-color-scheme: dark) {
    :root { --bg: #161514; --card: #201f1d; --ink: #f2efe9; --muted: #a39e95; --line: #34322e;
      --green-ink: #5fd3a0; --green-bg: #15281f; --warn-bg: #2d1e16; --warn-line: #5a3524; }
  }
  * { box-sizing: border-box; }
  html { scroll-behavior: smooth; }
  body { margin: 0; font: 16px/1.65 ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", "Noto Sans Arabic", "Noto Sans SC", sans-serif; color: var(--ink); background: var(--bg); -webkit-font-smoothing: antialiased; }
  body::before { content: ""; display: block; height: 4px; background: linear-gradient(90deg, #d97757, #e8a33d 55%, #1fa56b); }
  a { color: var(--accent-2); }
  code { font: .88em ui-monospace, SFMono-Regular, Consolas, monospace; background: color-mix(in srgb, var(--accent) 10%, transparent); padding: .1em .4em; border-radius: 6px; }
  .wrap { max-width: 860px; margin: 0 auto; padding: 0 22px; }
  nav { position: sticky; top: 0; z-index: 5; backdrop-filter: blur(10px); background: color-mix(in srgb, var(--bg) 82%, transparent); border-bottom: 1px solid var(--line); }
  nav .wrap { display: flex; align-items: center; gap: 6px; height: 56px; overflow-x: auto; }
  nav .brand { display: flex; align-items: center; gap: 8px; font-weight: 650; margin-inline-end: auto; white-space: nowrap; color: var(--ink); text-decoration: none; }
  nav .brand img { width: 26px; height: 26px; }
  nav .langs a { padding: 5px 11px; border-radius: 99px; text-decoration: none; color: var(--muted); font-size: 14px; white-space: nowrap; }
  nav .langs a:hover { background: var(--card); color: var(--ink); }
  .hero { text-align: center; padding: 64px 0 34px; }
  .hero img.logo { width: 104px; height: 104px; filter: drop-shadow(0 14px 28px rgba(194,82,43,.28)); }
  .hero h1 { font-size: clamp(32px, 5vw, 48px); line-height: 1.1; letter-spacing: -.03em; margin: 22px 0 12px; }
  .hero h1 span { background: linear-gradient(90deg, #d97757, #c2522b 50%, #1fa56b); -webkit-background-clip: text; background-clip: text; color: transparent; }
  .hero p.tag-line { font-size: 19px; color: var(--muted); max-width: 620px; margin: 0 auto; }
  .chips { display: flex; justify-content: center; flex-wrap: wrap; gap: 8px; margin-top: 18px; }
  .chip { font-size: 13px; padding: 4px 12px; border-radius: 99px; border: 1px solid var(--line); background: var(--card); color: var(--muted); text-decoration: none; }
  .chip.ok { color: var(--green-ink); background: var(--green-bg); border-color: transparent; }
  .cta { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 14px; margin: 26px 0 10px; }
  .cta > div { background: var(--card); border: 1px solid var(--line); border-radius: 20px; padding: 22px; text-align: center; box-shadow: 0 1px 2px rgba(0,0,0,.04); }
  .cta h4 { margin: 0 0 12px; font-size: 13px; text-transform: uppercase; letter-spacing: .06em; color: var(--muted); }
  .btn { display: inline-flex; align-items: center; gap: 8px; padding: 13px 22px; border-radius: 14px; text-decoration: none; font-weight: 600; font-size: 16px; transition: transform .12s, box-shadow .12s, background .12s; }
  .btn:hover { transform: translateY(-1px); }
  .dl { color: #fff; background: linear-gradient(180deg, #e0835f, #c96442); box-shadow: 0 8px 20px -8px rgba(194,82,43,.7); }
  .bm { color: var(--accent-2); background: color-mix(in srgb, var(--accent) 14%, var(--card)); border: 2px dashed var(--accent); cursor: grab; }
  @media (prefers-color-scheme: dark) { .bm { color: #f0a383; } }
  .bm:active { cursor: grabbing; }
  .cta p { margin: 12px 0 0; }
  .warn { background: var(--warn-bg); border: 1px solid var(--warn-line); border-radius: 14px; padding: 12px 16px; font-size: 14px; text-align: start; }
  .notice { font-size: 13px; color: var(--muted); text-align: center; margin: 18px auto 0; max-width: 680px; }
  .muted { color: var(--muted); font-size: 14px; }
  .small { font-size: 13px; }
  section.lang { padding-top: 40px; margin-top: 40px; border-top: 1px solid var(--line); scroll-margin-top: 60px; }
  h2 { font-size: 28px; letter-spacing: -.02em; margin: 0 0 8px; }
  .lead { font-size: 17px; color: var(--muted); }
  .card { background: var(--card); border: 1px solid var(--line); border-radius: 18px; padding: 6px 22px 10px; margin: 16px 0; }
  h3 { font-size: 17px; display: flex; align-items: center; gap: 10px; }
  .tag { display: inline-grid; place-items: center; width: 26px; height: 26px; border-radius: 8px; background: linear-gradient(135deg, #ec8a5e, #c2522b); color: #fff; font-size: 13px; flex: none; }
  ol.steps { list-style: none; counter-reset: s; padding: 0; margin: 0; }
  ol.steps li { counter-increment: s; position: relative; padding-inline-start: 40px; margin: 12px 0; }
  ol.steps li::before { content: counter(s); position: absolute; inset-inline-start: 0; top: 1px; width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; font-size: 13px; font-weight: 600; color: var(--accent-2); background: color-mix(in srgb, var(--accent) 14%, transparent); }
  img.ico { width: 18px; height: 18px; vertical-align: -3px; }
  .safe { background: var(--green-bg); color: var(--green-ink); border-radius: 14px; padding: 12px 16px 12px 44px; position: relative; font-size: 15px; }
  [dir=rtl] .safe { padding: 12px 44px 12px 16px; }
  .safe::before { content: "✓"; position: absolute; inset-inline-start: 14px; top: 12px; width: 20px; height: 20px; border-radius: 50%; background: var(--green); color: #fff; display: grid; place-items: center; font-size: 12px; font-weight: 700; }
  .manual { margin: 50px 0 60px; padding-top: 30px; border-top: 1px solid var(--line); }
  .manual h2 { font-size: 20px; }
  textarea { width: 100%; height: 76px; font: 12px ui-monospace, Consolas, monospace; direction: ltr; border: 1px solid var(--line); border-radius: 12px; padding: 10px; background: var(--card); color: var(--muted); }
  footer { text-align: center; color: var(--muted); font-size: 13px; padding: 30px 0 50px; }
</style>
</head>
<body>
<nav><div class="wrap">
  <a class="brand" href="#top"><img src="logo.svg" alt="">${NAME}</a>
  <span class="langs">${order.map((k) => `<a href="#${k}">${L[k].label}</a>`).join('')}</span>
</div></nav>

<main class="wrap" id="top">
<div class="hero">
  <img class="logo" src="logo.svg" alt="${NAME} logo">
  <h1>Claude <span>Uploads Cleaner</span></h1>
  <p class="tag-line">${L.en.intro}</p>
  <div class="chips">
    <span class="chip">v${version}</span><span class="chip">MIT</span><span class="chip ok">✓ EN · FR · ES · 中文 · العربية</span>
    <a class="chip" href="https://github.com/0lympedegouges/Claude-uploads-cleaner">GitHub ↗</a>
  </div>
</div>

<div class="cta">
  <div>
    <h4>Chrome · Edge · Brave</h4>
    <a class="btn dl" href="${ZIP}" download>⬇ ${ZIP}</a>
    <p class="muted small">${L.en.extNote}<br>${L.fr.extNote}</p>
  </div>
  <div>
    <h4>Bookmarklet · Firefox ✓</h4>
    <a class="btn bm" href="${esc(href)}" title="${NAME}" onclick="event.preventDefault(); document.getElementById('dragtip').hidden = false;">🧹 ${NAME}</a>
    <p class="muted small">${order.map((k) => `<span dir="${k === 'ar' ? 'rtl' : 'ltr'}">${L[k].drag}</span>`).join(' · ')}</p>
  </div>
</div>
<p id="dragtip" class="warn" hidden>⬆️ ${order.map((k) => `<span dir="${k === 'ar' ? 'rtl' : 'ltr'}">${L[k].dragTip}</span>`).join('<br>')}</p>
<p class="notice">${L.en.notAff}<br>${L.fr.notAff}</p>

${order.map(section).join('\n')}

<div class="manual">
<h2>${order.map((k) => `<span dir="auto">${L[k].label}</span>`).join(' · ')}</h2>
${order.map((k) => `<p class="muted" dir="${k === 'ar' ? 'rtl' : 'ltr'}">${L[k].manual}</p>`).join('\n')}
<textarea readonly onclick="this.select()">${esc(href)}</textarea>
</div>
</main>
<footer>${NAME} · MIT · <a href="https://github.com/0lympedegouges/Claude-uploads-cleaner">GitHub</a></footer>
</body>
</html>
`;
writeFileSync(join(root, 'docs', 'install.html'), page);
console.log(`docs/install.html written (bookmarklet: ${Math.round(href.length / 1024)} KB)`);

// ---------- browser extension (Chrome, Edge, Brave, Opera…) ----------
const manifest = {
  manifest_version: 3,
  name: '__MSG_name__',
  short_name: 'Uploads Cleaner',
  version,
  description: '__MSG_description__',
  default_locale: 'en',
  homepage_url: 'https://github.com/0lympedegouges/Claude-uploads-cleaner',
  // claude.ai only: the button opens claude.ai in a separate work window and shows the panel there.
  // No other site, nothing runs until you click.
  permissions: ['scripting'],
  host_permissions: ['https://claude.ai/*'],
  background: { service_worker: 'background.js' },
  action: { default_title: '__MSG_name__', default_icon: { 16: 'icons/icon-16.png', 32: 'icons/icon-32.png', 48: 'icons/icon-48.png', 128: 'icons/icon-128.png' } },
  icons: { 16: 'icons/icon-16.png', 32: 'icons/icon-32.png', 48: 'icons/icon-48.png', 128: 'icons/icon-128.png' },
};
// Name and store description in the 5 languages (the panel itself picks the browser's language).
const LOCALES = {
  en: 'Unofficial, not affiliated with Anthropic. Cleans the files you uploaded to claude.ai the careful way: analyse first, delete only after your yes.',
  fr: 'Non officiel, non affilié à Anthropic. Nettoie avec précaution vos fichiers importés sur claude.ai : analyse d\'abord, suppression seulement après votre oui.',
  es: 'No oficial, no afiliado a Anthropic. Limpia con cuidado los archivos que subiste a claude.ai: primero analiza y solo elimina tras tu sí.',
  zh_CN: '非官方，与 Anthropic 无关联。谨慎清理你上传到 claude.ai 的文件：先分析，确认后才删除。',
  ar: 'غير رسمي وغير تابع لشركة Anthropic. ينظّف بحذر ملفاتك المرفوعة إلى claude.ai: يحلّل أولًا ولا يحذف إلا بعد موافقتك.',
};
for (const [loc, description] of Object.entries(LOCALES)) {
  mkdirSync(join(root, 'extension', '_locales', loc), { recursive: true });
  writeFileSync(join(root, 'extension', '_locales', loc, 'messages.json'), JSON.stringify({ name: { message: NAME }, description: { message: description } }, null, 2) + '\n');
}
writeFileSync(join(root, 'extension', 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
writeFileSync(join(root, 'extension', 'uploads-cleaner.js'), '// Built by tools/build-bookmarklet.mjs from skills/uploads-cleaner/scripts. Do not edit by hand.\n' + code + '\n');
console.log('extension/ written');

// ---------- docs/uploads-cleaner-extension.zip (what people download from the install page) ----------
// A plain zip with no compression, written by hand so the build needs nothing but Node 22+.
const { crc32 } = await import('node:zlib');
const files = ['manifest.json', 'background.js', 'uploads-cleaner.js', ...Object.keys(LOCALES).map((l) => `_locales/${l}/messages.json`), 'icons/icon-16.png', 'icons/icon-32.png', 'icons/icon-48.png', 'icons/icon-128.png'];
const chunks = [], central = [];
let offset = 0;
for (const name of files) {
  const data = readFileSync(join(root, 'extension', name));
  const fname = Buffer.from('uploads-cleaner-extension/' + name);
  const crc = crc32(data) >>> 0;
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6);
  local.writeUInt32LE(crc, 14); local.writeUInt32LE(data.length, 18); local.writeUInt32LE(data.length, 22); local.writeUInt16LE(fname.length, 26);
  const cen = Buffer.alloc(46);
  cen.writeUInt32LE(0x02014b50, 0); cen.writeUInt16LE(20, 4); cen.writeUInt16LE(20, 6); cen.writeUInt16LE(0x0800, 8);
  cen.writeUInt32LE(crc, 16); cen.writeUInt32LE(data.length, 20); cen.writeUInt32LE(data.length, 24); cen.writeUInt16LE(fname.length, 28);
  cen.writeUInt32LE(offset, 42);
  chunks.push(local, fname, data);
  central.push(cen, fname);
  offset += 30 + fname.length + data.length;
}
const cenSize = central.reduce((n, b) => n + b.length, 0);
const end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10);
end.writeUInt32LE(cenSize, 12); end.writeUInt32LE(offset, 16);
writeFileSync(join(root, 'docs', 'uploads-cleaner-extension.zip'), Buffer.concat([...chunks, ...central, end]));
console.log('docs/uploads-cleaner-extension.zip written');
