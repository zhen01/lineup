# Lineup | Instructions for game development agents

Before implementation, read [the source review](RESEARCH.md). A owns force and catch experiments, B owns camera and wave presentation, C owns the comparison matrix. Treat the linked source as evidence. Follow the reuse boundaries and report where measured results contradict a design choice.

Read [ROADMAP.md](ROADMAP.md) first for milestone scope, acceptance and dispatch order. Use README.md for shipped controls, DESIGN.md for art direction and CURRICULUM.md for teaching goals. Inspect the current branch before editing. Planning alone does not authorize a swarm. Once implementation is requested, A publishes the contract and seed fixture before B and C start parallel work. At v0.4, Three.js already renders Otter Bay with four views, a paddle-driven catch and seven seconds of steering. These instructions describe the next Free Surf milestone. Do not present planned features as shipped.

## The playable target

A player should feel the swell lift the tail, stand up, draw a bottom turn and redirect toward the pocket in one playable shot. A player who never presses a direction after standing should take a visibly different path. Keep Otter, the warm island palette, quiet soundscape and English copy. Use original assets. Never commit personal reference footage or duplicate another game's characters, map, interface or soundtrack.

Reference beats from the 14-second clip, for motion direction only:

- 1–4 s · The board glides under a prone rider. Hands plant before the feet come through. Keep the board moving while the body changes stance.
- 5–8 s · A low waterline makes the swell readable against the horizon. Give the player a chance to look back, line up and commit.
- 9–14 s · The rider compresses, changes rail and throws spray as the path curves. Leave open water ahead in frame. The clip contains cuts. Our acceptance run must be continuous.

## Coordination contract

1. A owns simulation, input and integration in `main.ts`. Publish the types and a deterministic fixture first. B and C can work against that fixture concurrently. B exports a presentation adapter. C owns automated checks. Coordinate shared edits through A.
2. Use a fixed 60 Hz simulation tick and interpolate rendering. Define board lengths as distance units, seconds for time, radians for heading. Document world axes, wave travel and screen-to-world mapping in the types. Preserve A/D for direction selection, P for pass, hold Q to look back, 1–4 for locked cameras and Auto to return. Resolve direction once at input. A camera change alone must never steer.
3. Share a read-only snapshot with tick, seed, phase, position, velocity, heading, rail angle, stance, wave height, surface normal, distance to foam and end reason. One surface sampler drives both buoyancy and the visible crest. Emit stroke, catch, pop-up, rail change and exit events once per transition. Record tick inputs for repeatable tests.
4. Ship one mirrored pair of waves before adding locations, unlocks or new boards. Preserve Academy and Daily scoring, local saves, handbook pause and offline audio. Free Surf should flow directly into another attempt. Offer replay and one cue after the ride. Keep score panels off the face.
5. Submit separate changes with file scope, input sequence, seed, before/after evidence and untested risks. Rebuild `docs/index.html` from source via `bash build.sh` after integration. Run `node preview.mjs` against the result. Do not edit the bundle by hand. The integrator updates README and the release checklist only after tests pass.

## A · Gameplay agent · Ride the face

Own the board simulation and input adapters. Build one forgiving peeling wave in Free Surf. Preserve Academy, Daily and their saved scores. `finish()` already enters `ride` on success. Replace the lateral slide in `tick` with a heading and velocity model. Remove the seven-second cap in Free Surf.

### Continuous control

- Hold W or Paddle to build prone speed. Steer with arrows or a thumb drag. Support simultaneous steering and paddling. Clear held input on blur and pointer cancellation.
- Sample the wave under the board. Let slope, heading and forward speed determine when the wave carries Otter. Trigger the pop-up with Space or Pop up. Early attempts can settle back to prone. Keep momentum through the crouch.
- Once standing, steering banks the board and curves its path. Release to level out. Trade speed for tight turns. Let a downhill line accelerate and a flat shoulder slow the board. Give the player room to carve back toward the pocket.
- End on a controlled exit, stall or foam overtaking the rider. Capture board pose, speed, stance and events on fixed simulation ticks for animation, sound and replay.

### Acceptance

On one seeded wave, demonstrate a missed catch and an uninterrupted ride lasting at least eight seconds. Branch the same takeoff into two steering sequences. Show distinct trajectories after two seconds. Replay identical tick inputs at 30 and 60 render frames per second. Require identical outcomes and final positions within 1% of a board length.

## B · Presentation agent · Stay with Otter

Own the follow camera, water rendering, character motion and sound. Start with `setup` in `main.ts`, `ocean.ts`, `sky.ts` and `otter.ts`. Keep `draw` as a playable Canvas fallback. Read simulation snapshots and events. Leave steering, collision and scoring to the ride agent.

### One continuous shot

- Start near water level, slightly behind and beside Otter. Track the board through paddling, takeoff and carving. Ease toward the travel direction with time-based damping. Leave space ahead for the open shoulder. Keep the horizon level. Preserve the shore view for Academy.
- Sample the same wave surface as the board. Show swell lift, a steepening face, then a curling band of whitewater. Trail foam from the tail and release spray from the turning rail. Keep the nose visible. Retain Otter Bay’s warm palette and distant lighthouse.
- Animate alternating paw strokes, planted paws, tucked feet, then a low stance. Keep feet anchored to the deck through turns. Lead each carve with Otter’s gaze and shoulders.
- Keep the existing opt-in cove loop. Fade in soft stroke splashes and speed-dependent water hiss. Mute all layers together. Reduced motion disables camera bob and limits spray.

### Acceptance

Capture mirrored rides at 390 × 844 and 1280 × 720. Verify continuous framing through takeoff, visible water ahead, stable horizons and grounded feet. Repeat muted and confirm that wave cues remain legible. Retry five times and check for overlapping audio loops.

## C · QA and surf learning agent

Own `preview.mjs`, regression fixtures and lesson checks. Coordinate a read-only simulation trace with the gameplay agent. Capture wave seed, input timestamps, phase, position, speed and heading. Use assertions, fail on browser errors and wait for observable state changes. Run `bash build.sh` then `node preview.mjs` against the offline build.

### Release checks

- Play one seeded wave from prone paddling through pop-up, a controlled turn and exit. No quiz, forced replay or score overlay may interrupt the ride. Catch another wave without reloading.
- Repeat the same approach. After standing, steer left, steer right and coast in separate runs. Compare heading and board position after one second. Require three distinguishable trajectories. Watch the footage for visible lean, wake and an unobstructed shoulder.
- Mirror the break. Confirm rider-relative direction stays correct as the camera turns. On an occupied line, yielding earns full lesson credit. Dropping in cannot earn that credit.
- Compare early and late attempts on one wave. Each debrief should cite an observed cue and one adjustment. Retry replaces the score.
- Exercise keyboard at 980×750 and touch at 390×844. Check mute, pause, canceled touches, ten-wave results and mode switching.

Report build revision, seed, device, expected versus actual behavior and a reproducible input sequence for failures. Flag untested scenarios explicitly.
