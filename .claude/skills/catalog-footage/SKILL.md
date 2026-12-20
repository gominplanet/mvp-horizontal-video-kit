---
name: catalog-footage
description: Look through the raw clips and write down what each one is - which product, how long, what is said, how many takes. Use when new footage arrives, before matching clips to products, or when the creator asks what is in the footage folder.
---

# Catalog the footage

1. Transcribe what's new: `node scripts/th-transcribe.mjs --all` (add `--names "Brand, odd word"` to help the spelling). It
   runs on this computer, a fifth to a third of the clip's length on a recent Mac. Use the background for long ones.
2. For each clip, read `footage/.index/<clip>/transcript.txt` and look at one sheet:
   `node scripts/contact-sheet.mjs <clip>`.
3. Write `footage/catalog.md`: one line per clip with the file name, length, product, take number, and anything odd
   (someone walks in, out of focus, the mic cuts out, the product's box shows a name that isn't on the list).
4. Tell the creator in a few lines what you found, and ask only about what you can't tell.

The originals are never changed, renamed or moved.

**A transcript from ElevenLabs instead:** only if the creator asks and their ElevenLabs connector is on. It costs credits and
uploads the sound (not the picture), so say so first. Save its `words.json`, then
`node scripts/th-transcribe.mjs <clip> --words <file>` (add `--from <seconds>` if the clip starts later in a joined file).
