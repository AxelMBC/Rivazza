## Context

`zoomRef` (`{ level, ox, oy }`) is the one transform the map draws with. The wheel and pinch write it directly; while following, the camera owns it and input only changes `followWindowRef`, through `zoomFollow`.

The zoom resets on another card because `loadCard` reads the track from IndexedDB each time. The new object reaches `TrackMap` as a new `session`, and the session effect calls `resetLines()`.

`TrackMap` already knows whether clicks are allowed: `clickMode = CLICK_MODE || review !== undefined`. The global `CLICK_MODE` alone is false in the lap history of a live build.

## Goals / Non-Goals

**Goals:** keep the view across cards of one track; zoom without a wheel in every mode; reach any corner with the mouse in click mode; keep the map idle when nothing moves.

**Non-Goals:** zooming at the cursor from a button; changing the wheel, pinch or inset; avoiding the geometry rebuild on a card change (`lapNames` is new per card and re-runs the render effect anyway).

## Decisions

### 1. Keep the zoom by keeping the track's identity

`useSavedCard` reuses the previous review's `track` and `division` when the newly loaded card has the same `trackKey`. The session effect then doesn't fire, and the existing effect just loads the new lines. The track can't change underneath: laps are only saved during a session, when the history is not mounted.

Beat: a "keep zoom" prop on `TrackMap`, which would add a second reset rule beside "a new session resets".

### 2. One zoom run, stepped by the rAF loop

A button never writes `zoomRef`. It sets a run: a direction and the doublings left, infinite while hovering and one more per click or tap. Each frame consumes part of it by wall-clock `dt`: 1 doubling/s for a hover, about 4/s for a click, so a click is a 250 ms glide. The opposite button replaces the run. The arithmetic is a pure, tested function.

Beat: an immediate 2× jump per click (you lose your place on the track) and a timer repeating wheel-sized steps (it stutters and drifts from the paint rate).

A button's step is 2×, not the wheel's 1.2×, which would take about 11 clicks to reach 8×.

### 3. Hover arms after 250 ms and repeats

Same delay as the overview inset's, long enough to brush past. It repeats until the cursor leaves. The July buttons fired once per 1.5 s dwell, and that cost is why they were removed.

### 4. Around the view centre, or around the car

Off the button the cursor is not on the map, so there is no cursor to anchor to. With follow off, zoom goes around the view centre, as the wheel does over the inset. While tracking, each frame's step goes through `zoomFollow`, which also gives the exit past the widest framing.

Zooming out around the centre would snap at 1× if the view sits at an edge. So while zooming out, the view is kept inside the fit framing's canvas (`ox` between `width − width·level` and `0`, same for `oy`), and that range closes on the fit view as the level reaches 1. If a pan or the wheel already left the view outside that range, the excess shrinks with the zoom instead of being corrected in one frame.

Zooming in keeps a glide started from the inset; zooming out drops it.

### 5. Mouse drag shares the touch pan

The one-finger pan's body becomes a shared function used by both. A mouse drag is attached only in click mode, starts after `TAP_SLOP_PX`, and ends on release anywhere, including outside the canvas. The browser fires `click` on the canvas after a drag, so a drag must swallow it or releasing over the inset would navigate.

### 6. Placement

Bottom left, before the follow button. That button appears and disappears, so the zoom buttons must not depend on it: a button that moves under a resting cursor would start zooming.

## Risks / Trade-offs

- A hover at a limit could repaint forever: while tracking, `zoomFollow` writes a window below the minimum, the camera clamps it back, and the dirty gate sees a change every frame → `zoomFollow` itself never writes below the minimum.
- Sector owners are cached under `recordingsVersion|laps.length`, which is the same for two cards with three laps each. Today a card change rebuilds the cache through the new `division` and `lapNames` → `lapNames` still does it. Don't stabilise `lapNames` without giving the cache another key.
- A tap makes the browser send mouse events afterwards, which would arm the hover → the hover listens to pointer events of type `mouse`, which a tap never sends, as the lap-analysis panel does.
- On tracks without map data the fit comes from the card's own laps, so the kept view can shift by a few metres → accepted.
- The wheel does nothing while the cursor is on a button → accepted, as with the follow button.

## Open Questions

- none. The 250 ms rest and the 2×/s rate are first values, to be judged in the real game.
