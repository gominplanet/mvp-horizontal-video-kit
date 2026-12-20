---
name: add-broll
description: Put the creator's own B-roll (close-ups, hands, the product in use) over a finished review cut, each shot exactly where the presenter talks about what it shows. Use only when the creator asks for B-roll AND has supplied the files. Never finds stock clips and never makes footage.
---

# Add B-roll

**The rule:** listen to what the video is talking about, and put a shot in only where it shows that very thing. They talk
about the phone's case, the shot shows the case. It has to be logical.

| Asked for? | Files there? | Do this |
|---|---|---|
| yes | yes | the steps below |
| yes | no | make the clean review and say that B-roll needs their files. Never use stock clips, the brand's videos or AI footage |
| no | yes | ask whether the extra files are B-roll to use |
| no | no | a clean review. Don't bring it up |

1. The files go in `footage/broll/`. The review itself must be cut first (`/talking-head`): B-roll goes on the finished cut.
2. **Look at every file:** `node scripts/broll-sheet.mjs`. Write `footage/broll/shots.md`: for every usable part, the file,
   the times, and exactly what it shows ("CASE.MP4 2.0-6.5: black phone case, close, turned in the hand"). Note the
   parts that are blurred, shaky, or where someone puts the product down.
3. **List what is being said,** moment by moment, from "HOW IT READS" in `edits/<edit>/build/report.txt`.
4. **Match them.** A shot goes in only if it shows the thing being said at that moment, for the whole time it is on screen.
   Start it as the subject comes up, end it when the subject changes. Usually 2 to 5 seconds.
   - The face carries the opening, the opinion, the jokes and the ending. B-roll carries features and details.
   - Each piece of footage is used once per video.
   - A cut close by: the kit moves the shot's edge onto it, so the shot hides the jump. The match with the words comes first.
   - Not over the disclosure opener.
   - **Nothing matches: leave the shot out and tell the creator.** An unused shot is better than a wrong one.
5. Write them in the plan. `at` is the time in the review clip (from the transcript), so they move along when a cut changes:

   ```json
   "broll": [{"file": "broll/CASE.MP4", "in": 2.0, "at": 41.5, "for": 4.0, "shows": "the case, close up", "words": "it comes with this case"}]
   ```
   The presenter keeps talking over it. The shot's own sound is off; `"sound": 0.2` adds it softly, only if they ask.
6. `node scripts/th-build.mjs <edit>` prints what is said during each shot. **Show the creator the list** before the final
   render: the words, the shot, the time, and the shots you left out with the reason.
7. Render a draft and run the check. Look at `check-broll.jpg`: the first, middle and last frame of every shot next to the
   words. Each one must show what is said the whole time. If not, move it, shorten it or drop it.
