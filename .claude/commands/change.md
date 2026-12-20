---
description: Make one targeted change to Training Log while reading as little code as possible
argument-hint: what you want changed
---
Requested change: $ARGUMENTS

Work cheaply:
1. Use the "Where to edit what" table in CLAUDE.md to pick the file(s). Grep for the named function or class and read only that region, not whole files, and never the whole project.
2. If the request is unclear, ask ONE short question before editing.
3. Make the smallest edit that does it. Follow the conventions and design rules in CLAUDE.md, and keep the data backward compatible.
4. If you added a file, add it to `FILES` in `sw.js` and bump `CACHE`. If you changed which file owns something, update the table in CLAUDE.md.
5. Run `node --check` on each edited JS file. Skip browser testing unless asked.
6. Reply in 2–3 lines: what changed and in which files. Then remind me to push (`git add . && git commit -m "..." && git push`).
