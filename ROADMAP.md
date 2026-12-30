# Lineup · Game direction and development roadmap

[Technical research and prototype decisions](RESEARCH.md) · Source review complete. The experiments and human playtest are still pending.

**Status: proposed direction for review. No implementation has started under this plan.** Baseline: v0.4 at b2b7146. This file sets priorities. [Design](DESIGN.md) describes the experience, [Curriculum](CURRICULUM.md) covers surf knowledge, and [Agents](AGENTS.md) defines engineering handoffs. The [README](README.md) describes what players can use today.

## The experience to build

Give someone twenty minutes on a cold day to spend in a warm bay. They can sit quietly on a board, watch a set arrive, miss a wave, catch the next one and draw their own line. Otter gives the game its personality. The response of the board gives the player a reason to come back.

**First proof:** Can someone enjoy riding the same wave repeatedly, discover two different lines, and explain why one carried more speed? Test this before investing in a larger world. Twenty minutes is a playtest invitation, never a minimum session length.

When goals compete, prioritize control, then legibility of the wave, then comfort, then visual detail. Cut spray before cutting input responsiveness. Hide a label before hiding the shoulder. Keep sound optional. All player-facing text and project documentation stay in English.

## Three ways to play

| Mode | Player promise | Boundaries |
| --- | --- | --- |
| Free Surf | Stay in the water for as long as you like. | Choose a line by steering. No mandatory direction quiz, seven-second cutoff, score modal, forced replay or interruption between waves. Waiting is valid play. |
| Academy | Practice one decision on a repeatable wave. | Keep overlays optional and preserve shore-view controls. Compare two attempts with a specific cue after the ride. |
| Daily | Try ten seeded waves. | Preserve local scores, retries and current scoring until a separately tested migration. Keep competition out of Free Surf. |

## P0 · One wave worth riding again

**Scope:** one Otter, one forgiving longboard, Otter Bay, one clean peeling wave and its mirror. Start already afloat. Retain Three.js, TypeScript, WebGL 2, the Canvas fallback and the offline page. A simple controllable model is enough. No engine migration, new island, gear shop or full fluid simulation in this milestone.

### The first playable minute

| Beat | What the player does | What the game must communicate |
| --- | --- | --- |
| Wait | Sit, look around or pass a wave. | The horizon stays stable. A distant ridge approaches. Another set arrives without a restart. |
| Commit | Lie prone, turn and paddle. | Alternating strokes build speed. The rising tail changes board pitch. A missed wave passes underneath. |
| Catch | Feel acceleration, then pop up. | Glide survives release of the paddle control. Paws plant, feet come through and knees stay bent. No cut or teleport. |
| Choose a line | Descend, trim high or coast onto the shoulder. | Slope changes speed. A flat section costs momentum. Foam continues to advance. |
| Carve | Bank into a bottom turn, climb, then cut back toward the pocket. | Lean precedes heading change. The tail draws an arc. Returning to power can recover speed. The player steers the entire path. |
| Finish | Kick out, stall or get caught by foam. | The cause is visible. Return to the board in the same bay. Offer a quiet, optional replay. |

### Movement and camera decisions

- Replace direct lateral translation and constant forward drift in Free Surf with velocity, heading and bank. Steering changes rail pressure. Bank curves the path over time. Release levels the board without erasing its momentum. Tune drag, turning cost, buoyancy and gravity along the surface in one named configuration.
- Sample nose, center and tail for lift and pitch. Derive the visible wave, whitewater boundary and ride forces from one evolving surface. Keep fine decorative ripples out of board physics. Track the moving pocket so standing still cannot sustain a ride forever.
- Default to a third-person chase view in Free Surf. Frame the whole board, Otter and the next section. Dampen position and anticipate travel direction. Lower the camera when prone and rise smoothly through the pop-up. Never automatically rotate the board to face the camera.
- Retain Wide, Ahead, Back, Board and temporary glance. Returning from a glance restores the prior view. Preserve existing screen-relative steering. Latch a held direction across a camera switch until release to avoid a surprise reversal. Test both breaks.
- Support simultaneous steering and paddling on keyboard and touch. Clear stale inputs on blur, pause and pointer cancellation. Keep the ride area clear. Use reduced motion and optional cues. A player who mutes audio must still be able to catch a wave.

### Release evidence

All thresholds below are proposed test targets. Record failures as failures. A passing smoke test alone cannot establish that a turn feels good.

| Check | Evidence required |
| --- | --- |
| Agency | Replay one seeded takeoff with left, neutral and right input. Log three distinct heading and position traces at one and two seconds. Show bank relaxing after release. |
| Line choice | From the same start, compare a descent with a flat shoulder line. Plot speed and distance from the pocket. Explain the difference from surface samples. |
| Continuity | Capture a single uncut ride longer than eight seconds including a bottom turn and return toward the pocket. Exit and catch the next wave without a modal or reload. Repeat on the mirrored break. |
| Predictability | Replay tick-indexed inputs at 30 and 60 render fps. Require the same outcome and final positions within 0.01 board lengths. Include a missed catch, a stall and a foam catch. |
| Comfort | Capture desktop 1280×720 and touch 390×844. Check horizon, head and board framing, thumb clearance, camera changes, muted play and reduced motion. Run five retries without accumulating sound loops. |
| Performance | Record device, browser, resolution and frame times over 30 seconds. Aim for 60 fps desktop and 30 fps mobile. Reduce particle count and render resolution before altering simulation time. Distinguish emulation from real hardware. |
| Regression | Rebuild the offline page. Verify Academy, Daily, save keys, pause, retry replacement, ten-wave totals and a playable Canvas fallback. Document any 3D-only limitations. |

**Human review:** Let a fresh player ride without explaining the controls first. Ask where they wanted to go, what made them turn and why the ride ended. Offer another go without rewards. If they cannot see the opening or distinguish steering from camera movement, revisit P0. Record observations separately from automated results.

## What follows, in order

| Priority | Work | Exit condition |
| --- | --- | --- |
| P1 · Ocean | Expand swell, steepening, breaking, peeling and dissipation. Add slow, fast and closing sections, set spacing and lulls. | Players can anticipate the open face before the break without an arrow. Visual foam and collision agree. |
| P1 · Otter | Blend sitting, prone paddling, glide, pop-up, trim, bottom turn, top turn, cutback, kick-out, wipeout, swimming and remount. Add a rig only if procedural joints limit the poses. | Feet remain planted during turns. Gaze leads the arc. Wipeout returns naturally to a controllable board. |
| P1 · Sound | Layer opt-in shore wash, sparse birds, stroke splashes, speed-dependent board hiss, approaching break, rail spray and underwater filtering. Leave original music optional with a separate control. | Listen with eyes closed for stroke, catch, turn and exit. Verify visual equivalents, smooth transitions and a single master mute. |
| P2 · Camera and environment | Add side-on cinematic replay, aerial reading and coach views. Refine depth, coastline, sunset lighting and wake persistence. | Changing views preserves the same ride. Scenery stays readable on a phone without hiding the lip. |
| P2 · Board room | Compare a stable soft-top, longboard, mid-length and shorter board on the same seed. Vary paddle response, stability, rocker, glide and turning radius. | Show catch rate and turning trade-offs. Different boards suit different goals. No automatic reward for downsizing. |
| P3 · Academy | Map the ten curriculum stages to interactive drills. Add wave cards, unfamiliar mirror tests, annotated full-ride replays, priority, paddle-out paths and safe exits. | Each drill has a cue, choice, consequence, counterexample and beach question. Get instructor review before scoring safety decisions. |
| P3 · Island life | Explore walking to the beach, carrying a board, paddling out, meeting neighbors, collecting journal entries and visiting new breaks. Consider licensed video prediction exercises. | A complete shore-to-shore session works without mandatory progression. Preserve saves. |

## Agent dispatch after direction approval

The existing issues are work briefs. They do not start agents. The coordinator should start only the next unblocked task.

1. **Contract first — [A · Gameplay](https://github.com/zhen01/lineup/issues/1).** Freeze the seed, mirrored wave, sample units, event names and input trace in a small first change. Capture the baseline. Publish a fixture that B and C can run independently.
2. **Parallel work after the fixture.** A implements motion, event-driven ride endings and the next-wave loop. [B · Presentation](https://github.com/zhen01/lineup/issues/2) owns chase framing, water, character and sound adapters. [C · QA and learning](https://github.com/zhen01/lineup/issues/3) builds trace comparisons, mode regressions and a human playtest script. Use separate branches. A owns shared integration points. Changes to the fixture require all three to recheck.
3. **Integration.** A connects the adapters and rebuilds the offline page once. C reruns the matrix against that exact commit. B reviews the uncut recordings. Report missing evidence and defects. Keep the milestone open until human review.
4. **Decision.** If the core ride is enjoyable, advance to P1. Otherwise identify the first moment a player lost control or lost sight of the wave, change one variable and repeat the same seed.

Every handoff includes commit, changed files, seed, device, input sequence, expected and observed result, evidence and remaining risks. Do not upload personal reference footage, scraped assets or private playtest recordings.
