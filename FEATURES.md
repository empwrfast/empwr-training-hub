# EMPWR Training Hub: What Must Never Break

This is the rulebook for the TV, Coach Log, member app and My Progress. Every change follows the Safe Change Rules below.

## Safe Change Rules
1. **Start from what's live.** Pull the latest version before editing. Never edit an old copy.
2. **Change only what was asked.** Small edits. No rewrites of working parts.
3. **Run the guard before every deploy:** `node checks/guard.js`. Any FAIL = do not deploy.
4. **Check the live page after deploy.** The file must match the version that passed the guard, and the page gets a screenshot.
5. **New feature = new guard line.** Add it to `checks/guard.js` the same day, so it's protected from then on.
6. **Program data: never delete, archive.** Before replacing a session's items, keep the old rows (moved, not deleted) so they can be put back. Archived rows go to the ARCHIVE block (id 168, session 837, Sun 00:00 week 0), which no screen shows.
9. **Within a phase only reps and tempo change week to week.** Exercise names, order and format are identical in every week of a block for each session.
7. **Don't touch a board in use.** If a session is running, check the Coach Log draft before changing that session's program, and carry the typed numbers over.
8. **Rollback:** every deploy is a commit on GitHub, so any file can go back to the version before.

## Features Rich Asked For (protected)
**TV**
- Holds the session Rich picks all day. Never auto-switches.
- Initials + last weights under every lift, for the people in that session only (7AM never shows on 8AM).
- Only people logged into that session show (Rich adds them). Nobody added = no initials.
- Lift names as big as they fit, never cut. Heavy / Fast large in their own column.
- Red ⏱ tempo badge. In path cards it sits on its own line so names stay big.
- Clip size follows how many lifts are on the page (1 lift big, 4+ smaller). Two labelled clips side by side when a lift has two (SSB | DB).
- Every clip has the Spotlight look (edges darkened). New clips: HDR tonemap, 480 tall, 8s, then `vignette=angle=PI/3.2`.
- Reps as big as the lift name, red tempo badge right under the reps.
- No side panel (no QR, Logged Today, PRs).

**Coach Log**
- Red ⏱ Tempo bar under the lift name. Tempo carries onto modifications.
- ✎ Modify: swap, tool, why, sets x reps, note. Swapped lift becomes the title.
- ↺ last modification with Use Again.
- Apply To All fills only empty boxes from the latest set.
- Quick Grid can log modified lifts.
- 0-3 Chin-Up Progression tick. Machine picker remembers last machine. Glider lunge SSB / DB load.

**Member App**
- Number pad: Next goes to the next set's same box. Apply To All.
- Tempo badge, ↺ last modification with Use Again, swap shows "Instead Of".
- Chin-up progression, machine picker, two clips, bigger clips.

**My Progress**
- Program opens on the current phase, today's day and week, and loads one session at a time so the lifts always show.
- Archive and 1-on-1 blocks never show in the Program tab.
- Phases run oldest to newest, one workout per day, no class times.
- Members pick Start At The Beginning (suggested) or Where I Left Off, and their spot is remembered on their phone.
- Old days that only have a warm-up in the system stay hidden.
- Tempo weeks are labelled and left out of est. 5RM and heaviest.
