# The plan file

Every edit is one small text file: `edits/<edit>/plan.json`. Claude writes it; you never have to. It is here so that you can
read it, change a word on a card, or see why something was cut.

```
{
  "name": "Olive oil - B09SMSW4L4",
  "clips": ["olive.mp4"],
  "keep": [
    {"from": 0, "to": 34.0},
    {"from": 36.1, "to": "47.35!", "why": "said 'but you can also', then started again"},
    {"from": 49.6, "to": 110.4, "why": "repeated 'I wanna know'"}
  ],
  "cards": [
    {"text": "Organic extra virgin olive oil", "at": 13.2, "for": 4}
  ],
  "facts": [
    {"card": "Organic extra virgin olive oil", "source": "the product page, 'About this item', line 1"}
  ]
}
```

All times are seconds in your own clip, as shown in its transcript. When a cut changes, the cards and B-roll move with it.

| Field | Meaning |
|---|---|
| `name` | product name and ASIN: this becomes the file name |
| `clips` | your files, in `footage/`. The first is clip 0, the next clip 1 |
| `keep` | the parts that stay, in order. `"clip": 1` for the second file. `why` is the reason for the cut before this part |
| `"47.35!"` | a point picked by hand: used exactly. Without the `!` the kit moves the point into the nearest real pause |
| `cards` | `text`, `at` (when it comes up), `for` (seconds), and `clip` if it isn't the first |
| `facts` | where each fact on screen was confirmed |
| `opener` | only to change the opener in this one video: `{"headline": "…", "line": "…"}`, or `false` for none |
| `cardStyle` | `"A"`, `"B"`, `"C"` or `"D"` (D is the kit's look) |
| `broll` | your own extra shots, see below |

## B-roll

```
"broll": [
  {"file": "broll/CASE.MP4", "in": 2.0, "at": 41.5, "for": 4,
   "shows": "the case, close up", "words": "it comes with this case"}
]
```

| Field | Meaning |
|---|---|
| `file`, `in` | the file, and the second where the good part starts |
| `at`, `for` | when it comes up (a time in the review clip), and for how long |
| `shows`, `words` | what we see, and the words it belongs to. The kit checks that those words are really said during the shot |
| `sound` | the shot's own sound, 0 (off) to 1. Off unless you ask |
| `overOpener` | `true` lets it cover the disclosure opener. Off by default |

The kit refuses a shot that covers the opener or the last second, that overlaps another one, that uses the same footage twice,
or that belongs to a moment that was cut out.

## What the reports say

`node scripts/th-build.mjs <edit>` writes `edits/<edit>/build/report.txt`:

| Word | Meaning |
|---|---|
| `cut` | the cut as planned, and where it landed. `pause` is a real silence, `dip` the quietest point between two words |
| `KEPT` | there was no quiet point, so the stumble stays in |
| `MERGED` | the pause was too short to cut anything |
| `LOUD` | the cut sits on sound: listen to it |
