---
name: setup-check
description: Check that the MVP Horizontal Video Kit is installed and working on this Mac or Windows PC (Node, ffmpeg, whisper and its model, fonts, the title drawing, Git Bash on Windows) and that the settings are right. Use on first run, after an update, or when any script fails to start.
---

# Setup check

1. Run `node scripts/setup-check.mjs`. It checks every tool and makes a short test video; read its report.
2. Anything missing: tell the creator in plain words and offer the fix. Most fixes are running the installer again:
   `bash setup.sh` on a Mac, a double-click on `setup.cmd` on Windows. Never run `sudo` (or an administrator prompt)
   yourself; if Homebrew or a Windows installer needs a password, tell them exactly what to run and where. On Windows, a
   tool that's installed but "not found" usually means the Claude app was open during setup: ask them to quit and reopen it.
3. If the last line says a new version of the kit is out, mention it and offer `/update-kit`.
4. **First time only**, ask these and write the answers down:
   - "About me" in CLAUDE.md: names on camera, where the reviews go, how they get the products.
   - **The opener** (`settings.json`). It says "PRODUCT PROVIDED / in exchange for review - #ad" by default. Ask if that is
     true for them. They can have their own words, or turn it off with `"opener": false`. If they were given the product
     or paid, and want it off, remind them once that they have to disclose it some other way. Their choice.
   - **The project folder** (`"projectFolder"` in `settings.json`). Empty means footage, edits and finished videos live in
     the kit's folder. For another place, such as an external drive, write its full path and make `footage`, `edits` and
     `renders` folders in it.
5. End with what they can do next: `/new-batch`.
