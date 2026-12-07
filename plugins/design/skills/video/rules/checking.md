---
title: Checking
impact: HIGH
tags: verify, stills, contact-sheet, ffprobe, ffmpeg, loudness, sync, qa
---

**Rule**: Before calling a render done, check its frames from stills and contact sheets, its file with `ffprobe`, and its sound by measurement, and report the numbers.

**Why**: The agent cannot watch or listen. Problems that look obvious to a person, such as a crop that cuts off text, a black frame or sound two frames late, only show up when they are measured.

## Pictures

- **Render one draft, then pull frames from it** rather than rendering many stills. Pick frames at every cut, on each side of it, and at each key moment.
- Tile them into a contact sheet and read it:

```bash
ffmpeg -i draft.mp4 -vf "select='eq(n\,150)+eq(n\,151)+eq(n\,506)',tile=3x1" -fps_mode vfr -frames:v 1 sheet.png
```

- Check each ratio separately: crops, text inside the safe zone, captions readable, nothing real or private visible that should not be.
- Scan for pops, flashes and black frames away from planned cuts, then decide for each whether it is planned or a bug.

## The File

```bash
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,nb_frames,duration -of compact draft.mp4
```

Confirm the frame count, frame rate, size and duration match the composition, and that an audio stream exists and is as long as the video.

## Sound

- **Loudness**: `ffmpeg -i final.mp4 -af ebur128=peak=true -f null -` and confirm about −14 LUFS integrated with true peak at or below −1 dBTP.
- **Silences**: measure each planned silence with `atrim=<start>:<end>,volumedetect`; it should be close to silent. This is also where a late audio track shows up.
- **Sync**: where hits are meant to land on cuts, measure that each sound starts within a frame of its cue.
- For a picture of the mix, render `showwavespic` or `showspectrumpic` and look for clipping, missing sections, or one element drowning the rest.

## Report

Tell the user what was checked and the measured numbers, list the issues that remain honestly, and offer a targeted pass to fix them. Never say it looks or sounds good.
