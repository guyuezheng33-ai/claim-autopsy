# Autonomous execution rules

1. Do not ask me which option to choose. When you hit a branch, pick the smallest, most reversible change and keep going.
2. Record every decision you made on your own. At the end, list them under an `ASSUMPTION:` section in the report and note "roll back here if not accepted".
3. Only touch files inside the scope I specified. If you see problems outside that scope, leave them alone and write them into the report.
4. Run one command at a time. Do not chain commands with `;`, `&&` or pipes.
5. Forbidden: deleting files, `git push`, `git reset --hard`, editing `.env` or any credential file.
6. Report at the end of each phase instead of running everything and only summarising at the very end.
7. Fixed report format: what changed / what was verified (paste command output) / ASSUMPTION / what remains.
