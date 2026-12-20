#!/usr/bin/env bash
# The kit's install test: what Claude does for a creator, from start to finish. Runs after the installer, from the kit folder, in
# bash (Git Bash on Windows). Needs voice.wav: the lines of .github/test-words.txt, with a pause after each.
set -euo pipefail
fail() { echo "SMOKE TEST FAILED: $1"; exit 1; }
echo "== setup check"
node scripts/setup-check.mjs --no-render > check.txt || true   # it says NO while CLAUDE.md isn't filled in
cat check.txt; if grep "NO " check.txt | grep -v "CLAUDE.md"; then fail "setup check"; fi; rm check.txt

# a project folder with a space in its name, a made-up clip with a spoken review, and one B-roll shot
P="$PWD/.tmp/smoke test"; rm -rf "$P"; mkdir -p "$P/footage/broll" "$P/edits" "$P/renders"; export KIT_PROJECT="$P"
node .github/make-clips.mjs voice.wav "$P/footage"

echo "== transcript"; node scripts/th-transcribe.mjs "my review.mp4"; cat "$P/footage/.index/my-review/transcript.txt"
grep -qi "thank you for watching my review" "$P/footage/.index/my-review/transcript.txt" || fail "the last sentence was not heard"
node scripts/contact-sheet.mjs "my review.mp4"; node scripts/broll-sheet.mjs
echo "== edit"; node scripts/edit-setup.mjs "Lunch box - B0TEST1234" "my review.mp4"
node .github/make-plan.mjs "$P"
node scripts/th-build.mjs lunch-box-b0test1234 | tee "$P/report.txt"
[ "$(grep -o 'color of the' "$P/report.txt" | wc -l | tr -d ' ')" = 1 ] || fail "the false start is still in, or too much was cut"
grep -q "NOT said during" "$P/report.txt" && fail "the B-roll shot is not where the words are"
echo "== video"; node scripts/th-render.mjs lunch-box-b0test1234
node scripts/check-render.mjs lunch-box-b0test1234 | tee "$P/check.txt"
grep -Eq "^0 to fix|All checks passed" "$P/check.txt" || fail "check-render found something to fix"
echo "== thumbnails"; node scripts/thumb-frames.mjs lunch-box-b0test1234; node scripts/thumbs.mjs lunch-box-b0test1234
[ -s "$P/renders/Lunch box - B0TEST1234.mp4" ] && [ -s "$P/renders/Thumbnails/Lunch box - B0TEST1234 - 1.jpg" ] || fail "files missing"
node scripts/looks.mjs
unset KIT_PROJECT; bash .github/update-test.sh
echo "== all passed"
