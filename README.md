<div align="center">

<img src="docs/logo.svg" width="96" height="96" alt="Claude Uploads Cleaner logo">

# Claude Uploads Cleaner

**Do you know how many files you've uploaded to Claude?**
Claude Uploads Cleaner finds out which ones are still useful, and deletes only the ones nobody needs anymore.

English · [Français](README.fr.md) · [Español](README.es.md) · [中文](README.zh.md) · [العربية](README.ar.md)

<img src="docs/visuals/demo-en.gif" width="420" alt="Claude Uploads Cleaner demo">

> ⚠️ **Independent, unofficial project.** It is not affiliated with, endorsed by or supported by Anthropic. "Claude" is a trademark of Anthropic, used here only to say which service the tool works with.

</div>

---

Every PDF, screenshot, résumé or photo you drop into a Claude conversation stays in your account, under **Settings → Privacy → Uploaded files**. After a few months that can be hundreds or thousands of files. claude.ai gives you one delete button per file, a confirmation for each, and no "select all".

**Claude Uploads Cleaner** does the cleanup for you, the careful way. It comes as a browser extension, a bookmarklet and a skill for Claude Code:

1. **Analyse** — it lists your uploads, asks each of your projects and chats which files they still need, and shows you the result. *Nothing is deleted.*
2. **Clean** — after you check the lists and say yes, it deletes only the files everyone agreed are useless.

> **The golden rule: when in doubt, keep.** A file is deleted only if the conversation that received it clearly said it no longer needs it — or if you decided so yourself.

<p align="center">
  <img src="docs/images/analysis-en.png" alt="Analysis report: files to delete, files in doubt, files kept" width="860">
  <br><em>The analysis report (demo data). You decide what happens to every file “in doubt”.</em>
</p>

## What it does

| | |
|---|---|
| 🔍 **Analyse, then clean** | Like a disk cleaner: nothing is deleted until you've seen the lists and said yes. |
| 💬 **Asks your chats and projects** | Every project and conversation — including new ones — is asked which of its files it still needs. Chats without files are only read, never asked. |
| ❓ **"In doubt" list** | Unclear answers, technical file names, missing answers… all go to a list you review before anything happens. |
| 🔒 **Protections you choose** | Projects never to touch, protected words in file names (a client, an employer…), and a minimum age (e.g. never touch files from the last 30 days). |
| 👯 **Duplicates** | Identical copies are flagged. The newest copy is always kept; extra copies are deleted only if you agree. |
| ⏯️ **Resume after a crash** | Progress is saved after every step. If the page crashes or your connection drops, it picks up where it stopped. |
| 🧠 **Remembers answers** | A chat that already answered isn't asked again unless you've written in it since. That saves time and quota. |
| ⏱️ **Estimate first** | Before any long work it tells you how many chats it will check, about how long it will take, and that asking a chat uses some of your quota. |
| 🛠️ **Repair mode** | It checks the page structure on every run. If claude.ai changes, it stops, proposes a fix, tests it without deleting anything, and asks you before using it. You can send the fix back here so everyone benefits. |
| 📄 **Reports** | Three lists — deleted / in doubt / untouched — as an HTML page and a CSV file for Excel, with the reason for every file. |

<p align="center">
  <img src="docs/images/result-en.png" alt="Cleaning report" width="860">
  <br><em>The final report: what was deleted, and what was kept and why (demo data).</em>
</p>

## Three ways to use it

| | For whom | What you need |
|---|---|---|
| 🧩 **The extension** (recommended) | everyone, free plan included | Chrome, Edge or Brave on a computer |
| 🔖 **The bookmarklet** | everyone, Firefox included | any desktop browser |
| 🤖 **The skill** | paid plans with Claude Code | Claude Code and a browser Claude can drive |

The extension and the bookmarklet open the same small panel on claude.ai, which walks you through 4 steps: **Read** (free, nothing is sent), **Ask** (optional, uses some quota), **Analyse** (deletes nothing, with a report) and **Clean** (only after you confirm). The panel speaks English, French, Spanish, Chinese and Arabic. With the skill, Claude does everything, answers your questions and adapts if claude.ai changes.

**Using the Claude desktop app?** Run the tool in your web browser: the app and claude.ai share the same account and the same uploaded files, so cleaning in the browser cleans the app too. The desktop app itself cannot run extensions or bookmarklets.

## Installing the extension (tutorial)

The extension is not on the Chrome Web Store: you download it here, from GitHub. It takes two minutes.

1. **Download** [`uploads-cleaner-extension.zip`](https://0lympedegouges.github.io/Claude-uploads-cleaner/uploads-cleaner-extension.zip) (or from the [install page](https://0lympedegouges.github.io/Claude-uploads-cleaner/install.html)).
2. **Unzip it** (right-click → *Extract All…* on Windows, double-click on a Mac). You get a `uploads-cleaner-extension` folder. Keep it somewhere it will stay, such as *Documents*: if you delete it, the extension goes away.
3. **Open the extensions page**: type `chrome://extensions` in the address bar (`edge://extensions` in Edge, `brave://extensions` in Brave).
4. **Turn on "Developer mode"** with the switch at the top right (bottom left in Edge).
5. Click **"Load unpacked"** and pick the `uploads-cleaner-extension` folder.
6. **Pin the icon**: click the puzzle piece 🧩 next to the address bar, then the pin next to *Claude Uploads Cleaner*.
7. Go to **claude.ai**, sign in, and click the <img src="docs/logo.svg" width="16" height="16" alt="" align="absmiddle"> icon. A separate claude.ai window opens with the panel inside: push it to a corner and keep it on screen while it works (see *Why a separate window?* below).

**Good to know.** The extension only works on claude.ai, and only when you click its icon. It then opens claude.ai in a separate window that does the work: push that window to a corner and keep using your browser (just don't minimise it). If you close it or the page reloads, the next click picks the reading up where it stopped. It reads no other site and does not run in the background. Chrome may show a reminder about developer-mode extensions when it starts: that is normal for an extension installed outside the Chrome Web Store, just close it. **To update**, download the new zip, replace the folder's contents, then click ↻ under the extension in `chrome://extensions`. **To remove it**, click *Remove* under the extension.

**Why a separate window?** Claude Uploads Cleaner has no server and never asks for your password: it works inside claude.ai, in your own browser. Browsers put hidden tabs and minimised windows to sleep, which matters in two ways. **Reading** (step 1) opens your projects and conversations one by one, as you would, and a sleeping page stops loading them: keep the window on screen while it reads (small, in a corner or partly covered is fine, minimised is not). That is why the extension opens its own window: you keep browsing in your main window meanwhile. **Cleaning** (step 4) deletes the first file by clicking, as you would, so keep the window visible for a few seconds. When the panel says *Fast mode*, it sends the same request claude.ai sends when you delete a file, so you can minimise the window: the rest goes on, and faster. If you close the window, everything stops; the next click picks up where it was. Doing everything with the window closed would need a server holding your claude.ai login, or relying on claude.ai's internal requests for the reading as well, which Anthropic does not publish and can change at any time: we chose not to. With the bookmarklet, the panel opens in the claude.ai tab you are on: keep that tab in front while it reads.

## The bookmarklet

Open the [install page](https://0lympedegouges.github.io/Claude-uploads-cleaner/install.html), show your bookmarks bar (<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>B</kbd>, or <kbd>⌘</kbd>+<kbd>Shift</kbd>+<kbd>B</kbd> on a Mac) and drag the **🧹 Claude Uploads Cleaner** button onto it. Then click it on claude.ai. Nothing to install, and it works in Firefox too.

## The skill for Claude Code

You need:

- **Claude Code**, in the [Claude desktop app](https://claude.ai/download) (*Code* tab) or in a terminal;
- **a browser Claude can use, signed in to claude.ai**: the **built-in browser** of the Claude desktop app (nothing to install) or **Claude in Chrome**.

You sign in yourself. Uploads Cleaner never types passwords.

**Install as a plugin (easiest).** In Claude Code, type:

```
/plugin marketplace add 0lympedegouges/Claude-uploads-cleaner
/plugin install uploads-cleaner@uploads-cleaner
```

**Install by hand.** Download this repository (green **Code** button → **Download ZIP**), unzip it and copy the `skills/uploads-cleaner` folder to:

- Windows: `C:\Users\<you>\.claude\skills\uploads-cleaner`
- macOS / Linux: `~/.claude/skills/uploads-cleaner`

Restart Claude.

## Using the skill

Just say it to Claude:

> **uploads cleaner** — or "clean my uploaded files", "analyse my Claude uploads"

The first time, it asks you three simple questions (projects to protect, protected words, minimum age). Then it runs the analysis, opens the report, and waits for you.

You can redirect it at any time, in plain words:

- "keep all the PDFs"
- "delete the extra copies of presentation.mp4"
- "never touch the *Thesis* project"
- "stop"

## Your data stays yours

- Everything Uploads Cleaner writes (settings, answers, reports) stays on **your computer**: in a `.uploads-cleaner` folder in your home folder for the skill, in your browser for the extension and the bookmarklet (a button in the panel erases it). Nothing is sent anywhere.
- It uses claude.ai **the way you would**, through the normal page. No hidden API, no password.
- **Be aware:** deleting an uploaded file does **not** erase text Claude already extracted from it inside a conversation. To remove that too, delete the conversation itself.
- **Asking** a chat adds one message to that chat and uses a little of your Claude quota. Uploads Cleaner always tells you how many chats it will ask, and asks for your OK first.

## Status: beta

Uploads Cleaner works on real accounts (tested in December 2026: full read of 7 projects, 44 files deleted with zero errors), but it drives claude.ai's web page, which can change at any time. Start with **Analyse**, read the lists, and report anything odd in [Issues](https://github.com/0lympedegouges/Claude-uploads-cleaner/issues).

## Limits

- **When in doubt, it keeps.** claude.ai doesn't say which conversation a file belongs to, so everything is read; a file it can't place, a thumbnail without a name or an unclear answer means the file is kept or put "in doubt".
- **Files found nowhere** (their conversation was deleted) are deleted by default, only if every project and conversation was read to the end. You can choose "in doubt" or "keep" instead.
- **Reading is free; asking costs a little quota** (one message per place with files, answers remembered). The first analysis of a big account takes a while, later ones are faster.
- **Beta:** the page of claude.ai can change; reading normal conversations is not yet tested on large accounts; reading recognises claude.ai in English and French only (other languages: files stay "in doubt"); desktop only, keep the tab visible while it reads.

## Contributing

claude.ai changes from time to time. When Uploads Cleaner's repair mode finds a fix, it can prepare an issue or pull request for this repository, **with personal details removed and shown to you before anything is sent**. Bug reports and ideas are welcome in [Issues](https://github.com/0lympedegouges/Claude-uploads-cleaner/issues).

The extension and the bookmarklet are built from the same scripts: after changing anything in `skills/uploads-cleaner/scripts/` or `templates/`, run `node tools/build-bookmarklet.mjs` (with `npm i --no-save esbuild` for a smaller result). It updates `docs/install.html`, the `extension/` folder and `docs/uploads-cleaner-extension.zip`.

The README screenshots are made from fake data: `docs/demo/make-demo.ps1` (Windows, uses Microsoft Edge).

## License

[MIT](LICENSE)

*Claude Uploads Cleaner is an independent, unofficial project made by a Claude user. It is not affiliated with, endorsed by or supported by Anthropic. "Claude" and "Anthropic" are trademarks of Anthropic, PBC.*
