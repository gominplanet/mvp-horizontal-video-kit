# MVP Horizontal Video Kit · quick start

Your first finished review, from your own clip. Work in the Claude app's Code tab, inside the kit's folder. You talk
to Claude in plain words. The commands that start with / are shortcuts.

## 1. Tell Claude what you reviewed

> /new-batch: Olive oil - B09SMSW4L4

One line per product: its name and its ASIN (the 10 characters after `/dp/` in the Amazon link). The ASIN goes into the file name, and Claude
uses it to check the facts it puts on screen.

## 2. Add your clip

Copy the clip into the `footage` folder, straight from your camera or phone. 4K, 60 frames per second and HDR are fine. Your original
is never changed. Then say:

> I added the footage.

Claude writes down every word you say, on your own computer, and finds which clip belongs to which product.

## 3. Let Claude edit

> Edit the olive oil review.

Claude reads the whole transcript, picks the mistakes to cut, checks the product's facts, writes the title cards, makes a draft,
checks it, and makes the final video. If Amazon doesn't let it read the page, it asks you to paste the "About this item" lines.

You get:
- the video in `renders/`;
- three thumbnails in `renders/Thumbnails/`;
- a short list of what was cut and why, where each fact came from, and any cut worth listening to.

## 4. Watch it once

The kit checks a lot, but it can't watch your video the way a person does. Play it from start to finish. Then tell Claude what
you want changed:

> At 0:18 the cut sounds tight, put that back. And card 3 should say "Glass bottle, 250 ml".

If it's something you always want, say so: "remember that for every video".

## 5. Upload it yourself

The kit never uploads or posts anything.

## If you have B-roll

B-roll is extra footage of the product: close-ups, your hands, the product at work. It's optional. If you want it in the video:

1. Put the files in `footage/broll/`.
2. Say: "Add my B-roll to the olive oil review."

Claude looks at every file, and puts a shot in only where you talk about what it shows. You see the list first. A shot that fits nowhere
stays out. Claude never uses stock clips or makes footage.

## Film it so it cuts well

- **Say the sentence again from its beginning** when you stumble, after a short pause. The pause is where the cut goes.
- Use a microphone close to you and turn off fans. Quiet pauses make clean cuts.
- Leave a second of silence at the start and the end.
- Leave some empty picture next to you: the title cards go bottom left.
- Filming B-roll: hold each shot for 5 seconds or longer, one thing per shot, sideways like the review. Film what you talked about.

## Good to know

- **Three Claude commands you'll use most:** `/new-batch`, `/thumbnails`, `/check-render`.
- **Change the look:** `/looks` shows the opener and four card styles.
- **Is it time for a new version?** `/update-kit`.
