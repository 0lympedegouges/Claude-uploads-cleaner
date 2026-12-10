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
    dragTip: "Don't click it here: drag it to your bookmarks bar, then click it while you are on claude.ai.",
    intro: 'Cleans the files you uploaded to claude.ai, the careful way: analyse first, delete only after your yes. When in doubt, it keeps. Free plan included.',
    notAff: 'Independent, unofficial project. Not affiliated with, endorsed by or supported by Anthropic. "Claude" is a trademark of Anthropic.',
    extTitle: 'Option 1: the extension (Chrome, Edge, Brave)',
    ext: [
      `Download <a href="${ZIP}">${ZIP}</a> and unzip it. Keep the <code>uploads-cleaner-extension</code> folder somewhere it will stay.`,
      'Open <code>chrome://extensions</code> (or <code>edge://extensions</code>, <code>brave://extensions</code>) and turn on <b>Developer mode</b>.',
      'Click <b>Load unpacked</b> and pick the <code>uploads-cleaner-extension</code> folder.',
      'Pin the icon (puzzle piece 🧩, then the pin), go to claude.ai and click 🧹.',
    ],
    extNote: 'It can only reach the claude.ai tab, and only when you click its icon.',
    bmTitle: 'Option 2: the bookmarklet (any browser, Firefox included)',
    bm: 'Show your bookmarks bar (Ctrl+Shift+B, or ⌘+Shift+B on a Mac), drag the orange button above onto it, then click it on claude.ai.',
    use: 'A small panel opens at the bottom right: Settings, 1. Read (free, nothing is sent), 2. Ask (optional, uses some quota), 3. Analyse (deletes nothing), 4. Clean (only after you confirm). Keep the tab visible while it reads; scrolling or clicking only pauses it.',
    privacy: 'Your settings, lists and reports stay in your browser. Nothing is sent anywhere. Deleting an uploaded file does not erase text Claude already read from it in a conversation.',
    drag: 'Drag this button to your bookmarks bar',
    manual: 'Can\'t drag? Create a bookmark by hand, name it Claude Uploads Cleaner and paste this text as its address:',
  },
  fr: {
    label: 'Français',
    dragTip: 'Ne cliquez pas ici : glissez-le dans votre barre de favoris, puis cliquez dessus quand vous êtes sur claude.ai.',
    intro: 'Nettoie avec précaution les fichiers que vous avez importés sur claude.ai : on analyse d\'abord, on ne supprime qu\'après votre « oui ». Au moindre doute, on garde. Plan gratuit compris.',
    notAff: 'Projet indépendant et non officiel. Ni affilié à Anthropic, ni approuvé, ni soutenu par Anthropic. « Claude » est une marque d\'Anthropic.',
    extTitle: 'Option 1 : l\'extension (Chrome, Edge, Brave)',
    ext: [
      `Téléchargez <a href="${ZIP}">${ZIP}</a> et décompressez-le. Rangez le dossier <code>uploads-cleaner-extension</code> dans un endroit où il restera.`,
      'Ouvrez <code>chrome://extensions</code> (ou <code>edge://extensions</code>, <code>brave://extensions</code>) et activez le <b>mode développeur</b>.',
      'Cliquez <b>Charger l\'extension non empaquetée</b> et choisissez le dossier <code>uploads-cleaner-extension</code>.',
      'Épinglez l\'icône (pièce de puzzle 🧩, puis l\'épingle), allez sur claude.ai et cliquez sur 🧹.',
    ],
    extNote: 'Elle n\'a accès qu\'à l\'onglet claude.ai, et seulement quand vous cliquez sur son icône.',
    bmTitle: 'Option 2 : le marque-page (tous les navigateurs, Firefox compris)',
    bm: 'Affichez la barre de favoris (Ctrl+Maj+B, ou ⌘+Maj+B sur Mac), glissez-y le bouton orange ci-dessus, puis cliquez dessus sur claude.ai.',
    use: 'Un petit panneau s\'ouvre en bas à droite : Réglages, 1. Lire (gratuit, rien n\'est envoyé), 2. Demander (facultatif, consomme un peu de quota), 3. Analyser (ne supprime rien), 4. Nettoyer (seulement après votre confirmation). Gardez l\'onglet visible pendant la lecture ; faire défiler ou cliquer le met seulement en pause.',
    privacy: 'Vos réglages, listes et rapports restent dans votre navigateur. Rien n\'est envoyé ailleurs. Supprimer un fichier importé n\'efface pas le texte que Claude en a déjà lu dans une conversation.',
    drag: 'Glissez ce bouton dans votre barre de favoris',
    manual: 'Impossible de glisser ? Créez un favori à la main, nommez-le Claude Uploads Cleaner et collez ce texte comme adresse :',
  },
  es: {
    label: 'Español',
    dragTip: 'No hagas clic aquí: arrástralo a tu barra de marcadores y haz clic en él cuando estés en claude.ai.',
    intro: 'Limpia con cuidado los archivos que subiste a claude.ai: primero analiza y solo elimina después de tu «sí». Ante la duda, conserva. Plan gratuito incluido.',
    notAff: 'Proyecto independiente y no oficial. No está afiliado a Anthropic, ni aprobado ni respaldado por Anthropic. «Claude» es una marca de Anthropic.',
    extTitle: 'Opción 1: la extensión (Chrome, Edge, Brave)',
    ext: [
      `Descarga <a href="${ZIP}">${ZIP}</a> y descomprímelo. Guarda la carpeta <code>uploads-cleaner-extension</code> en un sitio donde vaya a quedarse.`,
      'Abre <code>chrome://extensions</code> (o <code>edge://extensions</code>, <code>brave://extensions</code>) y activa el <b>Modo de desarrollador</b>.',
      'Haz clic en <b>Cargar descomprimida</b> y elige la carpeta <code>uploads-cleaner-extension</code>.',
      'Fija el icono (pieza de puzle 🧩 y luego la chincheta), ve a claude.ai y haz clic en 🧹.',
    ],
    extNote: 'Solo tiene acceso a la pestaña de claude.ai, y solo cuando haces clic en su icono.',
    bmTitle: 'Opción 2: el marcador (cualquier navegador, Firefox incluido)',
    bm: 'Muestra la barra de marcadores (Ctrl+Mayús+B, o ⌘+Mayús+B en Mac), arrastra a ella el botón naranja de arriba y haz clic en él dentro de claude.ai.',
    use: 'Se abre un panel pequeño abajo a la derecha: Ajustes, 1. Leer (gratis, no se envía nada), 2. Preguntar (opcional, consume algo de cuota), 3. Analizar (no elimina nada), 4. Limpiar (solo tras tu confirmación). Mantén visible la pestaña durante la lectura; desplazarte o hacer clic solo la pausa.',
    privacy: 'Tus ajustes, listas e informes se quedan en tu navegador. No se envía nada a ningún sitio. Eliminar un archivo subido no borra el texto que Claude ya leyó de él en una conversación.',
    drag: 'Arrastra este botón a tu barra de marcadores',
    manual: '¿No puedes arrastrar? Crea un marcador a mano, llámalo Claude Uploads Cleaner y pega este texto como dirección:',
  },
  zh: {
    label: '中文',
    dragTip: '不要在这里点击：把它拖到书签栏，然后在 claude.ai 页面上点击它。',
    intro: '谨慎地清理你上传到 claude.ai 的文件：先分析，只有在你确认后才删除。只要有疑问，就保留。免费版也可以使用。',
    notAff: '独立的非官方项目，与 Anthropic 无关联，也未获得 Anthropic 的认可或支持。“Claude”是 Anthropic 的商标。',
    extTitle: '方式一：浏览器扩展（Chrome、Edge、Brave）',
    ext: [
      `下载 <a href="${ZIP}">${ZIP}</a> 并解压。把 <code>uploads-cleaner-extension</code> 文件夹放在不会被删除的位置。`,
      '打开 <code>chrome://extensions</code>（或 <code>edge://extensions</code>、<code>brave://extensions</code>），并打开<b>开发者模式</b>。',
      '点击<b>加载已解压的扩展程序</b>，选择 <code>uploads-cleaner-extension</code> 文件夹。',
      '固定图标（点击拼图 🧩，再点击图钉），打开 claude.ai，然后点击 🧹。',
    ],
    extNote: '它只能访问 claude.ai 标签页，而且只在你点击图标时访问。',
    bmTitle: '方式二：书签工具（任意浏览器，包括 Firefox）',
    bm: '显示书签栏（Ctrl+Shift+B，Mac 上为 ⌘+Shift+B），把上方的橙色按钮拖到书签栏上，然后在 claude.ai 页面点击它。',
    use: '右下角会打开一个小面板：设置、1. 读取（免费，不发送任何内容）、2. 询问（可选，会消耗少量额度）、3. 分析（不删除任何内容）、4. 清理（仅在你确认之后）。读取期间请保持标签页可见；滚动或点击只会让它暂停。',
    privacy: '你的设置、列表和报告都保存在你的浏览器中，不会发送到任何地方。删除上传的文件不会清除 Claude 已在对话中读取过的文字。',
    drag: '把这个按钮拖到书签栏',
    manual: '无法拖动？手动新建一个书签，命名为 Claude Uploads Cleaner，并把下面的文字粘贴为网址：',
  },
  ar: {
    label: 'العربية',
    dragTip: 'لا تنقر هنا: اسحبه إلى شريط الإشارات المرجعية، ثم انقر عليه وأنت على claude.ai.',
    intro: 'ينظّف بحذر الملفات التي رفعتها إلى claude.ai: يحلّل أولًا، ولا يحذف إلا بعد موافقتك. عند الشك، يحتفظ بالملف. يعمل أيضًا مع الخطة المجانية.',
    notAff: 'مشروع مستقل وغير رسمي. ليس تابعًا لشركة Anthropic، ولا معتمدًا أو مدعومًا منها. «Claude» علامة تجارية لشركة Anthropic.',
    extTitle: 'الخيار 1: الإضافة (Chrome وEdge وBrave)',
    ext: [
      `نزّل <a href="${ZIP}">${ZIP}</a> وفكّ ضغطه. ضع المجلد <code>uploads-cleaner-extension</code> في مكان سيبقى فيه.`,
      'افتح <code>chrome://extensions</code> (أو <code>edge://extensions</code>، <code>brave://extensions</code>) وفعّل <b>وضع المطوّر</b>.',
      'انقر على <b>تحميل إضافة غير مضغوطة</b> واختر المجلد <code>uploads-cleaner-extension</code>.',
      'ثبّت الأيقونة (قطعة الأحجية 🧩 ثم الدبوس)، واذهب إلى claude.ai وانقر على 🧹.',
    ],
    extNote: 'لا تصل إلا إلى تبويب claude.ai، وفقط عند النقر على أيقونتها.',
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
<section id="${k}" lang="${k}" dir="${k === 'ar' ? 'rtl' : 'ltr'}">
<h2>${t.label}</h2>
<p>${t.intro}</p>
<h3>${t.extTitle}</h3>
<ol>${t.ext.map((x) => `<li>${x}</li>`).join('')}</ol>
<p class="muted">${t.extNote}</p>
<h3>${t.bmTitle}</h3>
<p>${t.bm}</p>
<p>${t.use}</p>
<p class="muted">${t.privacy}</p>
<p class="muted"><b>${t.notAff}</b></p>
</section>`; };

const page = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${NAME}: install / installer / instalar / 安装 / تثبيت</title>
<style>
  body { font: 16px/1.6 system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", "Noto Sans Arabic", "Noto Sans SC", sans-serif; max-width: 780px; margin: 40px auto; padding: 0 20px; color: #1f1e1d; background: #faf9f5; }
  h1 { font-size: 30px; margin-bottom: 4px; }
  h2 { font-size: 22px; margin-top: 44px; border-top: 1px solid #e3ded2; padding-top: 24px; }
  h3 { font-size: 17px; margin-top: 22px; }
  .bm { display: inline-block; padding: 12px 22px; border-radius: 10px; background: #c96442; color: #fff; text-decoration: none; font-weight: 600; font-size: 18px; cursor: grab; }
  .dl { display: inline-block; padding: 12px 22px; border-radius: 10px; border: 2px solid #c96442; color: #c96442; text-decoration: none; font-weight: 600; font-size: 18px; margin: 6px; }
  .box { background: #fff; border: 1px solid #e3ded2; border-radius: 12px; padding: 18px 22px; margin: 18px 0; text-align: center; }
  .warn { background: #fff7ed; border: 1px solid #fed7aa; border-radius: 10px; padding: 10px 14px; font-size: 14px; }
  .muted { color: #6b6760; font-size: 14px; }
  nav a { margin: 0 6px; }
  textarea { width: 100%; height: 70px; font: 12px monospace; direction: ltr; }
</style>
</head>
<body>
<nav>${order.map((k) => `<a href="#${k}">${L[k].label}</a>`).join('·')}</nav>
<h1>🧹 ${NAME}</h1>
<p class="muted">v${version} · MIT · <a href="https://github.com/0lympedegouges/Claude-uploads-cleaner">GitHub</a></p>
<p class="warn">⚠️ ${L.en.notAff}<br>${L.fr.notAff}</p>

<div class="box">
  <a class="dl" href="${ZIP}" download>⬇️ ${ZIP}</a>
  <a class="bm" href="${esc(href)}" title="${NAME}" onclick="event.preventDefault(); document.getElementById('dragtip').hidden = false;">🧹 ${NAME}</a>
  <p id="dragtip" class="warn" hidden>⬆️ ${order.map((k) => `<span dir="${k === 'ar' ? 'rtl' : 'ltr'}">${L[k].dragTip}</span>`).join('<br>')}</p>
  <p class="muted">${order.map((k) => `<span dir="${k === 'ar' ? 'rtl' : 'ltr'}">${L[k].drag}</span>`).join(' · ')}</p>
</div>
${order.map(section).join('\n')}

<h2>${order.map((k) => `<span dir="auto">${L[k].label}</span>`).join(' · ')}</h2>
${order.map((k) => `<p class="muted" dir="${k === 'ar' ? 'rtl' : 'ltr'}">${L[k].manual}</p>`).join('\n')}
<textarea readonly onclick="this.select()">${esc(href)}</textarea>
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
  // activeTab: access to the claude.ai tab only when you click the button. No other site, no background reading.
  permissions: ['activeTab', 'scripting'],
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
