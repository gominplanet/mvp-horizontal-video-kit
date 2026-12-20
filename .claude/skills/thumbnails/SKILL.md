---
name: thumbnails
description: Make three YouTube thumbnails for a review - one real frame each, kept as filmed, bright and sharp, a pleasant or surprised face, a short slanted white and yellow title, and a small badge. Use after every finished review, or when the creator asks for thumbnails or a change to one.
---

# Thumbnails

Three per video, each with a different moment, title and badge.

**The look:** one whole real frame from the review. No cut-outs, no new background, no brush strokes, no play button, no
glow. Never change a face: no reshaping, no smoothing, no swapping.

1. **Find frames:** `node scripts/thumb-frames.mjs <edit>` and look at the sheet. Pick three different moments: a pleasant,
   laughing or surprised face, eyes open, the product visible and not blurred, with empty space for a title. Avoid a
   half-closed eye, a mouth caught mid-word, a hand over the face.
2. **Pick the exact instant:** `node scripts/thumb-frames.mjs "<clip>" <time>` shows every frame around it.
3. **Write `edits/<edit>/thumbs.json`** (positions on a 1920x1080 picture):

   ```json
   {"thumbs": [
     {"at": 12.0, "items": [
       {"kind": "title", "x": 56, "y": 80, "w": 720, "lines": [{"t": "NOT YOUR AVERAGE"}, {"t": "OLIVE OIL!", "w": 600, "c": "yellow"}]},
       {"kind": "burst", "x": 1680, "y": 840, "r": 220, "lines": [{"t": "30X", "w": 170}, {"t": "HYDROXYTYROSOL", "w": 330}]}]},
     {"at": 10.25, "items": [
       {"kind": "title", "x": 1240, "y": 90, "w": 620, "lines": [{"t": "DRINKING", "w": 540}, {"t": "OLIVE OIL?!", "c": "yellow"}]},
       {"kind": "circle", "at": 72.0, "x": 1660, "y": 720, "r": 190, "cx": 900, "cy": 600, "cr": 330},
       {"kind": "label", "x": 1660, "y": 930, "w": 360, "lines": [{"t": "ORGANIC EVOO"}]}]}]}
   ```
   - `title`: x, y is its top left corner, `w` its width. Two or three short lines, two to five words. The line that matters
     most is yellow. `"turn": 4` tilts it the other way.
   - `burst` (yellow star), `seal` (gold), `label` (white): one fact each, confirmed on the listing.
   - `circle`: a close-up from another moment of the same review; `cx, cy, cr` is the circle in that frame.
   - Several clips: add `"clip": "name.mp4"`. A frame too dark or too bright: `"finish": {"ev": 0.5}` (0.1 to 0.8).
   - `zoom` up to 1.25 with `ox, oy` (the top left corner of the view) if the frame has too much empty room.
4. **Draw them:** `node scripts/thumbs.mjs <edit>`. Look at the result at full size and at phone size, and fix every `??`:
   nothing on the face, the product or the hands, nothing cut off at the edge, nothing in the bottom right corner (YouTube
   puts the video's length there), readable when small.
5. Files: `renders/Thumbnails/<Product - ASIN> - 1.jpg`, `- 2.jpg`, `- 3.jpg`. Show all three and let the creator pick.

A title promises only what the review delivers.
