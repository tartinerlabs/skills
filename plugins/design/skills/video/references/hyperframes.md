# HyperFrames

Videos are plain HTML compositions with data attributes, captured frame by frame in headless Chrome and encoded with FFmpeg. There is no build step: a composition's `index.html` plays as it is. The official skills cover authoring; this file covers installing them and what to check around them.

## Install the Official Skills

```bash
<pmx> skills add heygen-com/hyperframes
```

Pass no `-a`: the CLI installs to its default agents. Never add `-a '*'` or `--all`. When the picker opens, choose the "Core Skills" group; the others install on demand. A run with no picker, such as one an agent starts, installs every published skill, so name the ones wanted with `--skill <name>` when that matters.

## Licence and Requirements

HyperFrames is Apache 2.0, with no per-render fees or headcount threshold. It needs Node.js 22.19 or later and FFmpeg on the machine. Some features, such as generated voice and media, need a HeyGen account; say so before relying on them.

## Project Commands

```bash
<pmx> hyperframes init <name>   # new project
<pmx> hyperframes preview       # live preview in the browser
<pmx> hyperframes render        # render to MP4
```

## Seekable Animation

The renderer seeks to each frame rather than playing in real time, so every animation must be seekable: GSAP, CSS animations, Lottie, Three.js, Anime.js, or the Web Animations API, driven through the framework's frame adapters. Code that reads the wall clock, timers, or `requestAnimationFrame` loops directly will not land on the same frame twice.

## Rendering

Rendering runs on one machine by default; the CLI also offers a cloud render and an AWS Lambda deployment for long or many renders. Check every render as [../rules/checking.md](../rules/checking.md) describes.
