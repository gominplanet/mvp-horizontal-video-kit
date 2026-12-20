---
name: talking-head
description: Edit one talking-to-camera product review in 16:9 - cut the real mistakes in real pauses, add the disclosure opener, small numbered title cards checked against the listing, the light colour grade and even sound, then render and check it. Use for "edit this review", "cut this video", or a fix to a finished one.
---

# Edit a review

Read `docs/kit-rules.md` and CLAUDE.md first. All the plan's fields are in `docs/plan-format.md`.

1. **Transcribe** (once per clip): `node scripts/th-transcribe.mjs <clip> --names "Brand, odd words"`. Read the whole
   `transcript.txt` before you cut anything.
2. **Check the product.** Open the listing for the ASIN, or the brand's own product page, and write down the facts you will
   show, each with where it came from. Amazon often refuses automated reading: don't try to get around it, use the
   brand's page, or ask the creator to paste the "About this item" lines. A fact you can't confirm doesn't go on screen,
   or you say clearly that it rests only on what the presenter said.
3. **Start the plan:** `node scripts/edit-setup.mjs "Product name - B0XXXXXXXX" <clip> [<clip> ...]`
4. **Choose the cuts.** Go through the transcript and take out only: stammers, sentences left unfinished and said again,
   self-corrections, bloopers, and long dead air. Lines with `??`, and words marked like `oatmeal~0.9s`, may hide something
   whisper left out: look with `node scripts/quiet.mjs <clip> <from> <to>`. Give every cut a `why`. Leave in: real content,
   short pauses, a lone "So" or "Yeah", jokes, the presenter's way of talking. **When in doubt, don't cut.**
5. **Write the cards:** three to five per video, two to five words each, at the moment the presenter talks about it.
6. **Check the plan:** `node scripts/th-build.mjs <edit>`. Read "HOW IT READS" from start to end, as a viewer would hear it.
   - `KEPT`: there was no clean pause, so the stumble stays. Usually right. If it has to go, find the quietest point with
     `quiet.mjs` and write it with a `!` ("12.34!"), then listen to that cut.
   - `LOUD`: a cut you picked by hand sits on sound. Find a better point or leave the stumble in.
7. **Render and check a draft:** `node scripts/th-render.mjs <edit> --draft`, then `/check-render`.
8. **The final:** `node scripts/th-render.mjs <edit>`, then `node scripts/check-render.mjs <edit>`. Use the background: it
   takes about as long as the video plays.
9. **Thumbnails:** `/thumbnails`.
10. Tell the creator: where the file is, its length, what was cut and why (short), the cards and where each fact came from,
    and any cut the check asks to listen to.

**B-roll** only when the creator asks for it and gives the files: `/add-broll`, after the cut is right.

**A correction** ("the cut at 0:18 clips my voice"): find the cut in `edits/<edit>/build/report.txt`, fix that one thing,
render, check. If it should count for every video, add it to "My own rules" in CLAUDE.md with the reason.
