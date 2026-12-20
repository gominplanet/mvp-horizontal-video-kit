# MVP Horizontal Video Kit · setup guide

You do this once, on a Mac or a Windows PC. How long it takes depends mostly on your internet. You'll need your computer's password: the kit downloads about 2 GB.

## What you need

- **A Mac** with macOS 13 (Ventura) or newer. It was built and tested on Apple silicon (M1 or later). Intel Macs should work,
  slower, but have not been tried.
- **Or a Windows PC**: Windows 10 or 11, 64-bit, Intel or AMD.
- About 5 GB free, plus room for your footage.
- A Claude **Pro** or **Max** plan.

**Already have the MVP Video Kit (the vertical one)?** Put this kit's folder next to it. Setup finds the speech model there and
copies it, which saves a 1.6 GB download.

## 1. Install Claude Code

Download the **Claude** desktop app from claude.ai/download and sign in. Open the **Code** tab. That's where you'll work with the kit.

## 2. Put the kit in a folder

1. Go to **github.com/gominplanet/mvp-horizontal-video-kit**, click the green **Code** button, then **Download ZIP**. You don't
   need a GitHub account.
2. Open the zip in your Downloads: double-click it on a Mac; on Windows, right-click it, choose **Extract All**, then **Extract**.
3. Move the folder to a simple place, such as your home folder. Don't keep it in iCloud Drive, OneDrive or Dropbox: syncing big
   video files slows everything down. Spaces in the folder's name are fine.

## 3. Run the installer

### On a Mac

The first time, run it in **Terminal**: Homebrew asks for your Mac password, and only Terminal can ask you for it. Open Terminal
(Applications, then Utilities), type `cd ` (with a space), drag the kit folder onto the window, press Return, and run:

```bash
bash setup.sh
```

When you type your password, nothing shows on screen: that's normal. Type it and press Return.

The installer:
1. installs Homebrew (it may also ask to install Apple's command line tools: say yes);
2. installs Node.js, ffmpeg (the video engine) and whisper.cpp (speech to text, runs on your Mac, nothing is uploaded);
3. downloads the speech model (1.6 GB, once) and checks that it arrived undamaged;
4. installs the one small package that draws the titles;
5. makes a short test video and checks it.

### On Windows

Open the kit folder and double-click **`setup.cmd`**. A window opens and works through the steps.

- If Windows says "Windows protected your PC", click **More info**, then **Run anyway**.
- When an installer asks "Do you want to allow this app to make changes?", click **Yes**.
- When it says **Setup finished**, press a key to close the window, then **quit and reopen the Claude app** so it finds the new tools.

**The install passed on GitHub's clean Windows machine.** Nobody has tried it on their own PC yet. See windows.md.

Running the installer again is safe on both: it skips what's already done.

## 4. Check it

In the Code tab, open the kit's folder and type `/setup-check`. Everything should say **ok**. The only thing still to fix is "CLAUDE.md
filled in". That's next.

## 5. Tell Claude about you

Just say it:

> Fill in About me in CLAUDE.md: I'm Sam, my reviews go on Amazon and YouTube, and brands send me the products.

## 6. Your opener

Every video starts with a short disclosure on screen: **PRODUCT PROVIDED / in exchange for review - #ad**. Is that true for you?

- Other words: "Change my opener to GIFTED BY THE BRAND, my honest review - #ad".
- None: "Turn the opener off".

**Check the rules yourself.** The kit can't tell you what your country, Amazon or YouTube ask for. If you got the product for free or were
paid, you almost always have to say so clearly.

## 7. Your project folder (optional)

Footage, edits and finished videos live inside the kit's folder. To keep them elsewhere, for example on an external drive, say: "Use
/Volumes/MyDrive/Reviews as my project folder". Claude writes it in `settings.json`.

## Updates

Your copy of the kit doesn't update by itself. `/setup-check` tells you when a new version is out. Then say: "Update the kit". Your
footage, edits, videos, `settings.json` and `CLAUDE.md` aren't touched. If you don't like the new version, say "undo the kit update".

## If something goes wrong

Type `/setup-check` and say "help me fix it". The most common fixes:

| Problem | Fix |
|---|---|
| **Mac** | |
| `brew` or `node`: "command not found" | close Terminal, quit and reopen the Claude app, then run `bash setup.sh` again |
| "Homebrew isn't installed yet… needs your Mac password" | you ran it through Claude: run it in Terminal as in step 3 |
| the model download stopped or was damaged | run `bash setup.sh` again |
| "Operation not permitted" | the folder is in a protected place: move it to your home folder |
| **Windows** | |
| "winget is missing" | install **App Installer** from the Microsoft Store, then double-click `setup.cmd` again |
| `node` or `ffmpeg` not found right after setup | quit and reopen the Claude app |
| the window closes at once | right-click `setup.cmd`, choose **Run as administrator** |

You're ready: go to **quick-start**.
