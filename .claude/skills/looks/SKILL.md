---
name: looks
description: Show and change the look of the videos - the four title card styles (A, B, C, D), the wording of the disclosure opener, or turning the opener off. Use when the creator asks for another title style, other opener words, or "what can it look like".
---

# Looks

1. **Card styles.** The kit's look is D (dark card, orange number). A, B and C are the other three. Draw all four with the
   creator's own words: `node scripts/looks.mjs [<clip> <time>] ["Card text"]`, and show them the picture.
   For one video: `"cardStyle": "B"` in its plan.
2. **The opener.** `"opener"` in `settings.json` counts for every video; `"opener"` in one plan counts for that video:
   `{"headline": "GIFTED BY THE BRAND", "line": "my honest review - #ad"}`, or `false` for none. Keep it short. It has to be
   true, and easy to read for the six seconds it is there. The kit can't tell anyone what the law asks for: the creator
   checks the rules of their country and of each platform.
3. A change they want on every video goes in `settings.json` (opener) or in "My own rules" in CLAUDE.md (card style).
   Try any change on one video and show it before using it on a batch.
