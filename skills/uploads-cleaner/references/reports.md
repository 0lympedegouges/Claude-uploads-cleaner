# Reports

Every Analyse and every Clean produces two files in `~/.uploads-cleaner/reports/`:

- `<YYYY-MM-DD-HHmm>-analysis.html` / `-result.html` — built from `templates/report.html`;
- the same name with `.csv` — semicolon separated, UTF-8 with BOM so Excel opens accents correctly.

## HTML

Copy `templates/report.html` and replace the single line `const DATA = null; // UPLOADS_CLEANER_DATA` with `const DATA = { … };` holding:

```json
{
  "lang": "fr",
  "kind": "analysis",
  "generatedAt": "2026-12-09T15:30:00Z",
  "settings": { "minAgeDays": 30, "protectedProjects": 1, "protectedKeywords": 1 },
  "files": [
    {
      "key": "logo-v1.png | 120 KB | 2026-03-02 | Conversation",
      "name": "logo-v1.png",
      "size": "120 KB",
      "date": "2026-03-02",
      "surface": "Conversation",
      "status": "delete",
      "reason": "useless",
      "owners": ["Logo ideas"],
      "duplicateOf": 2
    }
  ]
}
```

- `status` — analysis: `delete`, `doubt`, `keep`. Result: `deleted`, `failed`, `keep`.
- `reason` — one of `useless`, `useful`, `doubt_answer`, `cannot_tell`, `no_answer`, `nobody_vouched`, `protected_keyword`, `protected_project`, `too_recent`, `unknown_age`, `unnamed`, `extra_copy`, `newest_copy`, `orphan`, `orphan_image`, `count_mismatch`, `several_owners`, `user_choice`. The template turns them into plain sentences in English and French.
- `owners` — chat/project titles that received the file (may be empty).
- `duplicateOf` — number of copies with the same name and size (omit or 1 if unique).

The report works offline, loads nothing from the internet, and never leaves the computer.

### "Copy my choices"
In an analysis report the user can tick/untick files and press **Copy my choices**. It copies text like:

```
uploads-cleaner choices
DELETE: <key>
KEEP: <key>
```

When the user pastes that in chat, apply exactly those moves (reason `user_choice`), then show the new counts.

## CSV columns

`status;reason;name;size;date;surface;owners;copies`
