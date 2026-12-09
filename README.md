<div align="center">

# 🧹 claude-uploads-cleaner

**Do you know how many files you've uploaded to Claude?**
`codecleaner` finds out which ones are still useful — and deletes only the ones nobody needs anymore.

English · [Français](README.fr.md)

</div>

---

Every PDF, screenshot, résumé or photo you drop into a Claude conversation stays in your account, under **Settings → Privacy → Uploaded files**. After a few months that can be hundreds or thousands of files. claude.ai gives you one delete button per file, a confirmation for each, and no "select all".

**codecleaner** is a skill for Claude that does the cleanup for you, the careful way:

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

## What you need

- **Claude Code** — in the [Claude desktop app](https://claude.ai/download) (*Code* tab) or in a terminal.
- **A browser Claude can use, signed in to claude.ai**:
  - the **built-in browser** of the Claude desktop app (nothing to install), or
  - **Claude in Chrome**, Anthropic's Chrome extension (Chrome Web Store).

You sign in yourself. codecleaner never types passwords.

## Install

**Option 1 — as a plugin (easiest).** In Claude Code, type:

```
/plugin marketplace add 0lympedegouges/Claude-uploads-cleaner
/plugin install codecleaner@codecleaner
```

**Option 2 — by hand.** Download this repository (green **Code** button → **Download ZIP**), unzip it, and copy the folder `skills/codecleaner` into:

- Windows: `C:\Users\<you>\.claude\skills\codecleaner`
- macOS / Linux: `~/.claude/skills/codecleaner`

Restart Claude.

## Use

Just say it to Claude:

> **codecleaner** — or "clean my uploaded files", "analyse my Claude uploads"

The first time, it asks you three simple questions (projects to protect, protected words, minimum age). Then it runs the analysis, opens the report, and waits for you.

You can redirect it at any time, in plain words:

- "keep all the PDFs"
- "delete the extra copies of presentation.mp4"
- "never touch the *Thesis* project"
- "stop"

## Your data stays yours

- Everything codecleaner writes (settings, answers, reports) stays on **your computer**, in a `.codecleaner` folder in your home folder. Nothing is sent anywhere.
- It uses claude.ai **the way you would**, through the normal page. No hidden API, no password.
- **Be aware:** deleting an uploaded file does **not** erase text Claude already extracted from it inside a conversation. To remove that too, delete the conversation itself.
- **Asking** a chat adds one message to that chat and uses a little of your Claude quota. codecleaner always tells you how many chats it will ask, and asks for your OK first.

## Status: beta

codecleaner works on real accounts (tested in December 2026: full read of 7 projects, 44 files deleted with zero errors), but it drives claude.ai's web page, which can change at any time. Start with **Analyse**, read the lists, and report anything odd in [Issues](https://github.com/0lympedegouges/Claude-uploads-cleaner/issues).

## Limits

- claude.ai doesn't say which conversation an upload belongs to, so codecleaner reads every project and conversation to find where each file appears. When it can't tell, the file is kept.
- **Files found nowhere** (their conversation was deleted, so you can't even open them any more) are deleted by default — but only if codecleaner read *every* project and conversation to the end and the file truly appears nowhere. You can choose "in doubt" or "keep" instead.
- Some places show images as thumbnails without a name, which can't be matched to the uploads list. So an *image* found nowhere stays **in doubt** when such thumbnails exist on the same side (normal chats vs projects). Other files (PDF, Word, …) are not affected.
- Reading is free (nothing is sent). **Asking** a project or chat adds one message and uses some quota — only places that contain files are asked, and answers are remembered.
- Reading conversations (not projects) has been written for the current claude.ai layout but not yet tested on an account with many conversations — feedback welcome.
- The first analysis of a big account takes a while (it runs on its own in the background). Later runs reuse saved answers.

## Contributing

claude.ai changes from time to time. When codecleaner's repair mode finds a fix, it can prepare an issue or pull request for this repository, **with personal details removed and shown to you before anything is sent**. Bug reports and ideas are welcome in [Issues](https://github.com/0lympedegouges/Claude-uploads-cleaner/issues).

The README screenshots are made from fake data: `docs/demo/make-demo.ps1` (Windows, uses Microsoft Edge).

## License

[MIT](LICENSE)

*Independent project, not affiliated with or endorsed by Anthropic. "Claude" is a trademark of Anthropic.*
