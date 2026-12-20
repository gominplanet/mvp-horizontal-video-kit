#!/usr/bin/env bash
# Tests scripts/update-kit.mjs with local copies: updates a kit a creator has worked in and changed, then undoes it.
# Runs from the kit folder, in bash (Git Bash on Windows).
set -euo pipefail
echo "== update test"
T=.tmp/update-test; rm -rf "$T"; mkdir -p "$T/base"
for f in .claude .gitattributes .github .gitignore CHANGELOG.md CLAUDE.md LICENSE.md README.md docs example fonts package.json package-lock.json \
  scripts settings.json setup.cmd setup.ps1 setup.sh; do cp -R "$f" "$T/base/"; done
for d in footage edits renders models; do mkdir -p "$T/base/$d"; cp "$d/README.md" "$T/base/$d/"; done
cp -R "$T/base" "$T/kit"; cp -R "$T/base" "$T/new"; K="$T/kit"; N="$T/new"
# a later version: changes a script, a guide and its settings file, adds one file and drops one
sed -i.bak 's/"version": "[0-9.]*"/"version": "9.9.9"/' "$N/package.json"; rm "$N/package.json.bak"
{ cat CHANGELOG.md | head -4; printf '## 9.9.9 (2099-01-01)\n\n- A test version.\n\n'; tail -n +5 CHANGELOG.md; } > "$N/CHANGELOG.md"
echo "// new in the kit" >> "$N/scripts/looks.mjs"; echo "a new guide" > "$N/docs/new-guide.md"; rm "$N/docs/windows.md"
sed -i.bak 's/^# .*/# A new title/' "$N/docs/plan-format.md"; rm "$N/docs/plan-format.md.bak"; echo '{"opener": false}' > "$N/settings.json"
# the creator's work and changes
mkdir -p "$K/footage/broll" "$K/edits/mine" "$K/renders/Thumbnails"
echo clip > "$K/footage/a.mov"; echo shot > "$K/footage/broll/b.mov"; echo '{}' > "$K/edits/mine/plan.json"; echo video > "$K/renders/A.mp4"
echo model > "$K/models/ggml-large-v3-turbo.bin"; echo mine > "$K/scripts/my-own.mjs"; echo "- my rule" >> "$K/CLAUDE.md"; echo '{"opener": "mine"}' > "$K/settings.json"
{ head -1 "$K/scripts/looks.mjs"; echo "// my own change"; tail -n +2 "$K/scripts/looks.mjs"; } > "$T/x" && cat "$T/x" > "$K/scripts/looks.mjs"   # merges
echo "my note" >> "$K/docs/quick-start.md"                                                                       # kept
sed -i.bak 's/^# .*/# My title/' "$K/docs/plan-format.md"; rm "$K/docs/plan-format.md.bak"                      # clashes
cp -R "$K" "$T/before"
run() { node "$N/scripts/update-kit.mjs" --kit "$K" --new "$N" --base "$T/base" "$@"; }
bad() { echo "update test failed: $1"; exit 1; }

run > "$T/look.txt"; cat "$T/look.txt"; diff -r "$T/before" "$K" || bad "looking changed something"; grep -q "## 9.9.9" "$T/look.txt" || bad "no news"
run --apply
for f in footage/a.mov footage/broll/b.mov edits/mine/plan.json renders/A.mp4 models/ggml-large-v3-turbo.bin scripts/my-own.mjs CLAUDE.md settings.json \
  docs/quick-start.md; do cmp "$T/before/$f" "$K/$f" || bad "$f was touched"; done
grep -q "my own change" "$K/scripts/looks.mjs" && grep -q "new in the kit" "$K/scripts/looks.mjs" || bad "merge"
grep -q "# A new title" "$K/docs/plan-format.md" || bad "clash: new version not in place"
grep -rq "# My title" "$K"/.kit-backup/*/files/docs/plan-format.md || bad "clash: no backup"
[ -e "$K/docs/new-guide.md" ] && [ ! -e "$K/docs/windows.md" ] || bad "added or removed files"
run | grep -q "up to date" || bad "second run"
node "$N/scripts/update-kit.mjs" --kit "$K" --undo
rm -rf "$K/.kit-backup"; diff -r "$T/before" "$K" || bad "undo"
rm -rf "$T"; echo "update test passed"
