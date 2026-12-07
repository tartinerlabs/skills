# youtube

Hands Claude the title, channel, length, description, chapters and English transcript of the YouTube links in a prompt.

When a prompt holds YouTube links (`watch`, `youtu.be`, `shorts`, `live` and `embed`, up to three per prompt), the mod fetches each video's details and transcript with [yt-dlp](https://github.com/yt-dlp/yt-dlp) and adds them to Claude's context beside the prompt. The transcript comes in timestamped paragraphs, one every 30 seconds or so. A toast says which videos were added. If yt-dlp is not installed, the mod offers to install it for you.

One of the [Tartiner Labs mods](../README.md) for Claude Code.

## Examples

- Apply a tutorial to your code:

  ```text
  > apply https://www.youtube.com/watch?v=SfX43uIubj4 to the landing page
  YouTube: added "4 UI Design Hacks to KILL boring designs" with its transcript   ← toast
  ```

- Ask about a talk: "Summarise https://youtu.be/<id> and list the chapters where they cover caching." Claude answers from the chapters and the timestamped transcript.
- Compare videos: paste up to three links in one prompt and ask which approach suits this project. Links past the third are left alone.
- The first time yt-dlp is missing, a question asks "yt-dlp isn't installed. Install it with Homebrew so Claude can read YouTube links?" with **Install with Homebrew** and **Not now**. Without Homebrew it names uv, or else pipx.

## What it runs and sends

- **yt-dlp**: `yt-dlp --version` to check it runs, then for each link `yt-dlp --skip-download` with the video's `https://www.youtube.com/watch?v=<id>` address. yt-dlp contacts YouTube for the video's details and its English subtitles (`en-orig` first, else another English track). The video itself is never downloaded. The mod passes yt-dlp only the video's address, and yt-dlp contacts YouTube from your own network address.
- **A temporary folder**: `mktemp -d` makes one for the subtitle files, which the mod reads and then removes with `rm -rf`.
- **Installing yt-dlp**, only when it is missing and only after you choose **Install**: it checks for `brew`, `uv` and `pipx` with `--version` and runs the first it finds: `brew install yt-dlp`, `uv tool install yt-dlp` or `pipx install yt-dlp`. These download yt-dlp from Homebrew or PyPI.
- Adds the details and transcript to the prompt's context for Claude. It skips slash commands, writes nothing to your project and blocks nothing.
- Remembers a **Not now**, a failed install or finding no installer in Claude Code's memory, and stops offering the install for the rest of the session.

## Installation

```bash
claude plugin marketplace add tartinerlabs/skills
claude plugin install youtube@tartinerlabs
```

Claude Code only.

Works in: Terminal and desktop.

## Troubleshooting

- **It doesn't show up.** Check that the mod is installed and enabled (`claude plugin list`), then start a new session.
- **A toast says to install yt-dlp.** Neither yt-dlp nor Homebrew, uv or pipx was found, so the mod stops asking for the session. After **Not now** or a failed install it also stays quiet for the session. Install yt-dlp from [its installation guide](https://github.com/yt-dlp/yt-dlp#installation), make sure it is on your `PATH`, then start a new session.
- **A video is added with "no transcript".** The video has no English subtitles, or YouTube refused the subtitle request (often a 429 for too many requests). The toast quotes yt-dlp's error; Claude still gets the title, description and chapters. Try again later, or update yt-dlp.
- **A toast says "couldn't read" a video.** yt-dlp could not open it, such as a private, removed or region-locked video. The toast quotes yt-dlp's error.

## Support

- Questions and bugs: [open an issue](https://github.com/tartinerlabs/skills/issues).
- Security problems: [report a vulnerability privately](https://github.com/tartinerlabs/skills/security/advisories/new).

## Privacy

The mod collects no data and has no server of its own: no telemetry and no analytics. yt-dlp sends the ids of the videos you link to YouTube, and Homebrew or PyPI see the download if you let it install yt-dlp; those services' privacy policies apply.

## License

MIT
