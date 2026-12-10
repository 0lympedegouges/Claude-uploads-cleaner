# Repair mode — when claude.ai changes

`__cc.check()` runs at the start of every run and before every cleaning. If it fails, or the deletion job stops with `STRUCTURE_CHANGED`, `BUTTON_CHANGED` or `CONFIRM_NOT_FOUND`, the page no longer looks the way the script expects. Clicking anyway could delete the wrong thing, so:

## 1. Stop and explain
Tell the user, in plain words: "claude.ai changed how this page is built. I've stopped so nothing wrong gets deleted. I can study the new page and propose a fix." Nothing was deleted by the failed step.

## 2. Study the new page (read only)
- Read the page structure (accessibility tree) around the uploaded-files list.
- Note what changed compared with what `scripts/uploads-page.js` expects:
  - the panel: a dialog containing a table;
  - file rows: `<tr>` with cells and a button whose `aria-label` = delete verb + file name;
  - columns: name + size / date / surface / location;
  - "load more": a button after the table;
  - confirmation: a dialog containing the file name with a button whose text = the delete verb.
- Do not click any delete button. Opening a confirmation and pressing Cancel is allowed only if needed to understand it.

## 3. Propose a fix
- Copy the current script to `~/.uploads-cleaner/page-override.js` and change only what is needed. Keep every safety check (structure check, exact verb match, confirmation detection, row-count verification, stop after 3 failures).
- Show the user a short, plain summary of what changed ("the delete buttons are now icons labelled 'Remove …'").

## 4. Test in Analyse mode
Inject the override and run `check()`, `loadAll()`, `summary()` and a few `list()` slices. The numbers must look right (same total as the page shows, dates and names readable). Nothing is deleted during the test.

## 5. Ask before using it
"The fix works in analysis mode. Use it for cleaning?" Only a clear yes counts. From then on, `page-override.js` is used instead of the bundled script, until a newer skill version ships a fix.

## 6. Offer to share the fix
Ask: "Do you want to send this fix to the uploads-cleaner project on GitHub so it works for everyone?" If yes:
- Prepare an issue or pull request for `https://github.com/0lympedegouges/Claude-uploads-cleaner` with the diff and a description of the change.
- **Remove every personal detail first** (file names, project names, chat titles, email). Show the user the exact text before sending; send only after their yes.
- If the user has the `gh` command signed in, it can open the issue/PR; otherwise give them a prefilled link or the text to paste.
