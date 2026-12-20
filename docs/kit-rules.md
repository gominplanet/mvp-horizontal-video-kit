# The kit's rules

Claude: read this before the first edit of a session. The creator's own rules in CLAUDE.md win over these. Updates replace
this file, so the creator's corrections go in CLAUDE.md, never here.

## What this kit makes

Clean product reviews to camera, 16:9, for Amazon and YouTube: the mistakes cut out, a disclosure opener, three to five small
title cards, a light colour grade, even sound, and three thumbnails. B-roll is an optional extra. No captions and no music in
this version: if the creator asks, say so plainly.

## How we work

- Use plain, short language with the creator. They film; you edit.
- The ASIN list comes first, the footage second. Match by what is seen and said.
- Do the first video of a batch completely and show it. Then do the rest.
- A correction that counts for every video goes into "My own rules" in CLAUDE.md, with the reason.
- **Never publish, upload, post, send or spend credits without a clear yes** for that one thing.
- Never change, rename, move or delete the original footage.
- Say what you did not check. Never say you watched or heard a video: you looked at frames and measurements.

## Cuts

- Cut only: stammers, sentences left unfinished and said again, self-corrections, bloopers, long dead air.
- Keep: real content, short pauses, a lone "So" or "Yeah", jokes, small slips that sound human, their way of talking. A review
  should sound like a person, not like an advert. **When in doubt, don't cut.**
- Every cut sits in a real pause. The kit moves your cut points there. A word is never clipped.
- `KEPT` in the report means there was no pause: the stumble stays. Force it only with a point you found with `quiet.mjs`.
- Read the whole "HOW IT READS" text after the cuts. Each sentence must still make sense, and nothing may be said that the
  presenter did not mean. Never join two halves into a claim they did not make.
- Plain jump cuts. No zooms, no transitions, no effects, no fade at the end.
- The transcript is made on this computer and can miss a repeated word, most often a short "uh", "like" or "and". Words marked
  like `word~0.9s` and lines with `??` show where. Look there before you cut near them.

## The opener

- The words in `settings.json`, on screen for the first six seconds, over the presenter, who keeps talking.
- It is the creator's disclosure. Never soften it, shorten it or drop it on your own. They can reword it or turn it off.
- It must be true for that video: "PRODUCT PROVIDED" is wrong for something they bought. Ask if you don't know.

## Title cards

- Three to five per video. Two to five words. One fact each, at the moment it is talked about, about 3.5 to 4 seconds.
- **Every fact is checked against the product's listing or the brand's own page**, and written in the plan's `facts` with its
  source. Listing and presenter disagree: show neither, and tell the creator.
- No card for an opinion, a price (it changes), or a health promise.
- Small, bottom left, in the left half of the picture, never over the presenter's face or the product. If it covers
  something in this shot, shorten it or move the moment.

## Colour and sound

- One light grade for every video: a bit brighter, a bit warmer, a bit clearer. Skin stays natural. HDR clips are turned into
  normal colour first.
- -16 LUFS, peaks under -1 dB, low rumble cut, gentle levelling. No music, no effects.

## B-roll (only when asked, only their own files)

- Only when the creator asks for it **and** gives the files. Never offer stock clips, the brand's videos or AI footage.
- Asked but no files: make the clean review and say that B-roll needs their files. Files but not asked: ask whether they are
  B-roll to use. Neither: don't bring it up.
- **A shot goes in only where the presenter talks about what it shows.** They talk about the case, we see the case. No match:
  it stays out, and you say so.
- Show the list of matches (words, shot, time) before the final render.
- Full screen, same grade, the presenter keeps talking, the shot's own sound off. Title cards stay on top.
- The face carries the opening, the opinion, the jokes and the ending. Every shot is used once per video.

## Thumbnails

- Three per video: three moments, three titles, three badges.
- One whole real frame, kept as filmed, bright and sharp, with a pleasant or surprised face and the product visible.
- No cut-outs, new backgrounds, brush strokes, play buttons or glow. **Never change a face or a body.**
- Title: two to five words, slanted, white and yellow with a thick black outline. Nothing on the face or the product, nothing in
  the bottom right corner.
- It promises only what the review delivers. Facts on badges follow the rule for title cards.

## Files

| What | Where |
|---|---|
| The creator's clips | `footage/` (B-roll in `footage/broll/`) |
| What the kit found out about each clip | `footage/.index/<clip>/` |
| One edit | `edits/<edit>/plan.json`, and `thumbs.json` for thumbnails |
| Reports, drafts and check pictures | `edits/<edit>/build/` |
| Finished videos | `renders/<Product - ASIN>.mp4` |
| Finished thumbnails | `renders/Thumbnails/<Product - ASIN> - 1.jpg` |

These folders are in the project folder: the kit's own folder, or the one named in `settings.json`.

## The scripts

| Command | What it does |
|---|---|
| `node scripts/setup-check.mjs` | checks the install with a short test video |
| `node scripts/th-transcribe.mjs <clip>` or `--all` | words and their times, on this computer |
| `node scripts/contact-sheet.mjs <clip>` | one picture with frames of the whole clip |
| `node scripts/edit-setup.mjs "Name - ASIN" <clip>` | starts an edit |
| `node scripts/quiet.mjs <clip> <from> <to>` | the quiet spots between two times |
| `node scripts/th-build.mjs <edit>` | checks the plan: cuts, cards, B-roll, how it reads. No video yet |
| `node scripts/th-render.mjs <edit> [--draft]` | makes the video |
| `node scripts/check-render.mjs <edit> [--draft]` | checks the video |
| `node scripts/broll-sheet.mjs` | shows what is in each B-roll file |
| `node scripts/thumb-frames.mjs <edit>` | good moments for thumbnails |
| `node scripts/thumbs.mjs <edit>` | draws the thumbnails |
| `node scripts/looks.mjs` | the opener and the four card styles in one picture |
| `node scripts/update-kit.mjs` | looks for a new version |

Long renders: run them in the background, and not more than one at a time.
