---
name: check-render
description: Check a finished or draft review - file, loudness, every word at every cut (by listening to the finished video again), titles, B-roll, black or stuck frames. Use after every render and before saying a video is done.
---

# Check a render

1. `node scripts/check-render.mjs <edit>` (add `--draft` for the draft). It listens to the finished video again and compares
   the words around every cut with the plan.
2. **`NO`** must be fixed. Fix the plan, render, check again.
3. **`??`** means look or listen yourself:
   - *listen to it*: compare "planned" and "heard". A word that is missing, or half a word that appeared, is a bad cut: find a
     better point with `node scripts/quiet.mjs`. The same words spelled another way ("wanna", "want to", "30x") are fine.
   - *loud*: the cut sits on sound. If the words are whole it may stay; tell the creator the time so they can listen.
   - *still picture*: fine if the presenter just sits still; wrong if the video froze.
4. **Look at `check-frames.jpg`**: the titles are readable and small, nothing covers a face or the product, the picture is
   clean right before and after every cut. With B-roll, look at `check-broll.jpg` too: every shot shows what is being said.
5. Read every card once more against its source. A wrong number on screen is worse than no card.
6. Tell the creator plainly what passed, what to listen to (with times), and that a person should watch it once before it
   goes online. Never say you watched or heard it yourself.
