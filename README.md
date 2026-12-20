# MVP Horizontal Video Kit

**Edit your 16:9 product reviews with Claude Code, on your own Mac or Windows PC.** From [MVP Affiliate](https://mvpaffiliate.io) ·
free. The partner of the [MVP Video Kit](https://github.com/gominplanet/mvp-video-kit), which makes vertical videos.

You talk to the camera about a product. You drop the clip in a folder and give Claude the product's name and ASIN. You get a clean
review for Amazon or YouTube, and three thumbnails. Nothing is ever posted for you.

![Three thumbnails made with the kit](example/thumbnails.jpg)

## What it does

| | |
|---|---|
| **Cuts the mistakes** | stumbles, restarts and dead air go; your way of talking stays. Every cut is moved into a real pause, so no word is clipped |
| **Opens with your disclosure** | "PRODUCT PROVIDED in exchange for review - #ad", your own words, or nothing |
| **Adds small title cards** | three to five facts, checked against the product's page, bottom left, away from your face |
| **Evens out colour and sound** | a light, natural grade, and the same loudness in every video |
| **Makes three thumbnails** | a real frame, bright and sharp, with a bold title. No fake backgrounds, and your face is never changed |
| **Checks its own work** | listens to the finished video again around every cut, and looks for black frames, frozen picture and wrong loudness |
| **Adds your B-roll, if you ask** | your own close-ups, placed exactly where you talk about what they show |

Not in this version: captions and music.

## Get started

1. **Download**: click the green **Code** button on this page, then **Download ZIP**. No GitHub account needed.
2. **Install** (once): follow [docs/setup-guide.pdf](docs/setup-guide.pdf).
3. **First video**: follow [docs/quick-start.pdf](docs/quick-start.pdf).

You need a Mac (macOS 13 or newer) or a Windows 10/11 PC, Claude Code with a Claude Pro or Max plan, and about 5 GB free.

**Tested on** an Apple silicon Mac, and on GitHub's clean Mac and Windows machines: a full install and one test review each.
**Not tested yet:** a creator's own Windows PC, Intel Macs. See [docs/windows.md](docs/windows.md).

## The commands you'll use in Claude Code

| Type | What it does |
|---|---|
| `/setup-check` | checks the install and sets up your opener and folders |
| `/new-batch` | takes your product list and footage, and edits them all |
| `/catalog-footage` | looks through new clips and writes down what each one is |
| `/talking-head` | edits one review |
| `/add-broll` | puts your own extra shots where they belong |
| `/check-render` | runs every check on a finished video |
| `/thumbnails` | makes three thumbnails |
| `/looks` | shows the card styles and changes the opener |
| `/update-kit` | gets the newest version, and leaves your work alone |

Or just say what you want: "edit the olive oil review", "the cut at 0:18 sounds tight, put it back", "add my close-ups".

## What's inside

- `CLAUDE.md`: about you, and your own rules. It loads the kit's rules from `docs/kit-rules.md`.
- `settings.json`: your opener, your project folder, your language.
- `.claude/skills/`: the commands above.
- `scripts/`: the tools. Plain Node.js and ffmpeg.
- `docs/`: the guides.
- `example/`: one real review from start to finish: the plan, the report, the pictures.
- `fonts/`: two open-licence fonts.

**Your footage stays on your computer.** The words are written down on your machine, and `.gitignore` keeps your media out of any repo.
Claude sees the transcript and the still pictures it checks.

## Make the videos, find the brands

The kit edits the videos. [MVP Affiliate](https://www.mvpaffiliate.io) helps you find the brands for them.

## Updates

Say "update the kit". It replaces only the kit's own files. Your footage, edits, videos, settings and `CLAUDE.md` stay as they are, the
old files are backed up, and you can undo it. What's new is in [CHANGELOG.md](CHANGELOG.md).

## Licence

Free to download, use and share, including for paid creator work. Don't sell it or pass it off as your own. See [LICENSE.md](LICENSE.md)
and [docs/costs-and-licences.md](docs/costs-and-licences.md).

Brands and products in the example are there because they were reviewed. No brand made, paid for or supports this kit.
