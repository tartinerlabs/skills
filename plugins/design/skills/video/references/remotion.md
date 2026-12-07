# Remotion

Videos are React components rendered frame by frame in headless Chrome. The official skills cover the API; this file covers installing them and the render details they leave out.

## Install the Official Skills

```bash
<pmx> skills add remotion-dev/skills
```

Pass no `-a`: the CLI installs to its default agents. Never add `-a '*'` or `--all`. The skills land in the project, so commit them with the project's other skills.

## Licence

Remotion is source-available, not open source. It is free for individuals and for organisations of three people or fewer, counting everyone in the organisation, not only those who use it. Larger organisations need a company licence, priced per seat plus a fee for automated renders. Say this before a team adopts Remotion, and link [the licence FAQ](https://www.remotion.dev/docs/license/faq) rather than quoting prices, which change.

## Frame-Driven Motion

- Drive every motion from `useCurrentFrame()`. CSS transitions, `animate-*` classes, `requestAnimationFrame`, timers, and libraries built on the Web Animations API do not advance when frames are rendered one at a time.
- Load files with `<Img>` and `staticFile()`, so the render waits for them.
- Wait for web fonts (`delayRender` until they load) before measuring text, or widths are computed against a fallback font.
- Pin every `@remotion/*` package to the exact installed Remotion version. Mismatched versions fail at render time, sometimes with no error.

## Timing Pitfalls

- `TransitionSeries` overlaps neighbouring sequences, so the total gets shorter than the sum of the shots. When picture is locked to music or voiceover, build transitions by hand from the frame number instead.
- Inside `<Freeze>`, `useCurrentFrame()` returns the frozen or remapped frame, which can retime a UI's own animation onto the beat. Keep `<Audio>` outside it: audio inside a freeze is muted.
- `@remotion/motion-blur` renders its children several times per frame. With heavy UI inside, prefer a blur filter driven by the camera's speed.

## Rendering

Render drafts at normal size, then pull checklist frames from one draft with FFmpeg (see [../rules/checking.md](../rules/checking.md)). Each `remotion still` call bundles the project again, so one draft is cheaper than many stills.

For a master that shows product UI or small text:

```bash
<pmx> remotion render src/index.ts <composition-id> out/master.mp4 \
  --scale=2 --image-format=png --color-space=bt709 --crf=16
```

- `--scale=2` renders at twice the size (a 1920×1080 composition becomes 3840×2160). Small UI text looks soft at 1080p next to the real app. It takes about four times as long.
- `--image-format=png --color-space=bt709`: the JPEG and BT.601 defaults have been observed to grey light backgrounds and shift accent colours.

## Audio Sync

Remotion's AAC encode has been observed to start with about 40 ms of encoder delay and no edit list, so sound plays about two frames late. When sync matters, mux the original audio file over the rendered video:

```bash
ffmpeg -i out/master.mp4 -i public/score.wav -map 0:v -map 1:a \
  -c:v copy -c:a aac -b:a 320k -shortest -movflags +faststart out/final.mp4
```

Then measure the result as [../rules/checking.md](../rules/checking.md) describes.
