# The kit on Windows

**Not tried on a real Windows PC yet.** The installer and the scripts were written for Windows as well as for the Mac, and the
installer follows the one in the MVP Video Kit (the vertical one). If something fails, ask Claude: "run /setup-check and help me fix it".

You install it with `setup.cmd` (see the setup guide). After that you use it the same way, with the same commands and the same rules.

| | Mac | Windows |
|---|---|---|
| Installer | `bash setup.sh` in Terminal (Homebrew) | double-click `setup.cmd` (winget) |
| Speech to text | whisper.cpp from Homebrew | whisper.cpp, downloaded into `tools\whisper` |
| Video engine | ffmpeg from Homebrew | ffmpeg from winget (Gyan.FFmpeg) |
| Finding faces for thumbnails | yes, with the Mac's own face finder | no: Claude picks the frames by looking at them, and checks by eye that no title is on a face |
| Speed | fastest on Apple silicon | depends on the PC. Writing down the words can take as long as the clip, or longer |

## Good to know

- **Keep the kit out of OneDrive.** Windows often syncs Documents and Desktop to OneDrive. A short path such as
  `C:\Users\you\horizontal-kit` works best.
- **Restart the Claude app after setup.** It reads the new tools' locations when it starts.
- **Windows on ARM** (Snapdragon laptops) has not been tried.
