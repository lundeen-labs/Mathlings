# Chibi repaint: handoff prompt for a local Claude Code session

Paste everything between the two lines into a new Claude Code session started in `E:\source\repos\Apps\Mathlings` on
Tyler's PC. The session needs the local GPU, so it must run on the PC, not in the cloud. The runbook it follows is
`docs/product/chibi-repaint.md`.

**Before pasting:** the kit must be on `origin/claude/cool-mayer-anbxg7` (committed and pushed). The prompt's first step
checks for it and stops if it is missing.

---

You are on Tyler's Windows PC, in `E:\source\repos\Apps\Mathlings`. Your job is to repaint all of Mathlings' art chibi
with the local ComfyUI, choose the best candidates, pack them into the app, test, and commit and push to the branch
`claude/cool-mayer-anbxg7`. Read `CLAUDE.md` and `docs/product/chibi-repaint.md` first and follow both. Keep it local:
no cloud image services. No emojis anywhere. Okabe-Ito colours only, never red/green for meaning.

**How to run commands here.** Your shell tool is Git Bash, and nothing carries over between calls: no variables, no
`cd`. So write every command in full, with forward slashes, from the repo root:

- Python for every sprite script: `"E:/ComfyUI/.venv/Scripts/python.exe" scripts/sprites/<script>.py ...`
- The queue wrapper: `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/sprites/repaint_chibi.ps1 <switches>`
  (or `bash scripts/sprites/repaint_chibi.sh status|check|choose ...|reroll ...`, which passes its arguments to
  `repaint.py`).
- Never `$py = ...` or `& $py ...`: that is PowerShell, and it does not survive into the next call.

Raw repaint folder: `E:/tmp/sprites-chibi` (the kit sets `SPRITE_RAW` itself). Never write to or delete
`E:/tmp/sprites-raw`.

1. **Branch.** `git fetch origin`, `git switch claude/cool-mayer-anbxg7`, `git pull --ff-only`. Then check that
   `scripts/sprites/repaint_chibi.ps1` and `scripts/sprites/repaint.py` exist; if not, the kit was never pushed: stop
   and tell Tyler. If the working tree has changes you did not make, stop and ask Tyler. Run `npm ci` if
   `package-lock.json` changed.

2. **Ready check.** Make sure ComfyUI is running on `http://127.0.0.1:8188` (if not, start it the way Tyler usually does,
   or ask him). Make sure no other GPU job runs (narration render, the old `queue_natives.sh`). Then run
   `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/sprites/repaint_chibi.ps1 -Check`. Fix what it names
   before going on.

3. **Plan.** Run `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/sprites/repaint_chibi.ps1 -DryRun`. Read a
   sample of `E:/tmp/sprites-chibi/prompts.txt`: no place or land names, no lettering, no books, no quoted speech.
   Report the job counts per stage.

4. **Maps and bases: start the queue in its own window.** Your background tasks are stopped after a time limit, far
   shorter than this queue, and stopping them on Windows leaves the Python queue running unseen. So never run the queue
   as your own background task. Start it detached:

   ```bash
   powershell -NoProfile -Command "Start-Process powershell -ArgumentList '-NoProfile','-ExecutionPolicy','Bypass','-File','scripts\sprites\repaint_chibi.ps1' -WorkingDirectory 'E:\source\repos\Apps\Mathlings'"
   ```

   Then only watch it: `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/sprites/repaint_chibi.ps1 -Status`
   and `tail -n 20 E:/tmp/sprites-chibi/repaint.log`, every few minutes. It draws the maps (60 jobs), then the bases
   (268 jobs), then stops at the choosing step (the log ends with `STOP: choose a base ...`). If it stops on a failure,
   read the log and the failed rows
   (`powershell -NoProfile -Command "Import-Csv E:\tmp\sprites-chibi\manifest.csv | Where-Object status -eq failed"`;
   never open the live `manifest.csv` in Excel), fix the cause, and start it again the same way; it resumes.

   If a start is refused with "another repaint queue is running" and no queue window is open, an earlier queue is
   orphaned. Find it with
   `powershell -NoProfile -Command "Get-CimInstance Win32_Process | Where-Object CommandLine -match 'repaint\.py\s+run' | Select-Object ProcessId,CommandLine"`,
   tell Tyler, and stop it with `powershell -NoProfile -Command "Stop-Process -Id <id>"` only if it is not drawing for
   a queue he started himself.

5. **Choose.** Look at every contact sheet in `E:/tmp/sprites-chibi/sheets/` with your own eyes (open the PNGs).
   - Maps: no frame, no lettering or signs, every place a separate area in its region, open stages, the land's look.
     Write down the chosen stem per land and per Jungle background.
   - Bases: the spec's `chibi_look` (colours, markings, props), whole body, facing the viewer, the right anatomy,
     clean cut-out. Record each with
     `"E:/ComfyUI/.venv/Scripts/python.exe" scripts/sprites/repaint.py choose <animal> <n>`
     (`SPRITE_RAW` defaults to `E:/tmp/sprites-chibi`, so no variable is needed).
   - If no candidate of something is good, re-roll it: `"E:/ComfyUI/.venv/Scripts/python.exe" scripts/sprites/repaint.py reroll bases/<animal>`
     (or a map's stem, such as `chibi_land_reef_1`). That moves the pictures into a `rejected/` folder and the next run
     draws new ones on new seeds. Deleting files would only draw the same pictures again.
   Tell Tyler what you chose and why in one line each.

6. **Frames.** Start the queue again the same detached way (step 4). It draws every frame of every animal with a chosen
   base: the existing sequences plus `routine` and `signature` (about 5,400 jobs; many hours, likely more than a day).
   To make it faster, start it with `768` px frames (the `\$` keeps Git Bash from eating PowerShell's `$env`):
   `powershell -NoProfile -Command "\$env:SPRITE_SIDE='768'; Start-Process powershell -ArgumentList '-NoProfile','-ExecutionPolicy','Bypass','-File','scripts\sprites\repaint_chibi.ps1' -WorkingDirectory 'E:\source\repos\Apps\Mathlings'"`.
   Check each animal's sheet
   (`"E:/ComfyUI/.venv/Scripts/python.exe" scripts/sprites/contact_sheet.py frames <animal>`); re-roll frames that
   change the animal's look, add lettering or lose a prop (`repaint.py reroll <animal>_<sequence>_<NN>`), then start the
   queue again.

7. **Pack, a few at a time.** Follow "How to pack" in the runbook: a review copy with `--out` first (previews with
   `--dest E:/tmp/sprites-chibi/_previews`), then into the app. Every `pack.py` call is
   `"E:/ComfyUI/.venv/Scripts/python.exe" scripts/sprites/pack.py ...` with `SPRITE_RAW=E:/tmp/sprites-chibi` in front.
   - Animals: `pack.py animal <id> --chibi` and `pack.py mouths <id> --chibi`; add new natives to `DRAWN_NATIVES` in
     `game/characters/types.ts`.
   - Lands: set `painting` in `world/land-maps.json`, measure the stages again on a `contact_sheet.py grid` image,
     then `pack.py land <land>`.
   - Jungle backgrounds: `pack.py world <scene> chibi_background_<scene>_<n>` and `pack.py masks <scene>`.
   - The Jungle journey map is last and optional (extend.py plus `worldmap/journey.ts` and `STILL` in `pack.py`).

8. **Previews and spec.** `"E:/ComfyUI/.venv/Scripts/python.exe" scripts/sprites/preview.py animals` and
   `... preview.py lands`, then `npm run docs:chibi`. Look at a few previews.

9. **Test.** `npm run sprites:test`, `npm test`, `npm run check:fit`, `npm run verify`. All must pass. Then open the app
   (`npm run dev`) and look at the World map, every repainted land page (sideways and upright) and a play screen in each
   land. Re-baseline the e2e screenshots with `npm run e2e:update` only after looking at the new ones.

10. **Commit and push.** Small commits, so one bad land can be reverted alone: one per land map, one per few animals,
    one for previews and the spec. Conventional messages, e.g. `art(chibi): repaint Coral Reef map`. Do not commit
    anything under `E:/tmp`, `.env` files or ComfyUI output. End each commit message with the attribution lines your
    session's instructions give. Push to `origin claude/cool-mayer-anbxg7`. Never force-push.

11. **Report.** What was repainted, what was chosen, what was re-rolled, measured render times (from `-Status`), test
    results, and what is left: the app does not play `routine` and `signature` yet, and any land or animal you skipped.

---
