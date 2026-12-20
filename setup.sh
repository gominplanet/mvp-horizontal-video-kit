#!/bin/bash
# MVP Horizontal Video Kit installer for macOS. Safe to run again: it skips what's already there.
#   bash setup.sh
# Installs: Homebrew (asks for your Mac password), Node.js, ffmpeg, whisper.cpp and its speech model (1.6 GB),
# and the kit's one Node package (it draws the titles). Then it makes a short test video.
set -e
cd "$(dirname "$0")"
say() { printf '\n\033[1m== %s\033[0m\n' "$1"; }

if [ "$(uname)" != "Darwin" ]; then echo "This installer is for macOS. On Windows, double-click setup.cmd (see docs/windows.md)."; exit 1; fi

say "Homebrew"
# Homebrew may be installed but not on this window's path yet (BREW_PATHS overrides where to look, for testing)
for b in ${BREW_PATHS:-/opt/homebrew/bin/brew /usr/local/bin/brew}; do
  if ! command -v brew >/dev/null 2>&1 && [ -x "$b" ]; then eval "$("$b" shellenv)"; fi
done
need=""
for t in node ffmpeg whisper-cli; do command -v $t >/dev/null 2>&1 || need="$need $t"; done
if [ -n "$need" ] && ! command -v brew >/dev/null 2>&1; then
  if [ ! -t 0 ]; then
    echo "Homebrew isn't installed yet, and its installer needs your Mac password typed in Terminal."
    echo "Open Terminal (Applications > Utilities), then paste these two lines:"
    echo "  cd \"$PWD\""
    echo "  bash setup.sh"
    exit 2
  fi
  /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
  for b in ${BREW_PATHS:-/opt/homebrew/bin/brew /usr/local/bin/brew}; do [ -x "$b" ] && eval "$("$b" shellenv)" && break; done
  command -v brew >/dev/null 2>&1 || { echo "Homebrew didn't finish installing. Run bash setup.sh again."; exit 1; }
fi
# every new Terminal window (and Claude) finds Homebrew's tools
if command -v brew >/dev/null 2>&1 && ! grep -qs "brew shellenv" "$HOME/.zprofile"; then
  echo "eval \"\$($(command -v brew) shellenv)\"" >> "$HOME/.zprofile"
  echo "Added Homebrew to ~/.zprofile."
fi

say "Node.js, ffmpeg and whisper.cpp"
command -v node >/dev/null 2>&1 || brew install node
command -v ffmpeg >/dev/null 2>&1 || brew install ffmpeg
command -v whisper-cli >/dev/null 2>&1 || brew install whisper-cpp
node -e 'const [a,b]=process.versions.node.split(".").map(Number); process.exit(a>20||(a===20&&b>=11)?0:1)' || { echo "Node.js $(node -v) is too old for the kit (it needs 20.11 or newer). Run: brew install node"; exit 1; }

say "Speech model (about 1.6 GB, once)"
M=models/ggml-large-v3-turbo.bin
mkdir -p models
if [ ! -s "$M" ]; then
  # the MVP Video Kit (vertical) uses the same model: if its folder is next to this one, copy it instead of downloading
  for o in ../*/models/ggml-large-v3-turbo.bin; do [ -s "$o" ] && echo "Found it in $(dirname "$(dirname "$o")"), copying." && { cp -c "$o" "$M" 2>/dev/null || cp "$o" "$M"; } && break; done
fi
if [ ! -s "$M" ]; then
  curl -L --fail --retry 3 -o "$M.part" https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-large-v3-turbo.bin
  # a changed or broken download is never used
  [ "$(shasum -a 256 "$M.part" | cut -d' ' -f1)" = 1fc70f774d38eb169993ac391eea357ef47c88757ef72ee5943879b7e8e2bc69 ] || { rm -f "$M.part"; echo "The model download was damaged. Run bash setup.sh again."; exit 1; }
  mv "$M.part" "$M"
fi

say "The kit's package"
npm ci --no-fund --no-audit 2>/dev/null || npm install --no-fund --no-audit

say "Checking everything"
node scripts/setup-check.mjs || true
echo
echo "Setup finished. Open this folder in the Claude app's Code tab and type /setup-check."
