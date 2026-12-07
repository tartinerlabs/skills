---
title: Audio
impact: MEDIUM
tags: music, score, voiceover, tts, sfx, loudness, lufs, ducking, licence
---

**Rule**: Give every video its own score, record voiceover in whole acts, use fewer sound effects than feels natural, and master to about −14 LUFS integrated with true peaks at or below −1 dBTP.

**Why**: Reused music makes a set of videos blur together. Text-to-speech stitched line by line loses its breath and pitch and sounds robotic. Too many effects become noise, and a mix far from the platforms' loudness targets gets turned down or sounds weak beside other videos.

## Music

- **A fresh score per video.** Reuse a sound palette, mix chain and tooling, but give each video a new key, tempo or progression and new motifs.
- Never time-stretch music to fit the picture; move the picture or cut whole bars.
- A generated music bed matches the tempo, not individual cues. Keep hits that land on a cut (impacts, whooshes, ticks) in a separate layer timed to the picture.

## Voiceover

- **Record acts, not lines**: generate or record each act as one take so breath and pitch carry through.
- Split only inside real silences (at least 150 ms of quiet). If there is none, merge the pieces or record again with clearer punctuation. Never cut mid-word.
- Place pieces at their recorded spacing. If a shot needs more time, add the hold after a line, never inside a breath group.

## Effects

Cut about half of a first pass. Keep the sounds that make a moment understood or felt, and pitch tonal effects to the score's key.

## Levels

| Layer | Target |
|---|---|
| Voice | About −16 LUFS per clip |
| Music under speech | Ducked about 5 dB, with 0.3 s ramps |
| Master | About −14 LUFS integrated, true peak ≤ −1 dBTP |

## Licences

Check the licence of every track, voice and sound before a public release. Free tiers of voice and music services are often for non-commercial use only, and a generator's model weights can carry a different licence from its code. Regenerate on a commercial plan before publishing when needed.
