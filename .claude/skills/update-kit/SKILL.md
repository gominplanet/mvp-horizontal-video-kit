---
name: update-kit
description: Update the MVP Horizontal Video Kit to its newest version from GitHub without touching the creator's footage, edits, videos, settings or CLAUDE.md, or undo the last update. Use when they say "update the kit", "is there a new version", "undo the update", or after /setup-check says one is out.
---

# Update the kit

1. **Look first:** `node scripts/update-kit.mjs`. It changes nothing. Tell the creator in a few plain sentences what's new,
   and which of their own changes to kit files it found. If they only asked whether there's a new version, stop there and
   ask if they want it. If a render is running, let it finish first.
2. **Update:** `node scripts/update-kit.mjs --apply`. It backs up every file it replaces in `.kit-backup/`.
3. **Their changes to kit files:** "merged" and "kept as they were" need nothing. "You and the kit both changed the same
   lines" means the new version is in place and theirs is in the backup folder it names: compare the two and put their
   change back, unless the update already does the same thing. Tell them.
4. **Check:** `node scripts/setup-check.mjs`. If something is missing, the fix is usually the installer again. If the check
   fails because of the update and you can't fix it, undo it.
5. Tell them it's done: the old and new version, and what's new for them.

**Undo:** `node scripts/update-kit.mjs --undo` puts back the files the last update replaced. Run it only when they ask, or
when step 4 fails.

If the kit is a git clone, the script says so: use `git pull` instead, and ask before anything that could lose changes.
