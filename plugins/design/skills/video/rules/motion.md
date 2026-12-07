---
title: Motion and Pacing
impact: HIGH
tags: pacing, transitions, holds, easing, beat, camera, look, slop
---

**Rule**: Give every move room, hold after every burst, and name a transition for every cut. Time everything from one clock (the beat or the voiceover), written as absolute positions, never as a sum of shot lengths.

**Why**: The commonest complaint about generated video is that it feels frantic and cluttered. Moves that are too short read as glitches, and timing built by adding shot lengths drifts as soon as one shot changes.

## Pacing

- **Burst, then hold** for 0.4 to 0.8 seconds. Leave at least 0.4 seconds between the end of a spoken line and the next visual change.
- **Size moves on the clock, not in frames**: on a music grid, about half a beat for a word change, three quarters for a whip. To lengthen a move, start it earlier so it still lands on its cue.
- **Two or three crescendos**, each with stillness before it, one decisive hit and one sound, and at least a second of air after.
- Energy comes from many small, orderly arrivals, not crooked piles.
- Slower than it feels: a first cut that feels exciting in the editor usually reads as rushed on a phone.

## Transitions

- Every cut has a named transition: a match cut, a camera move through, a morph, or a transition from the video's own world. A hard cut on a musical hit counts.
- Never fade a hero element on opacity alone; pair it with movement, scale, a mask or blur.
- No black dips, one-frame pops or flashes.
- Ease every move; linear motion looks mechanical. No overshoot on product UI.
- Cursors land on real targets, and actions that start finish.

## Look

- **One accent per shot**, and hold it back until the turn.
- Containers get a 1px border and no shadow, like real product UI; only things you press get depth.
- Product UI should fill 60–80% of the frame. Small UI looks amateur, and vertical framing is the hardest.
- Colours come from the product's own tokens, not CSS filters over the picture.

## Banned by Default

Drop shadows on containers; vignettes, glows and radial gradients; card grids standing in for an explanation; static screens with no move, build or morph; text parked at the top while something else happens; hard pops, flashes and black dips; linear moves; overshoot on UI; more than one call to action per frame. Lift an item only when the user asks for it, and record that in the feedback log ([feedback-log.md](feedback-log.md)).

Adapted from [ferndesk/no-slop-motion](https://github.com/ferndesk/no-slop-motion) (MIT).
